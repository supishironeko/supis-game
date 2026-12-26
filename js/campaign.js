/* Pemilih level bersama untuk game dengan misi berurutan. Nomor level dimulai dari 1. */
(function () {
  'use strict';

  const { el, icon, account, sound } = Supis;

  function rating(count) {
    const row = el('span', { class: 'level-stars', role: 'img', 'aria-label': count + ' dari 3 bintang' });
    for (let i = 0; i < 3; i++) row.append(el('span', { class: i < count && 'lit' }, '★'));
    return row;
  }

  Supis.campaign = function (game, levels, ready, state) {
    if (game.levels !== levels.length) throw new Error('Jumlah level berbeda dari config.js');
    const progress = () => account.progress(game.id);
    let saved = progress();
    let level = saved.unlocked;
    let picked = false;

    const title = el('h2', { id: 'map-title' }, 'Pilih level');
    const close = el('button', { type: 'button', class: 'btn' }, 'Tutup');
    const status = el('p', { class: 'map-status' });
    const grid = el('div', { class: 'map-grid' });
    const dialog = el('dialog', { class: 'level-map', 'aria-labelledby': 'map-title' }, [
      el('div', { class: 'map-head' }, [title, close]), status, grid,
    ]);
    document.body.append(dialog);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', (event) => event.stopPropagation());

    function select(number) {
      if (number < 1 || number > progress().unlocked) return;
      if (dialog.open) dialog.close();
      picked = true;
      level = number;
      sound.play('click');
      ready();
    }

    function drawMap() {
      const { best, stars, unlocked, cleared } = progress();
      status.textContent = cleared + '/' + game.levels + ' tuntas  ·  ' + stars + '/' + (game.levels * 3) + ' bintang';
      if (state() === 'paused') status.textContent += '. Memilih level akan mengulang permainan.';
      grid.replaceChildren(...levels.map(({ name }, index) => {
        const n = index + 1;
        const locked = n > unlocked;
        const score = best[n] || 0;
        const text = locked ? 'terkunci' : name + ', ' + score + ' bintang';
        const button = el('button', {
          type: 'button', class: 'level-tile', disabled: locked, title: text,
          'data-level': n, 'aria-current': n === level && 'step', 'aria-label': 'Level ' + n + ', ' + text,
        }, [String(n), locked ? el('span', { html: icon('lock') }) : rating(score)]);
        button.addEventListener('click', () => select(n));
        return button;
      }));
    }

    function focusLevel() {
      const current = grid.querySelector('[aria-current]');
      current.focus({ preventScroll: true });
      current.scrollIntoView({ block: 'nearest' });
    }

    function open() {
      drawMap();
      dialog.showModal();
      focusLevel();
    }

    // Riwayat perangkat lain kadang baru tiba setelah kartu Start sudah tampil.
    function refresh() {
      const before = saved;
      saved = progress();
      if (before.stars === saved.stars && before.unlocked === saved.unlocked) return;
      if (state() === 'ready') {
        if (!picked || level > saved.unlocked) level = saved.unlocked;
        ready();
      }
      if (dialog.open) {
        drawMap();
        focusLevel();
      }
    }
    document.addEventListener('supis:account', refresh);
    window.addEventListener('pageshow', refresh);

    function panel(kind, stars) {
      const { best, cleared } = progress();
      const current = levels[level - 1];
      const win = kind === 'win';
      const count = win ? stars : best[level] || 0;
      const choose = el('button', { type: 'button', class: 'level-select', 'data-action': 'choose-level' }, [
        el('span', {}, 'Level ' + level + ' / ' + game.levels), rating(count), el('b', {}, 'Pilih level'),
      ]);
      choose.addEventListener('click', open);
      const mission = el('div', { class: 'level-mission' }, choose);
      if (kind === 'ready' || kind === 'paused' || kind === 'lose') {
        mission.append(el('strong', {}, current.name), el('p', {}, current.goal));
      } else if (win && cleared === game.levels && level === game.levels) {
        mission.append(el('strong', {}, 'Semua ' + cleared + ' level tuntas!'));
      }
      return mission;
    }

    return {
      /** Battle: pakai level ini walau belum terbuka. Mengembalikan true bila pemain memang sudah boleh memainkannya. */
      force(number) {
        level = Math.min(levels.length, Math.max(1, Math.floor(number) || 1));
        picked = true;
        return level <= progress().unlocked;
      },
      get level() { return level; },
      get last() { return level === levels.length; },
      next: () => select(level + 1),
      panel, open,
    };
  };
})();
