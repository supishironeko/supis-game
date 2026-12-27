/* Arena battle: satu partai untuk game.duel, dua layar untuk lomba skor.
   Dimuat setelah navigation.js dan sebelum game. Dipasang ke tiap game oleh Supis.mount (js/core.js).

   Lawan AI   : lawan di dalam game untuk duel. Khusus lomba skor, bot bermain di iframe (?bot=<tingkat>).
   Lawan Teman: keadaan tiap pemain disebut slot, dikirim lewat Supis.social.battle (server) dan, bila tersambung,
                lewat Supis.rtc (langsung antarperangkat, sekaligus gambar layar dan suara mic).
   Kontraknya ada di docs/V8.md. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, store } = Supis;
  const ORIGIN = location.origin;
  const COUNTDOWN = 3;
  const FOE_GONE = 30000; // teman dianggap terputus
  const GRACE = 20000; // menunggu hasil teman setelah waktu habis
  const AI_GRACE = 4000; // menunggu hasil AI, lebih lama dari bel di core.js
  const INVITE_WAIT = 120000;
  const REACTIONS = ['😂', '🔥', '👍', '😭', '😎'];
  const AI_NAMES = { easy: 'Robo Santai', medium: 'Robo Tangguh', hard: 'Robo Jago' };

  /** Cara menilai ronde. Bawaannya angka Skor di HUD. Yang tuntas selalu di atas yang belum, lalu skornya dibandingkan. */
  const RULES = {
    sudoku: {
      live: (hud) => hud.live || 0,
      final: (end, live) => (end.result === 'win' ? 100000 - end.seconds : live),
      text: (item) => (item.cleared ? 'Beres ' + Supis.formatTime(100000 - item.score) : item.score + ' kotak'),
    },
    'embun-langit': { live: (hud, read) => read(hud.seeds) * 100 },
  };

  const post = (target, message) => target.postMessage(Object.assign({ supis: 1 }, message), ORIGIN);
  const plain = (value) => Supis.formatNumber(Math.round(value) || 0);
  const profile = () => (Supis.account ? Supis.account.profile : 'guest');

  /* ---------- Di dalam iframe: AI yang bermain ---------- */

  function attachBot(host) {
    document.documentElement.classList.add('is-bot');
    const ring = () => (host.lastCall() ? setTimeout(ring, 100) : host.timeUp()); // bel: gerak terakhir boleh selesai
    let live = 0;
    let sentAt = 0;
    const rule = RULES[host.game.id] || {};
    const read = () => (rule.live ? rule.live(host.hudValues, host.readNumber) : host.readNumber(host.hudValues.score || 0));

    window.addEventListener('message', (event) => {
      if (event.source !== window.parent || event.origin !== ORIGIN || !event.data || !event.data.supis) return;
      const { type, round } = event.data;
      if (type === 'start') host.beginBattle(round);
      else if (type === 'pause') host.pause();
      else if (type === 'resume') host.resume();
      else if (type === 'time') ring();
    });
    return {
      active: true,
      lobby: () => post(window.parent, { type: 'ready', able: host.canThink }),
      hud() {
        const now = performance.now();
        const score = read();
        if (score === live && now - sentAt < 1000) return;
        if (now - sentAt < 150) return;
        live = score;
        sentAt = now;
        post(window.parent, { type: 'live', score });
      },
      finished(end) {
        const cleared = end.result === 'win';
        const score = rule.final ? rule.final(end, read()) : typeof end.score === 'number' ? Math.max(end.score, 0) : read();
        post(window.parent, { type: 'end', score, cleared, result: end.result });
      },
      paused() {},
      picker: () => '',
      label() {},
      go() {},
      publish() {},
      listen() {},
    };
  }

  /* ---------- Di halaman pemain ---------- */

  function attach(host) {
    if (Supis.bot) return attachBot(host);
    const { game } = host;
    const duel = Boolean(game.duel);
    const rule = duel ? { live: () => 0, text: () => '', once: true } : RULES[game.id] || {};
    const read = () => (rule.live ? rule.live(host.hudValues, host.readNumber) : host.readNumber(host.hudValues.score || 0));
    const text = (item) => (rule.text ? rule.text(item) : plain(item.score));

    // Tic Tac Toe solo sudah melawan komputer, jadi pilihannya hanya itu atau teman.
    const versusAi = game.id !== 'tictactoe';
    const saved = store.get('arena', {}) || {};
    const choice = {
      mode: duel && versusAi ? 'ai' : 'solo',
      ai: AI_NAMES[saved.ai] ? saved.ai : 'medium',
      minutes: [1, 3, 5].includes(saved.minutes) ? saved.minutes : 3,
      full: saved.full === true,
    };
    const save = () => store.set('arena', { ai: choice.ai, minutes: choice.minutes, full: choice.full });

    /* Pilihan di layar Start */

    function radios(name, legend, choices, value, change) {
      const field = el('fieldset', { class: 'option arena-option' }, el('legend', {}, legend));
      const row = el('div', { class: 'option-row' });
      for (const item of choices) {
        const input = el('input', { type: 'radio', name, value: String(item.value) });
        input.checked = item.value === value;
        input.addEventListener('change', () => {
          Supis.sound.play('click');
          change(item.value);
        });
        row.append(el('label', { class: 'option-choice' }, [input, el('span', {}, item.label)]));
      }
      field.append(row);
      return field;
    }

    let primaryText = null;
    function showLabel() {
      host.root.dataset.mode = choice.mode;
      host.root.classList.toggle('is-duel', duel && choice.mode !== 'solo');
      if (primaryText) primaryText.textContent = { solo: 'Start', ai: duel ? 'Mulai duel' : 'Lawan AI', friend: 'Pilih teman' }[choice.mode];
    }

    function picker() {
      const modes = duel && versusAi
        ? [{ value: 'ai', label: 'Lawan AI' }, { value: 'friend', label: 'Lawan Teman' }, { value: 'solo', label: 'Tantangan' }]
        : [{ value: 'solo', label: versusAi ? 'Solo' : 'Di perangkat ini' },
          ...(versusAi ? [{ value: 'ai', label: 'Lawan AI' }] : []), { value: 'friend', label: 'Lawan Teman' }];

      const level = radios('arena-ai', 'Tingkat AI', [{ value: 'easy', label: 'Santai' }, { value: 'medium', label: 'Tangguh' }, { value: 'hard', label: 'Jago' }], choice.ai, (value) => {
        choice.ai = value;
        save();
      });
      const time = radios('arena-time', 'Lama battle', [1, 3, 5].map((value) => ({ value, label: value + ' menit' })), choice.minutes, (value) => {
        choice.minutes = value;
        save();
      });
      const box = el('input', { type: 'checkbox' });
      box.checked = choice.full;
      box.addEventListener('change', () => {
        choice.full = box.checked;
        save();
      });
      const full = el('label', { class: 'arena-full' }, [box, el('span', {}, 'Main layar penuh')]);
      const tip = el('p', { class: 'arena-tip' });
      const show = () => {
        level.hidden = choice.mode !== 'ai';
        time.hidden = choice.mode === 'solo' || Boolean(rule.once);
        full.hidden = choice.mode !== 'solo';
        tip.hidden = choice.mode === 'solo';
        tip.textContent = duel ? game.duel + (game.realtime && choice.mode === 'friend' ? ' Perlu koneksi langsung.' : '')
          : game.id === 'sudoku' ? 'Berlomba menyelesaikan Sudoku yang sama di papan masing-masing.'
            : 'Lomba skor di dua layar. Mainkan tantangan yang sama dan raih skor terbaik.';
        showLabel();
      };
      const mode = radios('arena-mode', 'Mode', modes, choice.mode, (value) => {
        choice.mode = value;
        show();
      });
      show();
      return el('div', { class: 'arena-picker' }, [mode, tip, level, time, full]);
    }

    /* ---------- Layar penuh ---------- */

    const marker = document.createComment('game');
    let room = null; // { kind: 'solo' | 'ai' | 'friend', ... }
    let ui = null;
    const listeners = []; // shell.net.listen
    const streams = []; // shell.net.onData

    function requestFull() {
      const page = document.documentElement;
      if (document.fullscreenElement || !page.requestFullscreen) return;
      try {
        const asked = page.requestFullscreen({ navigationUI: 'hide' });
        if (asked && asked.catch) asked.catch(() => {});
      } catch (err) {
        /* iPhone tidak punya layar penuh untuk halaman, arenanya tetap menutupi layar */
      }
    }

    function leaveFull() {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }

    function tool(name, label, svg, action) {
      const button = el('button', { class: 'arena-tool', type: 'button', 'data-tool': name, 'aria-label': label, title: label, html: svg });
      button.addEventListener('click', action);
      return button;
    }

    const ICON = {
      exit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
      full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path class="slash" d="M4 4l16 16" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/></svg>',
      chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="currentColor"/></svg>',
    };

    function side(who) {
      const name = el('b', { class: 'arena-name' });
      const score = el('span', { class: 'arena-score' }, rule.once ? '' : '0');
      const wins = el('span', { class: 'arena-wins', title: 'Ronde dimenangkan' });
      return { name, score, wins, node: el('div', { class: 'arena-player', 'data-side': who }, [name, score, wins]) };
    }

    function build(kind) {
      ui = { me: side('me'), foe: side('foe') };
      ui.clock = el('div', { class: 'arena-clock', role: 'timer' }, '-:--');
      ui.tools = el('div', { class: 'arena-tools' });
      ui.mine = el('div', { class: 'arena-mine' });
      ui.screen = el('div', { class: 'arena-screen' });
      ui.card = el('div', { class: 'arena-card', role: 'dialog', 'aria-live': 'polite', hidden: true });
      ui.pop = el('div', { class: 'arena-pop', 'aria-hidden': 'true' });
      ui.split = el('div', { class: 'arena-split' }, kind === 'solo' || duel ? [ui.mine] : [ui.mine, ui.screen]);
      ui.bar = el('header', { class: 'arena-bar' }, kind === 'solo'
        ? [el('b', { class: 'arena-name' }, game.title), ui.tools]
        : [ui.me.node, ui.clock, ui.foe.node, ui.tools]);
      ui.arena = el('section', { class: 'arena', 'data-kind': kind, 'aria-label': kind === 'solo' ? 'Layar penuh' : 'Arena battle' }, [ui.bar, ui.split, ui.card, ui.pop]);
      if (duel && kind !== 'solo') {
        ui.arena.classList.add('arena-duel');
        host.root.classList.add('is-duel');
        ui.clock.removeAttribute('role');
        if (kind === 'ai') {
          ui.tools.append(tool('pause', 'Jeda atau lanjutkan', Supis.icon('pause'), () => host.state === 'paused' ? host.resume() : host.pause()));
        }
      }
      host.root.before(marker);
      ui.mine.append(host.root);
      document.body.append(ui.arena);
      document.documentElement.classList.add('has-arena');
      if (document.documentElement.requestFullscreen) {
        ui.tools.append(tool('full', 'Layar penuh', ICON.full, () => (document.fullscreenElement ? leaveFull() : requestFull())));
      }
      ui.tools.append(tool('exit', kind === 'solo' ? 'Tutup layar penuh' : 'Keluar dari battle', ICON.exit, askExit));
      requestFull();
    }

    function closeSolo() {
      marker.replaceWith(host.root);
      ui.arena.remove();
      document.documentElement.classList.remove('has-arena');
      ui = null;
      room = null;
      leaveFull();
    }

    // Halaman dimuat ulang supaya ronde solo yang tersimpan, acak, dan pilihannya kembali seperti semula.
    const reload = () => location.replace(location.pathname);

    let exitTimer = 0;
    function askExit(event) {
      if (room.kind === 'solo') {
        if (host.state === 'playing') host.pause();
        closeSolo();
        return;
      }
      const button = event.currentTarget;
      if (room.phase === 'play' && !button.dataset.sure) {
        button.dataset.sure = 'true';
        const warning = duel ? 'Tekan lagi untuk menyerah.' : 'Tekan sekali lagi untuk keluar.';
        button.setAttribute('aria-label', warning);
        toast(warning);
        clearTimeout(exitTimer);
        exitTimer = setTimeout(() => {
          delete button.dataset.sure;
          button.setAttribute('aria-label', 'Keluar dari battle');
        }, 2500);
        return;
      }
      if (duel && room.phase === 'play' && !room.doneMine) {
        if (room.resign) room.resign();
        host.endDuel('lose');
        return;
      }
      exit();
    }

    function exit() {
      if (room.kind === 'friend') room.leave();
      else reload();
    }

    function toast(message) {
      const node = el('p', { class: 'arena-toast' }, message);
      ui.pop.append(node);
      setTimeout(() => node.remove(), 2600);
    }

    function react(emoji, who) {
      const node = el('span', { class: 'arena-emoji', 'data-side': who }, emoji);
      ui.pop.append(node);
      setTimeout(() => node.remove(), 1800);
    }

    /** Kartu di tengah arena: lobi, menunggu, dan hasil. buttons: [{ label, primary, action }] */
    function card({ kind, title, lines, buttons, extra }) {
      const actions = el('div', { class: 'overlay-actions' });
      for (const item of buttons || []) {
        const button = el('button', { class: 'btn' + (item.primary ? ' btn-primary' : ''), type: 'button', 'data-arena': item.id }, item.label);
        button.disabled = Boolean(item.disabled);
        // Tombol yang masih ditekan dari permainan tidak boleh langsung memilih.
        button.addEventListener('click', () => {
          if (performance.now() - shownAt > 400) item.action();
        });
        actions.append(button);
      }
      const shownAt = kind && kind !== 'ready' ? performance.now() : -1000;
      ui.card.dataset.kind = kind || 'ready';
      ui.card.replaceChildren(...[
        el('h2', { class: 'overlay-title' }, title),
        ...(lines || []).filter(Boolean).map((line) => el('p', { class: 'overlay-text' }, line)),
        extra,
        actions,
      ].filter(Boolean));
      ui.card.hidden = false;
      const main = actions.querySelector('.btn-primary:not(:disabled)');
      if (main && !(document.activeElement && document.activeElement.closest('input, textarea'))) main.focus({ preventScroll: true });
    }

    const hideCard = () => {
      ui.card.hidden = true;
    };

    /* ---------- Alur ronde, sama untuk AI dan teman ---------- */

    /** 1 bila a lebih baik. Tuntas dulu, lalu skor, lalu siapa yang tuntas lebih cepat. Rumus yang sama ada di Code.gs. */
    function better(a, b) {
      if (a.cleared !== b.cleared) return a.cleared ? 1 : -1;
      if (a.score !== b.score) return a.score > b.score ? 1 : -1;
      return a.cleared && a.time !== undefined && b.time !== undefined ? Math.sign(b.time - a.time) : 0;
    }
    const timed = () => Math.max(0, Math.round((room.setup.minutes * 60 - room.left) * 10) / 10);

    /** Dasar satu arena. foe: { name }, hooks: { start(round), tick(), stopFoe(), pause(on), rematch() } */
    function createRoom(kind, foeName, setup) {
      store.isolate();
      room = {
        kind,
        setup, // { level, options, minutes }
        phase: 'lobby', // lobby, count, play, wait, result
        number: 0,
        foeName,
        mine: null, // hasil terbaik ronde ini { score, cleared }
        foe: null,
        live: { me: 0, foe: 0 },
        series: { me: 0, foe: 0 },
        gold: 0,
        left: 0,
        doneMine: false,
        doneFoe: false,
      };
      build(kind);
      ui.me.name.textContent = (Supis.account && Supis.account.user && Supis.account.user.name) || 'Kamu';
      ui.foe.name.textContent = foeName;
      if (rule.once) ui.clock.textContent = 'VS';
      showScores();
      host.toReady(); // tutup kartu Start di belakang arena
    }

    function showScores() {
      const mine = room.mine && better(room.mine, { cleared: false, score: room.live.me }) > 0 ? room.mine : { cleared: false, score: room.live.me };
      const foe = room.foe && better(room.foe, { cleared: false, score: room.live.foe }) > 0 ? room.foe : { cleared: false, score: room.live.foe };
      ui.me.score.textContent = text(mine);
      ui.foe.score.textContent = text(foe);
      const lead = better(mine, foe);
      ui.me.node.classList.toggle('is-ahead', lead > 0);
      ui.foe.node.classList.toggle('is-ahead', lead < 0);
      ui.me.wins.textContent = '★'.repeat(Math.min(5, room.series.me)) + (room.series.me > 5 ? ' ' + room.series.me : '');
      ui.foe.wins.textContent = '★'.repeat(Math.min(5, room.series.foe)) + (room.series.foe > 5 ? ' ' + room.series.foe : '');
    }

    let ticker = 0;
    let lastTick = 0;

    function countdown(round) {
      room.phase = 'count';
      room.result = null;
      room.detail = '';
      room.number = round.number;
      Object.assign(room, { mine: null, foe: null, live: { me: 0, foe: 0 }, doneMine: false, doneFoe: false, foeStopped: false, gold: 0, tries: 0, foeTries: 0, left: room.setup.minutes * 60, round });
      showScores();
      showClock();
      let left = COUNTDOWN;
      const step = () => {
        if (!room || room.phase !== 'count' || room.round !== round) return;
        if (left === 0) {
          begin();
          return;
        }
        card({ kind: 'count', title: String(left), lines: ['Siap-siap!'] });
        Supis.sound.play('click', 0.8 + (COUNTDOWN - left) * 0.2);
        left -= 1;
        setTimeout(step, 800);
      };
      step();
    }

    function begin() {
      room.phase = 'play';
      hideCard();
      room.startFoe();
      play();
      clearInterval(ticker);
      lastTick = performance.now();
      ticker = setInterval(tick, 200);
      if (room.began) room.began();
    }

    function play() {
      host.beginBattle({ seed: (room.round.seed + room.tries * 7919) >>> 0, level: room.setup.level, options: room.setup.options });
    }

    function showClock() {
      if (rule.once) return;
      const left = Math.max(0, Math.ceil(room.left));
      ui.clock.textContent = Supis.formatTime(left);
      ui.clock.classList.toggle('is-low', left <= 10);
    }

    function tick() {
      const now = performance.now();
      const paused = room.kind === 'ai' && host.state === 'paused';
      if (!paused && !rule.once) room.left -= (now - lastTick) / 1000;
      lastTick = now;
      showClock();
      if (room.tick) room.tick();
      if (!room || rule.once || room.left > 0) return;
      if (!room.foeStopped) {
        // Juga saat pemain sudah "Cukup segini": skor AI yang masih berjalan harus ikut dihitung.
        room.foeStopped = true;
        if (room.stopFoe) room.stopFoe();
      }
      if (!room.doneMine) {
        if (host.lastCall()) return; // kemenangan yang sudah terjadi boleh menyelesaikan animasinya
        room.doneMine = true;
        host.timeUp();
        if (!room.mine) room.mine = { score: room.live.me, cleared: false };
        settle();
      }
      if (!room.doneFoe && room.left < -(room.kind === 'friend' ? GRACE : AI_GRACE) / 1000) {
        room.doneFoe = true;
        settle();
      }
    }

    /** Satu percobaan selesai. Selama waktunya masih ada, boleh diulang dan yang terbaik yang dihitung. */
    function finished(end) {
      if (duel) {
        if (room.phase !== 'play' || room.doneMine) return;
        room.result = end.result;
        room.detail = end.message || end.title || '';
        // Skor netral menjaga hasil seri di server lama yang membandingkan angka.
        room.mine = { score: end.result === 'win' ? 1 : 0, cleared: end.result === 'win', time: 0 };
        room.doneMine = true;
        if (room.kind === 'ai') room.doneFoe = true;
        settle();
        return;
      }
      const score = rule.final ? rule.final(end, read()) : typeof end.score === 'number' ? Math.max(end.score, 0) : read();
      const attempt = { score, cleared: end.result === 'win', time: timed() };
      if (!room.mine || better(attempt, room.mine) > 0) room.mine = attempt;
      room.live.me = 0;
      room.gold += end.gold || 0;
      room.result = end.result;
      showScores();
      if (room.changed) room.changed(true);
      if (room.doneMine || room.left <= 0) return; // waktunya habis, tick() yang melanjutkan
      if (game.id === 'sudoku' && attempt.cleared) {
        room.doneMine = true;
        settle();
        return;
      }
      room.phase = 'retry';
      card({
        kind: end.result === 'win' ? 'win' : 'over',
        title: end.result === 'win' ? 'Tuntas!' : end.title || 'Game Over',
        lines: ['Skormu ' + text(attempt) + '. Terbaik ronde ini ' + text(room.mine) + '.', 'Waktu masih ada. Yang dihitung skor terbaikmu.'],
        buttons: [
          { id: 'again', label: 'Coba lagi', primary: true, action: () => {
            if (!room || room.phase !== 'retry') return;
            room.phase = 'play';
            room.tries += 1;
            hideCard();
            play();
          } },
          { id: 'enough', label: 'Cukup segini', action: () => {
            room.doneMine = true;
            settle();
          } },
        ],
      });
    }

    function settle() {
      if (room.phase === 'result') return;
      if (room.changed) room.changed(true);
      if (!room.doneMine) return;
      if (!room.doneFoe) {
        room.phase = 'wait';
        card({ kind: 'paused', title: 'Menunggu ' + room.foeName, lines: [duel ? 'Menyinkronkan hasil pertandingan...' : 'Skormu ' + text(room.mine) + '. ' + room.foeName + ' masih main.'] });
        return;
      }
      clearInterval(ticker);
      room.phase = 'result';
      const foe = room.foe || { score: room.live.foe, cleared: false };
      const gone = room.kind === 'friend' && !room.foe && room.foeLost;
      let lead = gone ? 1 : better(room.mine, foe);
      if (rule.once && !gone) lead = room.result === 'win' ? 1 : room.result === 'lose' ? -1 : 0;
      if (lead > 0) room.series.me += 1;
      if (lead < 0) room.series.foe += 1;
      showScores();
      if (room.recorded) room.recorded(lead);
      Supis.sound.play(lead > 0 ? 'win' : lead < 0 ? 'lose' : 'draw');
      const note = (item) => (item.cleared && game.levels ? el('small', {}, 'Tuntas ' + Supis.formatTime(item.time || 0)) : '');
      const board = rule.once ? null : el('div', { class: 'arena-final' }, [
        el('div', {}, [el('span', {}, 'Kamu'), el('b', {}, text(room.mine)), note(room.mine)]),
        el('div', {}, [el('span', {}, room.foeName), el('b', {}, text(foe)), note(foe)]),
      ]);
      card({
        kind: lead > 0 ? 'win' : lead < 0 ? 'lose' : 'draw',
        title: lead > 0 ? 'Kamu menang!' : lead < 0 ? room.foeName + ' menang' : 'Seri!',
        lines: [gone ? room.foeName + ' terputus sebelum selesai.' : room.detail, 'Kedudukan ' + room.series.me + ' - ' + room.series.foe + '.' + (room.gold ? ' Kamu dapat ' + plain(room.gold) + ' gold.' : '')],
        extra: board,
        buttons: [
          { id: 'rematch', label: 'Tanding lagi', primary: true, disabled: gone, action: () => room.rematch() },
          { id: 'exit', label: 'Keluar', action: exit },
        ],
      });
    }

    /* ---------- Lawan AI ---------- */

    const tallyKey = () => 'ai@' + profile() + ':' + game.id;

    function openAi() {
      createRoom('ai', AI_NAMES[choice.ai], { level: host.level, options: Object.assign({}, host.options, { resume: 'new' }), minutes: choice.minutes });
      room.rematch = () => countdown({ number: room.number + 1, seed: (Math.random() * 4294967296) >>> 0 });
      room.recorded = (lead) => {
        const tally = store.get(tallyKey(), null) || { win: 0, lose: 0, draw: 0 };
        tally[lead > 0 ? 'win' : lead < 0 ? 'lose' : 'draw'] += 1;
        store.set(tallyKey(), tally);
      };
      if (duel) {
        room.first = true;
        room.startFoe = () => {};
        room.rematch();
        return;
      }
      const frame = el('iframe', { class: 'arena-frame', title: 'Permainan ' + room.foeName, tabindex: '-1', src: location.pathname + '?bot=' + choice.ai });
      ui.screen.append(frame);
      const send = (message) => frame.contentWindow && post(frame.contentWindow, message);
      let ready = false;

      room.startFoe = () => send({ type: 'start', round: { seed: room.round.seed, level: room.setup.level, options: room.setup.options } });
      room.stopFoe = () => send({ type: 'time' });
      room.pauseFoe = (on) => send({ type: on ? 'pause' : 'resume' });

      window.addEventListener('message', (event) => {
        if (!room || event.source !== frame.contentWindow || event.origin !== ORIGIN || !event.data || !event.data.supis) return;
        const { type, score, cleared } = event.data;
        if (type === 'ready') {
          if (ready) return;
          ready = true;
          room.rematch();
        } else if (type === 'live' && !room.doneFoe) {
          room.live.foe = Number(score) || 0;
          showScores();
        } else if (type === 'end' && room.phase !== 'lobby' && room.phase !== 'count' && !room.doneFoe) {
          const attempt = { score: Number(score) || 0, cleared: cleared === true, time: timed() };
          if (!room.foe || better(attempt, room.foe) > 0) room.foe = attempt;
          room.live.foe = 0;
          showScores();
          if (attempt.cleared || room.left <= 0) {
            room.doneFoe = true;
            settle();
          } else {
            // AI mengulang seperti pemain, sampai waktunya habis.
            const { round } = room;
            room.foeTries += 1;
            setTimeout(() => {
              if (room && room.round === round && !room.doneFoe && room.left > 0) {
                send({ type: 'start', round: { seed: (round.seed + room.foeTries * 7919) >>> 0, level: room.setup.level, options: room.setup.options } });
              }
            }, 900);
          }
        }
      });
      card({ kind: 'paused', title: room.foeName + ' datang...', lines: ['Menyiapkan layar lawan.'] });
    }

    /* ---------- Lawan teman ---------- */

    const nonce = () => Math.random().toString(36).slice(2, 10);

    async function openFriend() {
      const { social, friendPicker } = Supis;
      if (!social || !friendPicker) return;
      // level dan minutes tetap wajib di API lama, namun tidak dipakai mesin duel.
      const setup = duel ? { level: 1, options: { play: 'duel1' }, minutes: 3 }
        : { level: host.level, options: Object.assign({}, host.options, { resume: 'new' }), minutes: choice.minutes };
      if (game.id === 'tictactoe') setup.options.mode = 'two';
      const picked = await friendPicker.open({ game: game.id, level: setup.level, options: setup.options, minutes: setup.minutes });
      if (!picked || room) return;
      history.replaceState(null, '', location.pathname + '?battle=' + picked.battle);
      joinFriend(picked.battle);
    }

    function joinFriend(id) {
      const { social, rtc } = Supis;
      createRoom('friend', 'Teman', { level: 1, options: {}, minutes: 3 });
      const peer = nonce();
      const slot = { v: 0, peer, round: 0, ready: 0, score: 0, best: null, final: null, sig: null, react: null, game: null };
      if (duel) slot.duel = 1;
      const seen = { peer: '', v: -1, react: 0, game: '' };
      let info = null; // { game, level, options, minutes, seed, host, foe }
      let foe = null; // slot teman
      let link = null;
      let video = null;
      let closed = false;
      let timer = 0;
      let busy = false;
      let again = false;
      let lastHeard = 0;
      let failures = 0;
      const openedAt = Date.now();

      const linked = () => Boolean(link && link.connected);
      const live = game.realtime;
      // Hasil final dari simulasi utama tetap dapat tiba melalui server saat kanal langsung putus.
      const awaitingLink = () => live && !(foe && foe.final && foe.final.round === room.number)
        && (!linked() || !foe || foe.playing !== room.number);
      room.canResume = () => !closed && !awaitingLink();
      room.send = (data) => !closed && live && room.phase === 'play' && linked()
        && link.send({ round: room.number, data });
      room.resign = () => { slot.resigned = room.number; };
      const pace = () => (linked() ? 10000 : room.phase === 'play' || room.phase === 'retry' ? 2500 : 1500);

      /* Mengirim */
      function share(urgent) {
        slot.v += 1;
        if (linked()) link.send({ slot: Object.assign({}, slot, { sig: null }) });
        if (urgent) syncNow();
      }

      async function syncNow() {
        clearTimeout(timer);
        if (closed) return;
        if (busy) {
          again = true;
          return;
        }
        busy = true;
        const answer = await social.battle.sync(id, slot);
        busy = false;
        if (closed) return;
        if (answer.ok) {
          failures = 0;
          if (!info) opened(answer.battle);
          if (closed) return;
          heard(answer.foe, answer.foeSeen);
        } else if (answer.code === 'gone' || (!info && ++failures > 3)) {
          stop('Battle ini sudah berakhir', answer.error || 'Undangannya sudah tidak berlaku.');
          return;
        }
        timer = setTimeout(syncNow, again ? 0 : pace());
        again = false;
      }

      function stop(title, line) {
        closed = true;
        clearTimeout(timer);
        clearInterval(ticker);
        if (link) link.close();
        room.phase = 'result';
        host.pause(true);
        card({ kind: 'over', title, lines: [line], buttons: [{ id: 'exit', label: 'Kembali', primary: true, action: reload }] });
      }

      function opened(battle) {
        info = battle;
        room.setup = { level: battle.level, options: battle.options || {}, minutes: battle.minutes };
        room.foeName = battle.foe.name;
        ui.foe.name.textContent = battle.foe.name;
        room.first = battle.host;
        if (battle.game !== game.id || (duel && game.id !== 'tictactoe' && room.setup.options.play !== 'duel1')) {
          stop('Undangan tidak cocok', 'Muat ulang SUPIS GAME di kedua perangkat lalu kirim undangan baru.');
          return;
        }
        if (live && (!rtc || !rtc.supported)) {
          stop('Perlu koneksi langsung', 'Browser ini belum mendukung WebRTC. Buka di browser terbaru atau pilih duel bergiliran.');
          return;
        }
        if (rtc && rtc.supported) {
          link = rtc.open({
            host: battle.host,
            peer,
            onSignal(signal) {
              slot.sig = signal;
              share(true);
            },
            onOpen() {
              toast('Tersambung langsung dengan ' + room.foeName + '.');
              if (!duel) shareScreen();
              share(false);
              showLink();
            },
            onClose: showLink,
            onMessage(message) {
              if (closed) return;
              if (message && message.slot) heard(message.slot, 0);
              else if (live && message && message.round === room.number && room.phase === 'play' && message.data != null) {
                lastHeard = Date.now();
                for (const fn of streams) fn(message.data);
              }
            },
            onVideo: showVideo,
            onVoice: (on) => ui.foe.node.classList.toggle('has-mic', on),
          });
        }
        showFoeCard();
        lobby();
      }

      function shareScreen() {
        const canvas = host.stage.querySelector('canvas');
        if (!canvas || !canvas.captureStream || video) return;
        try {
          [video] = canvas.captureStream(20).getVideoTracks();
          link.setVideo(video);
        } catch (err) {
          video = null; // browser lama: teman melihat skor saja
        }
      }

      function showLink() {
        if (closed) return;
        ui.arena.classList.toggle('is-linked', linked());
        showFoeCard();
        if (live && room.phase === 'lobby') maybeStart();
        syncPlay();
      }

      // Tantangan real-time tidak boleh berjalan sendiri saat pihak kedua
      // masih menghitung mundur atau koneksi langsungnya sedang dipulihkan.
      function syncPlay() {
        if (!live || closed || room.phase !== 'play') return;
        if (awaitingLink()) {
          if (host.state === 'playing') host.pause(true);
          if (!room.waiting) {
            room.waiting = true;
            card({ kind: 'paused', title: 'Menunggu koneksi', lines: ['Pertandingan berlanjut saat kedua pemain tersambung.'], buttons: [{ id: 'exit', label: 'Keluar', action: exit }] });
          }
        } else if (room.waiting) {
          room.waiting = false;
          hideCard();
          host.resume();
        }
      }

      /* Layar teman */
      let player = null;
      const status = el('p', { class: 'arena-status' });
      const avatar = el('span', { class: 'arena-avatar', 'aria-hidden': 'true' });
      const big = el('b', { class: 'arena-big' });
      const grid = el('div', { class: 'arena-mask', 'aria-hidden': 'true' });
      ui.screen.append(el('div', { class: 'arena-foe-card' }, [avatar, big, grid, status]));

      function showVideo(stream) {
        if (duel) return;
        if (!stream) {
          if (player) player.remove();
          player = null;
        } else if (!player) {
          player = el('video', { class: 'arena-video', autoplay: true, muted: true, playsinline: true });
          player.muted = true;
          player.srcObject = stream;
          ui.screen.append(player);
          player.play().catch(() => {});
        }
        showFoeCard();
      }

      function showFoeCard() {
        if (duel) return;
        avatar.textContent = room.foeName.slice(0, 1).toUpperCase();
        big.textContent = rule.once ? '' : ui.foe.score.textContent;
        const mask = foe && foe.game && typeof foe.game.mask === 'string' && /^[0-2]{81}$/.test(foe.game.mask) ? foe.game.mask : '';
        grid.hidden = !mask;
        if (mask) grid.replaceChildren(...[...mask].map((cell) => el('i', { 'data-cell': cell })));
        status.textContent = !foe
          ? 'Menunggu ' + room.foeName + ' masuk...'
          : room.foeLost
            ? room.foeName + ' terputus.'
            : linked() ? 'Terhubung langsung.' : 'Tersambung lewat server. Layar dan mic aktif kalau koneksi langsung berhasil.';
      }

      /* Menerima */
      function heard(next, age) {
        if (typeof age === 'number') lastHeard = Math.max(lastHeard, Date.now() - age);
        const lost = foe && Date.now() - lastHeard > FOE_GONE;
        if (next && typeof next === 'object') {
          if (next.declined) return stop('Tantangan ditolak', room.foeName + ' belum bisa main sekarang.');
          if (next.left) return foeLeft();
          if (duel && game.id !== 'tictactoe' && next.duel !== 1) {
            return stop('Versi teman berbeda', 'Muat ulang SUPIS GAME di kedua perangkat sebelum bertanding.');
          }
          if (next.peer !== seen.peer) {
            const back = Boolean(seen.peer) && next.v !== undefined;
            Object.assign(seen, { peer: next.peer, v: -1, game: '' });
            // Game bergiliran tidak punya waktu habis, jadi ronde yang ditinggal memuat ulang diganti ronde baru.
            if (back && duel && ['play', 'wait', 'count'].includes(room.phase)) {
              clearInterval(ticker);
              room.phase = 'lobby';
              slot.playing = 0;
              room.waiting = false;
              toast(room.foeName + ' memuat ulang halaman. Kita mulai ronde baru.');
              host.toReady();
            }
          }
          if (link) {
            link.meet(next.peer);
            if (next.sig) link.signal(next.sig);
          }
          if (next.v > seen.v) {
            seen.v = next.v;
            const fresh = !foe;
            foe = next;
            if (Array.isArray(next.chat)) for (const message of next.chat.slice(-4)) social.chat.receive(info.foe.id, message); // yang sudah ada dilewati
            // Halaman ini baru dimuat ulang di tengah battle: ikut mulai dari ronde berikutnya.
            if (fresh && next.round > room.number) room.number = next.round;
            readFoe();
            if (fresh) lobby();
          }
        }
        if (Boolean(room.foeLost) !== Boolean(lost)) {
          room.foeLost = lost;
          showFoeCard();
          if (lost) toast(room.foeName + ' terputus. Menunggu tersambung lagi...');
        }
        if (!foe && Date.now() - openedAt > INVITE_WAIT && info && info.host) stop('Belum ada jawaban', room.foeName + ' belum menerima tantanganmu. Coba lagi nanti atau kirim chat dulu.');
      }

      function readFoe() {
        if (foe.react && foe.react.n > seen.react) {
          seen.react = foe.react.n;
          if (REACTIONS.includes(foe.react.e)) react(foe.react.e, 'foe');
        }
        if (foe.round === room.number && room.number && ['play', 'retry', 'wait'].includes(room.phase)) {
          syncPlay();
          room.live.foe = Number(foe.score) || 0;
          if (foe.best) room.foe = { score: Number(foe.best.score) || 0, cleared: foe.best.cleared === true, time: Number(foe.best.time) || 0 };
          const state = JSON.stringify(foe.game || null);
          if (duel && foe.resigned === room.number && !room.doneMine) {
            host.endDuel('win');
          } else if (state !== seen.game && foe.game && (!duel || !room.doneMine)) {
            seen.game = state;
            for (const fn of listeners) fn(foe.game);
          }
          showScores();
          if (foe.final && foe.final.round === room.number && !room.doneFoe) {
            room.doneFoe = true;
            settle();
          }
        }
        showFoeCard();
        if (room.phase === 'lobby' || room.phase === 'result') maybeStart();
      }

      function foeLeft() {
        if (closed) return;
        if (room.phase === 'play' || room.phase === 'retry' || room.phase === 'wait') stop(room.foeName + ' keluar', 'Ronde ini dihentikan. Kamu menang karena bertahan!');
        else stop(room.foeName + ' keluar', 'Battle selesai. Kedudukan akhir ' + room.series.me + ' - ' + room.series.foe + '.');
      }

      /* Lobi: ronde mulai setelah keduanya menekan Siap */
      const nextRound = () => room.number + 1;

      function lobby() {
        if (closed || !info || room.phase !== 'lobby') return;
        const mine = slot.ready === nextRound();
        const theirs = foe && foe.ready === nextRound();
        const where = duel ? game.title + ' · Duel 1 lawan 1' : game.levels ? 'Level ' + room.setup.level : '';
        const rules = duel ? game.duel : room.setup.minutes + ' menit. Skor terbaik yang menang, boleh mengulang selama waktu masih ada.';
        const connecting = live && foe && !linked();
        card({
          title: foe ? 'Lawan ' + room.foeName : 'Menunggu ' + room.foeName,
          lines: [where, foe ? rules : 'Undangan sudah dikirim. Temanmu akan melihatnya di halaman mana pun di SUPIS GAME.', connecting ? 'Menyambungkan kedua perangkat. Kalau gagal, coba jaringan lain atau pilih duel bergiliran.' : foe && (theirs ? room.foeName + ' sudah siap.' : '')],
          buttons: foe
            ? [{ id: 'ready', label: mine ? 'Menunggu ' + room.foeName + '...' : 'Siap!', primary: true, disabled: mine || connecting, action: ready }]
            : [{ id: 'exit', label: 'Batalkan', action: exit }],
        });
      }
      room.lobby = lobby;

      function ready() {
        requestFull();
        slot.ready = nextRound(); // hasil ronde sebelumnya tetap di slot sampai ronde baru mulai, karena teman mungkin belum membacanya
        room.phase = 'lobby';
        share(true);
        maybeStart();
      }

      function maybeStart() {
        if (!foe || slot.ready !== nextRound() || foe.ready < nextRound() || (live && !linked())) {
          lobby();
          return;
        }
        const number = nextRound();
        seen.game = '';
        Object.assign(slot, { round: number, final: null, best: null, score: 0, game: null, resigned: 0, playing: 0 });
        room.waiting = false;
        room.first = (number % 2 === 1) === info.host;
        countdown({ number, seed: (info.seed + number * 104729) >>> 0 });
        share(false);
      }

      room.rematch = ready;
      room.startFoe = () => share(true);
      // Teman bisa mulai sedikit lebih dulu, jadi langkahnya dibaca lagi setelah ronde di sini siap.
      room.began = () => {
        seen.game = '';
        if (live) {
          slot.playing = room.number;
          share(false);
          syncPlay();
        }
        readFoe();
      };
      room.changed = (urgent) => {
        slot.score = room.live.me;
        slot.best = room.mine;
        if (room.doneMine && !slot.final && room.mine) {
          slot.final = { round: room.number, score: room.mine.score, cleared: room.mine.cleared, time: room.mine.time || 0, result: room.result || 'over' };
        }
        share(urgent);
      };
      let sentAt = 0;
      let sentScore = -1;
      room.tick = () => {
        if (room.live.me !== sentScore && performance.now() - sentAt > 500) {
          sentAt = performance.now();
          sentScore = room.live.me;
          room.changed(false);
        }
        if (room.foeLost && room.phase === 'wait' && !room.doneFoe && Date.now() - lastHeard > FOE_GONE * 1.5) {
          room.doneFoe = true;
          settle();
        }
      };
      room.publish = (data) => {
        if (closed || room.phase !== 'play') return;
        slot.game = data;
        share(true);
      };
      room.leave = async () => {
        closed = true;
        clearTimeout(timer);
        slot.left = true;
        slot.v += 1;
        if (link) {
          link.send({ slot });
          link.close();
        }
        await Promise.race([social.battle.sync(id, slot), new Promise((done) => setTimeout(done, 1500))]);
        reload();
      };

      /* Mic, chat, reaksi */
      const mic = tool('mic', 'Nyalakan mic', ICON.mic, async () => {
        if (!link || !link.connected) {
          toast('Mic bisa dipakai setelah tersambung langsung.');
          return;
        }
        const answer = await link.setMic(!link.mic);
        if (!answer.ok) toast(answer.error);
        mic.setAttribute('aria-pressed', String(link.mic));
        mic.setAttribute('aria-label', link.mic ? 'Matikan mic' : 'Nyalakan mic');
      });
      mic.setAttribute('aria-pressed', 'false');
      const chat = tool('chat', 'Chat', ICON.chat, () => Supis.chat && info && Supis.chat.toggle(info.foe));
      ui.tools.prepend(mic, chat);
      const bar = el('div', { class: 'arena-reactions', role: 'group', 'aria-label': 'Kirim reaksi' }, REACTIONS.map((emoji) => {
        const button = el('button', { type: 'button', 'aria-label': 'Kirim ' + emoji }, emoji);
        button.addEventListener('click', () => {
          slot.react = { n: Date.now(), e: emoji };
          react(emoji, 'me');
          share(!linked());
        });
        return button;
      }));
      if (duel) ui.arena.append(bar);
      else ui.screen.append(bar);
      document.addEventListener('supis:chat-sent', (event) => {
        if (closed || !info || !event.detail || event.detail.to !== info.foe.id) return;
        // Dititipkan di slot, jadi sampai dalam 1-3 detik juga saat belum tersambung langsung.
        slot.chat = [...(slot.chat || []), event.detail.message].slice(-4);
        share(!linked());
      });
      window.addEventListener('pagehide', () => {
        if (closed) return;
        slot.v += 1;
        social.battle.sync(id, slot); // reload tetap boleh kembali, jadi belum dianggap keluar
      });

      card({ kind: 'paused', title: 'Membuka arena...', lines: [] });
      syncNow();
    }

    /* ---------- Yang dipanggil js/core.js ---------- */

    const arena = {
      /** true selama battle: layar Start, akhir ronde, dan rekornya diurus arena. */
      get active() { return Boolean(room && room.kind !== 'solo'); },
      get withFriend() { return Boolean(room && room.kind === 'friend'); },
      get first() { return Boolean(room && room.first); },
      get skill() { return room && room.kind === 'ai' ? choice.ai : 'medium'; },
      get canResume() { return !room || !room.canResume || room.canResume(); },
      get note() { return duel ? game.duel : room && room.kind === 'friend' ? 'Waktu battle tetap berjalan.' : ''; },
      picker,
      label(node) {
        primaryText = node;
        showLabel();
      },
      go() {
        if (choice.mode === 'ai') openAi();
        else if (choice.mode === 'friend') openFriend();
        else {
          if (choice.full && !room) {
            room = { kind: 'solo' };
            build('solo');
          }
          host.begin('start');
        }
      },
      lobby() {
        if (room && room.lobby) room.lobby();
      },
      hud() {
        if (!room || room.kind === 'solo' || room.phase !== 'play') return;
        const score = read();
        if (score === room.live.me) return;
        room.live.me = score;
        showScores();
      },
      paused(on) {
        if (room && room.pauseFoe) room.pauseFoe(on);
        if (duel && room && room.kind === 'ai') ui.tools.querySelector('[data-tool="pause"]').innerHTML = Supis.icon(on ? 'play' : 'pause');
      },
      finished,
      publish(data) {
        if (room && room.publish) room.publish(data);
      },
      listen(fn) {
        listeners.push(fn);
      },
      send(data) { return room && room.send && room.send(data); },
      onData(fn) { streams.push(fn); },
    };

    // Diundang, menerima undangan, atau halamannya dimuat ulang di tengah battle.
    const invited = new URLSearchParams(location.search).get('battle');
    if (invited && /^[A-Za-z0-9-]{8,40}$/.test(invited)) {
      document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
        if (!room && Supis.social) joinFriend(invited);
      }));
    }
    return arena;
  }

  Supis.battle = { attach };
})();
