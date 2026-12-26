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
    const CHAPTER_SIZE = 10;
    const chapterCount = Math.ceil(levels.length / CHAPTER_SIZE);
    const progress = () => account.progress(game.id);
    let saved = progress();
    let level = saved.unlocked;
    let picked = false;

    const title = el('h2', { id: 'map-title' }, 'Pilih level');
    const close = el('button', { type: 'button', class: 'btn' }, 'Tutup');
    const status = el('p', { class: 'map-status' });
    const progressFill = el('span', { class: 'map-progress-fill' });
    const progressBar = el('div', {
      class: 'map-progress', role: 'progressbar', 'aria-label': 'Progres level',
      'aria-valuemin': '0', 'aria-valuemax': String(game.levels), 'aria-valuenow': '0',
    }, progressFill);
    const chapters = chapterCount > 1 ? el('nav', { class: 'map-chapters', 'aria-label': 'Lompat babak' }) : null;
    const grid = el('div', { class: 'map-grid' });
    const dialog = el('dialog', { class: 'level-map', 'aria-labelledby': 'map-title' }, [
      el('div', { class: 'map-head' }, [title, close]),
      el('div', { class: 'map-summary' }, [status, progressBar]),
      chapters,
      grid,
    ].filter(Boolean));
    document.body.append(dialog);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('keydown', (event) => event.stopPropagation());

    function markActiveTab(chapterNum) {
      if (!chapters) return;
      for (const tab of chapters.children) {
        const on = tab.dataset.chapter === String(chapterNum);
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }

    if (chapters) {
      grid.addEventListener('scroll', () => {
        const headers = grid.querySelectorAll('.map-chapter');
        if (!headers.length) return;
        const baseTop = grid.getBoundingClientRect().top;
        let seen = 1;
        for (const head of headers) {
          if (head.getBoundingClientRect().top - baseTop <= 48) seen = Number(head.dataset.chapter) || seen;
        }
        markActiveTab(seen);
      }, { passive: true });
    }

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
      const activeChapter = Math.floor((level - 1) / CHAPTER_SIZE) + 1;
      const pct = game.levels ? Math.round((cleared / game.levels) * 100) : 0;
      status.textContent = cleared + '/' + game.levels + ' tuntas  ·  ' + stars + '/' + (game.levels * 3) + ' bintang';
      if (state() === 'paused') status.textContent += '. Memilih level akan mengulang permainan.';
      progressBar.setAttribute('aria-valuenow', String(cleared));
      progressBar.setAttribute('aria-valuetext', cleared + ' dari ' + game.levels + ' level tuntas (' + pct + '%)');
      progressFill.style.width = pct + '%';

      if (chapters) {
        const tabs = [];
        for (let c = 1; c <= chapterCount; c++) {
          const start = (c - 1) * CHAPTER_SIZE + 1;
          const end = Math.min(levels.length, start + CHAPTER_SIZE - 1);
          let cCleared = 0;
          for (let n = start; n <= end; n++) if ((best[n] || 0) > 0) cCleared++;
          const cLocked = start > unlocked;
          const cDone = cCleared === end - start + 1;
          const isActive = c === activeChapter;
          const tab = el('button', {
            type: 'button',
            class: 'map-tab' + (isActive ? ' is-active' : ''),
            'data-chapter': String(c),
            'data-locked': cLocked ? 'true' : false,
            'data-cleared': cDone ? 'true' : false,
            'aria-pressed': isActive ? 'true' : 'false',
            title: 'Babak ' + c + ' · Lv ' + start + '–' + end + (cDone ? ' (Tuntas)' : cLocked ? ' (Terkunci)' : ''),
          }, 'Babak ' + c);
          tab.addEventListener('click', () => {
            sound.play('click');
            markActiveTab(c);
            const target = grid.querySelector('.map-chapter[data-chapter="' + c + '"]');
            if (target) target.scrollIntoView({ block: 'start', behavior: Supis.reducedMotion ? 'auto' : 'smooth' });
          });
          tabs.push(tab);
        }
        chapters.replaceChildren(...tabs);
      }

      const nodes = [];
      levels.forEach(({ name }, index) => {
        const n = index + 1;
        if (chapterCount > 1 && index % CHAPTER_SIZE === 0) {
          const c = Math.floor(index / CHAPTER_SIZE) + 1;
          const start = n;
          const end = Math.min(levels.length, n + CHAPTER_SIZE - 1);
          let cStars = 0;
          let cCleared = 0;
          for (let k = start; k <= end; k++) {
            const s = best[k] || 0;
            cStars += s;
            if (s > 0) cCleared++;
          }
          const maxStars = (end - start + 1) * 3;
          const cDone = cCleared === end - start + 1;
          const cLocked = start > unlocked;
          nodes.push(el('div', {
            class: 'map-chapter',
            'data-chapter': String(c),
            'data-active': c === activeChapter ? 'true' : false,
            'data-cleared': cDone ? 'true' : false,
            'data-locked': cLocked ? 'true' : false,
          }, [
            el('span', { class: 'map-chapter-title' }, 'Babak ' + c + ' · Lv ' + start + '–' + end),
            el('span', { class: 'map-chapter-stars', 'aria-label': cStars + ' dari ' + maxStars + ' bintang' }, [
              el('span', { class: 'lit', 'aria-hidden': 'true' }, '★'),
              ' ' + cStars + '/' + maxStars,
            ]),
          ]));
        }
        const locked = n > unlocked;
        const score = best[n] || 0;
        const boss = n % CHAPTER_SIZE === 0;
        const bossNote = boss ? ' (Ujian Babak)' : '';
        const text = locked ? 'terkunci' : name + ', ' + score + ' bintang';
        const content = [
          boss && el('span', { class: 'level-boss-mark', 'aria-hidden': 'true' }, '👑'),
          String(n),
          locked ? el('span', { html: icon('lock') }) : rating(score),
        ].filter(Boolean);
        const button = el('button', {
          type: 'button', class: 'level-tile', disabled: locked, title: text + bossNote,
          'data-level': n, 'data-boss': boss ? 'true' : false,
          'aria-current': n === level && 'step', 'aria-label': 'Level ' + n + bossNote + ', ' + text,
        }, content);
        button.addEventListener('click', () => select(n));
        nodes.push(button);
      });
      grid.replaceChildren(...nodes);
    }

    function focusLevel() {
      const current = grid.querySelector('[aria-current]');
      if (!current) return;
      current.focus({ preventScroll: true });
      if (level <= CHAPTER_SIZE) grid.scrollTop = 0;
      else current.scrollIntoView({ block: 'center' });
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
