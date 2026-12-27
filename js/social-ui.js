/* Tampilan sosial di semua halaman kecuali halaman masuk: undangan battle, kabar chat baru, panel chat, dan dialog
   pilih teman. Datanya dari Supis.social (js/social.js), kontraknya ada di docs/V8.md.
   Semuanya harus bisa tampil di atas arena battle (z-index 40) tanpa mengganggu permainan di bawahnya.
   Teks dari pemain lain selalu ditulis sebagai teks biasa (lewat el), tidak pernah sebagai HTML. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, social, sound, ui } = Supis;
  if (Supis.bot || !social) return; // di iframe lawan AI tidak ada tampilan sosial

  const base = document.body.dataset.game ? '../' : '';
  const INVITE_LIFE = 120000;
  const CHAT_TOAST = 8000;
  const CHAT_PACE = 4000;
  const MAX_TEXT = 300;
  const QUICK = ['Ayo battle!', 'Gas lagi?', 'GG!', 'Bentar ya', 'Hampir aja', 'Jago banget'];
  const FAILED = 'Belum terkirim. Cek internetmu, lalu coba lagi.';
  const UNSUPPORTED = 'Fitur teman belum aktif, server perlu diperbarui dulu.';

  const svg = (path) => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + path + '</svg>';
  const CLOSE = svg('<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>');
  const CHAT = svg('<path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="currentColor"/>');

  /* ---------- Potongan yang dipakai juga oleh js/friends-page.js ---------- */

  /** Kepingan berisi huruf depan nama. Warnanya tetap untuk pemain yang sama. */
  function avatar({ id, name }) {
    const tone = [...String(id)].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
    return el('span', { class: 'chip', 'data-tone': tone, 'aria-hidden': 'true' }, [...String(name || '?')][0].toUpperCase());
  }

  /** Lampu mesin: menyala bila temannya online. */
  const lamp = (online) => el('span', { class: 'lamp', 'data-on': online ? 'true' : 'false' }, online ? 'Online' : 'Offline');

  /** Teman yang online di atas, lalu urut nama. */
  const sorted = (friends) => [...(friends || [])].sort((a, b) => Number(Boolean(b.online)) - Number(Boolean(a.online)) || String(a.name).localeCompare(String(b.name), 'id'));

  /** Ganti isi satu kotak tanpa menghilangkan fokus keyboard: tombol yang sama dikenali dari data-key. */
  function swap(box, nodes) {
    const active = document.activeElement;
    const key = active && box.contains(active) ? active.dataset.key : '';
    box.replaceChildren(...nodes.filter(Boolean));
    if (!key) return;
    const next = box.querySelector('[data-key="' + CSS.escape(key) + '"]');
    if (next) next.focus({ preventScroll: true });
  }

  let dialogs = 0;
  /** Dialog dengan papan nama berwarna. closed() dipanggil sekali setelah ditutup. */
  function openDialog({ title, name, closed }) {
    const id = 'social-dialog-' + (dialogs += 1);
    const close = el('button', { class: 'btn', type: 'button' }, 'Tutup');
    const body = el('div', { class: 'social-body' });
    const node = el('dialog', { class: 'social-dialog', 'data-dialog': name, 'aria-labelledby': id }, [el('div', { class: 'social-sign' }, [el('h2', { id }, title), close]), body]);
    close.addEventListener('click', () => node.close());
    for (const type of ['keydown', 'keyup']) node.addEventListener(type, (event) => event.stopPropagation());
    node.addEventListener('close', () => {
      node.remove();
      closed();
    });
    document.body.append(node);
    node.showModal();
    return { node, body, close };
  }

  /* ---------- Pemberitahuan ----------
     Muncul di atas layar. Tidak mengambil fokus dan tidak menjeda permainan. */

  const tray = el('div', { class: 'social-toasts', role: 'log', 'aria-live': 'polite', 'aria-label': 'Pemberitahuan' });
  tray.addEventListener('mousedown', (event) => event.preventDefault()); // diklik pun, fokus tetap di game
  document.body.append(tray);

  const remember = {
    get() {
      try {
        return JSON.parse(sessionStorage.getItem('supis:chat-toast')) || {};
      } catch (err) {
        return {};
      }
    },
    set(value) {
      try {
        sessionStorage.setItem('supis:chat-toast', JSON.stringify(value));
      } catch (err) {
        /* paling buruk kabar yang sama muncul lagi di halaman berikutnya */
      }
    },
  };

  const invited = new Map(); // id battle -> { node, seenAt }
  const dropped = new Set(); // ditolak, dibuka, atau kedaluwarsa

  const currentBattle = () => new URLSearchParams(location.search).get('battle');

  function inviteToast(invite, game) {
    const accept = el('button', { class: 'btn btn-primary', type: 'button', 'data-invite': 'accept' }, 'Terima');
    const decline = el('button', { class: 'btn', type: 'button', 'data-invite': 'decline' }, 'Tolak');
    const about = game.duel ? 'Duel 1 lawan 1' : ['Lomba skor', game.levels && invite.level && 'Level ' + invite.level, invite.minutes && invite.minutes + ' menit'].filter(Boolean).join(', ');
    accept.addEventListener('click', () => {
      dropped.add(invite.battle);
      sound.play('click');
      location.href = base + 'games/' + game.id + '.html?battle=' + encodeURIComponent(invite.battle);
    });
    decline.addEventListener('click', () => {
      dropInvite(invite.battle);
      sound.play('click');
      social.battle.decline(invite.battle);
    });
    return el('div', { class: 'social-toast', 'data-kind': 'invite', 'data-game': game.id }, [
      ui.gameIcon(game.id),
      el('p', {}, [el('b', {}, invite.from.name), ' menantangmu di ', el('b', {}, game.title), about && el('small', {}, about)].filter(Boolean)),
      el('div', { class: 'toast-actions' }, [accept, decline]),
    ]);
  }

  function dropInvite(id) {
    dropped.add(id);
    const item = invited.get(id);
    if (item) item.node.remove();
    invited.delete(id);
  }

  function showInvites() {
    const now = Date.now();
    const alive = new Set();
    for (const invite of social.invites || []) {
      const game = Supis.games.find((item) => item.id === invite.game);
      if (!game || !invite.from || dropped.has(invite.battle) || invite.battle === currentBattle()) continue;
      const known = invited.get(invite.battle);
      if (known && now - known.seenAt > INVITE_LIFE) {
        dropInvite(invite.battle);
        continue;
      }
      alive.add(invite.battle);
      if (known) continue;
      const node = inviteToast(invite, game);
      invited.set(invite.battle, { node, seenAt: now });
      tray.prepend(node);
      sound.play('levelup');
      setTimeout(showInvites, INVITE_LIFE + 50);
    }
    for (const [id, item] of invited) {
      if (alive.has(id)) continue;
      item.node.remove();
      invited.delete(id);
    }
  }

  const chatToasts = new Map(); // id teman -> { node, timer }

  function dropChatToast(id) {
    const item = chatToasts.get(id);
    if (!item) return;
    clearTimeout(item.timer);
    item.node.remove();
    chatToasts.delete(id);
  }

  const asked = new Set(); // chat yang isinya sudah diminta dari halaman ini

  /** Isi pesannya diambil sekali per teman. Setelah itu js/social.js yang memperbarui lognya sendiri. */
  function showChatNews() {
    const shown = remember.get();
    let changed = false;
    for (const friend of social.friends || []) {
      if (!social.unread(friend.id) || chat.isOpen(friend.id)) {
        dropChatToast(friend.id);
        continue;
      }
      const last = social.chat.log(friend.id).filter((item) => !item.mine).pop();
      if (!last && !asked.has(friend.id)) {
        asked.add(friend.id);
        social.chat.load(friend.id);
      }
      if (!last || (shown[friend.id] || 0) >= last.at) continue;
      shown[friend.id] = last.at;
      changed = true;
      dropChatToast(friend.id);
      const reply = el('button', { class: 'btn', type: 'button', html: CHAT });
      reply.append('Balas');
      const close = el('button', { class: 'toast-close', type: 'button', 'aria-label': 'Tutup pemberitahuan', html: CLOSE });
      const node = el('div', { class: 'social-toast', 'data-kind': 'chat' }, [
        avatar(friend),
        el('p', {}, [el('b', {}, friend.name), el('span', { class: 'toast-text' }, last.text)]),
        el('div', { class: 'toast-actions' }, [reply, close]),
      ]);
      reply.addEventListener('click', () => chat.open(friend));
      close.addEventListener('click', () => dropChatToast(friend.id));
      tray.append(node);
      chatToasts.set(friend.id, { node, timer: setTimeout(() => dropChatToast(friend.id), CHAT_TOAST) });
      sound.play('turn');
    }
    if (changed) remember.set(shown);
  }

  /* ---------- Panel chat ---------- */

  const chat = (function () {
    let friend = null; // { id, name } yang sedang dibuka
    let back = null; // elemen yang fokus sebelum panel dibuka
    let loading = false;
    let problem = '';
    let parts = null;
    let count = 0;
    const pending = new Map(); // id teman -> pesan yang belum diterima server
    const drafts = new Map();
    const nodes = new Map(); // kunci -> elemen di log, supaya pembaca layar hanya membaca yang baru

    function build() {
      const name = el('h2', { id: 'chat-name' });
      const state = el('span', { class: 'chat-state' });
      const face = el('span', {});
      const close = el('button', { class: 'chat-close', type: 'button', 'aria-label': 'Tutup chat', html: CLOSE });
      const log = el('div', { class: 'chat-log', role: 'log', tabindex: '0', 'aria-label': 'Isi chat' });
      const input = el('input', { id: 'chat-input', type: 'text', maxlength: MAX_TEXT, autocomplete: 'off', enterkeyhint: 'send', placeholder: 'Tulis chat' });
      const send = el('button', { class: 'btn btn-primary', type: 'submit' }, 'Kirim');
      const form = el('form', { class: 'chat-form' }, [el('label', { class: 'visually-hidden', for: 'chat-input' }, 'Tulis chat'), input, send]);
      const quick = el('div', { class: 'chat-quick', role: 'group', 'aria-label': 'Balasan cepat' }, QUICK.map((text) => {
        const button = el('button', { type: 'button' }, text);
        button.addEventListener('click', () => submit(text));
        return button;
      }));
      const panel = el('section', { class: 'chat-panel', role: 'dialog', 'aria-labelledby': 'chat-name', hidden: true }, [
        el('header', { class: 'chat-head' }, [face, el('div', { class: 'chat-who' }, [name, state]), close]),
        log,
        quick,
        form,
        el('p', { class: 'chat-note' }, 'Chat disimpan di server game. Jangan kirim password.'),
      ]);
      parts = { panel, name, state, face, log, input, quick, form };
      close.addEventListener('click', shut);
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (submit(input.value)) input.value = '';
      });

      // Ketikan tidak boleh sampai ke game. Tombol yang sudah ditahan sejak sebelum panel dibuka tetap diteruskan saat
      // dilepas, supaya tidak dianggap masih ditekan oleh game.
      const down = new Set();
      panel.addEventListener('keydown', (event) => {
        event.stopPropagation();
        down.add(event.code);
        if (event.key === 'Escape' && !event.isComposing) {
          event.preventDefault();
          shut();
        }
      });
      panel.addEventListener('keyup', (event) => {
        if (down.delete(event.code)) event.stopPropagation();
      });
      document.body.append(panel);

      // Keyboard HP menutupi bagian bawah layar, jadi panelnya dinaikkan setinggi keyboard itu.
      const view = window.visualViewport;
      if (view) {
        const lift = () => {
          if (panel.hidden) return;
          panel.style.setProperty('--lift', Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)) + 'px');
          panel.style.setProperty('--room', Math.round(view.height) + 'px');
        };
        view.addEventListener('resize', lift);
        view.addEventListener('scroll', lift);
        parts.lift = lift;
      }
    }

    const isOpen = (id) => Boolean(friend) && !document.hidden && (!id || friend.id === id);
    const current = () => (social.friends || []).find((item) => item.id === friend.id);

    /** Kirim teks. Pesannya langsung tampil, dan ditandai bila gagal. */
    function submit(value, again) {
      const text = String(value).replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
      if (!text || !friend) return false;
      const to = friend.id;
      const list = pending.get(to) || [];
      pending.set(to, list);
      const item = again || { id: 'wait-' + (count += 1), mine: true, text, at: Date.now() };
      item.state = 'sending';
      if (!again) list.push(item);
      // social.js memasukkan pesannya ke log selama dikirim. Yang di log itu disembunyikan supaya tidak tampil dobel.
      item.before = new Set(social.chat.log(to).map((old) => old.id));
      const sent = social.chat.send(to, text);
      draw(true);
      sent.then((answer) => {
        if (answer && answer.ok) list.splice(list.indexOf(item), 1);
        else Object.assign(item, { state: 'failed', error: (answer && answer.error) || FAILED });
        draw(true);
      });
      return true;
    }

    function messageNode(item) {
      const text = el('p', { class: 'chat-text' }, item.text);
      const meta = el('span', { class: 'chat-meta' });
      return el('div', { class: 'chat-message', 'data-mine': item.mine ? 'true' : 'false' }, [el('span', { class: 'visually-hidden' }, item.mine ? 'Kamu: ' : friend.name + ': '), text, meta]);
    }

    function setMeta(node, item) {
      const state = item.state || 'sent';
      if (node.dataset.state === state && state !== 'failed') return;
      node.dataset.state = state;
      const meta = node.querySelector('.chat-meta');
      if (state === 'sending') meta.textContent = 'Mengirim...';
      else if (state === 'failed') {
        const retry = el('button', { type: 'button', class: 'btn-link' }, 'Kirim ulang');
        retry.addEventListener('click', () => {
          parts.input.focus({ preventScroll: true });
          submit(item.text, item);
        });
        meta.replaceChildren(item.error + ' ', retry);
      } else meta.textContent = ui.clock(item.at);
    }

    function draw(stick) {
      if (!friend || !parts) return;
      const { log } = parts;
      const info = current();
      parts.name.textContent = (info && info.name) || friend.name || friend.id;
      parts.face.replaceChildren(avatar(info || friend));
      parts.state.replaceChildren(info ? lamp(info.online) : '');

      const wait = pending.get(friend.id) || [];
      const hidden = (item) => item.pending || (item.mine && wait.some((mine) => mine.text === item.text && !mine.before.has(item.id)));
      const list = [...social.chat.log(friend.id).filter((item) => !hidden(item)), ...wait];
      const wanted = [];
      const note = (key, make) => {
        if (!nodes.has(key)) nodes.set(key, make());
        wanted.push(nodes.get(key));
      };
      if (!list.length) {
        if (problem) {
          nodes.delete('problem');
          note('problem', () => {
            const retry = el('button', { class: 'btn', type: 'button' }, 'Coba lagi');
            retry.addEventListener('click', load);
            return el('div', { class: 'chat-empty' }, [el('p', {}, problem), retry]);
          });
        } else if (loading) note('loading', () => el('p', { class: 'chat-empty' }, 'Memuat chat...'));
        else note('empty', () => el('p', { class: 'chat-empty' }, 'Belum ada chat. Sapa duluan, yuk!'));
      }
      let day = '';
      for (const item of list) {
        const label = ui.day(item.at);
        if (label !== day) note('day:' + label, () => el('p', { class: 'chat-day' }, label));
        day = label;
        note(item.id, () => messageNode(item));
        setMeta(nodes.get(item.id), item);
      }

      const atEnd = stick || log.scrollHeight - log.scrollTop - log.clientHeight < 60;
      const grew = wanted.length !== log.children.length;
      for (const node of [...log.children]) if (!wanted.includes(node)) node.remove();
      wanted.forEach((node, index) => {
        if (log.children[index] !== node) log.insertBefore(node, log.children[index] || null);
      });
      if (stick || (grew && atEnd)) log.scrollTop = log.scrollHeight;
    }

    async function load() {
      if (!friend || loading) return;
      const { id } = friend;
      loading = true;
      problem = '';
      draw();
      const answer = await social.chat.load(id);
      loading = false;
      if (!friend) return;
      if (friend.id !== id) {
        load();
        return;
      }
      if (!answer.ok) problem = social.supported === false ? UNSUPPORTED : answer.error || 'Chat belum bisa dimuat.';
      read();
      draw(true);
    }

    function read() {
      if (isOpen() && social.unread(friend.id)) social.chat.markRead(friend.id);
    }

    /** Ada kabar dari social.js. Chat yang terbuka langsung dianggap terbaca. */
    function update() {
      if (!friend) return;
      if (!loading) read();
      draw();
    }

    function open(player) {
      if (!player || !player.id) return;
      if (!parts) build();
      const wasOpen = Boolean(friend);
      if (!wasOpen) back = document.activeElement;
      else drafts.set(friend.id, parts.input.value);
      if (wasOpen && friend.id !== player.id) {
        nodes.clear();
        parts.log.replaceChildren();
      }
      friend = { id: player.id, name: player.name };
      parts.input.value = drafts.get(friend.id) || '';
      parts.panel.hidden = false;
      document.documentElement.classList.add('has-chat');
      if (parts.lift) parts.lift();
      dropChatToast(friend.id);
      // Mengetik sambil main sendirian pasti kalah, jadi permainannya dijeda. Battle dengan teman tetap berjalan.
      if (!document.querySelector('.arena[data-kind="friend"]')) document.dispatchEvent(new CustomEvent('supis:pause'));
      // Di layar sentuh keyboard tidak langsung dibuka, supaya chatnya terbaca dulu.
      if (window.matchMedia('(pointer: coarse)').matches) parts.log.focus({ preventScroll: true });
      else parts.input.focus({ preventScroll: true });
      social.pace(CHAT_PACE);
      draw(true);
      load();
    }

    function shut() {
      if (!friend) return;
      drafts.set(friend.id, parts.input.value);
      const focused = parts.panel.contains(document.activeElement);
      friend = null;
      problem = '';
      nodes.clear();
      parts.log.replaceChildren();
      parts.panel.hidden = true;
      document.documentElement.classList.remove('has-chat');
      social.pace(null);
      if (!focused) return;
      // Game yang dijeda menunggu di tombol Lanjut, bukan di papannya.
      const stage = document.querySelector('#game .stage');
      const paused = document.querySelector('#game[data-state="paused"] .overlay [data-action="primary"]');
      const target = back && back.isConnected && back !== document.body ? back : stage;
      const next = target === stage && paused ? paused : target;
      if (next) next.focus({ preventScroll: true });
      back = null;
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) update();
    });

    return {
      open,
      close: shut,
      toggle(player) {
        if (friend && player && friend.id === player.id) shut();
        else open(player);
      },
      isOpen,
      update,
    };
  })();

  Supis.chat = { open: chat.open, toggle: chat.toggle, close: chat.close };

  /* ---------- Pilih teman untuk battle ---------- */

  let picking = null; // satu dialog dalam satu waktu

  function pickFriend({ game, level, options, minutes }) {
    if (picking) return picking;
    picking = new Promise((resolve) => {
      const favourite = new URLSearchParams(location.search).get('lawan');
      const info = Supis.games.find((item) => item.id === game) || {};
      let loading = !social.me;
      let problem = '';
      let sending = '';
      let failed = null; // { id, error }
      let battle = null;
      let open = true;

      const about = info.duel ? info.title + ' · Duel 1 lawan 1' : [info.title, 'lomba skor', info.levels && 'level ' + level, minutes && minutes + ' menit'].filter(Boolean).join(', ');
      const { node, body, close } = openDialog({
        title: 'Pilih teman',
        name: 'pick',
        closed() {
          open = false;
          picking = null;
          document.removeEventListener('supis:social', draw);
          resolve(battle ? { battle } : null);
        },
      });
      node.addEventListener('cancel', (event) => {
        if (sending) event.preventDefault();
      });

      async function challenge(friend) {
        if (sending) return;
        sending = friend.id;
        failed = null;
        sound.play('click');
        draw();
        const answer = await social.battle.create({ to: friend.id, game, level, options, minutes });
        sending = '';
        if (!open) {
          if (answer.ok) social.battle.decline(answer.battle); // dialognya terlanjur ditutup paksa
          return;
        }
        if (answer.ok) {
          battle = answer.battle;
          node.close();
          return;
        }
        failed = { id: friend.id, error: answer.error || FAILED };
        draw();
      }

      function row(friend) {
        const mine = sending === friend.id;
        const button = el('button', { class: 'btn btn-primary', type: 'button', 'data-key': 'go:' + friend.id, 'aria-disabled': Boolean(sending) && 'true' }, mine ? 'Mengirim...' : 'Tantang');
        button.append(el('span', { class: 'visually-hidden' }, ' ' + friend.name));
        button.addEventListener('click', () => challenge(friend));
        return el('li', { class: 'pick-row' + (friend.id === favourite ? ' is-picked' : ''), 'data-id': friend.id }, [
          avatar(friend),
          el('div', { class: 'who' }, [el('b', {}, friend.name), lamp(friend.online)]),
          button,
          failed && failed.id === friend.id ? el('p', { class: 'row-error', role: 'alert' }, failed.error) : '',
        ]);
      }

      function draw() {
        if (!open) return;
        close.disabled = Boolean(sending);
        const add = el('a', { class: 'btn', href: base + 'teman.html', 'data-key': 'add' }, 'Tambah teman baru');
        const friends = sorted(social.friends);
        friends.sort((a, b) => Number(b.id === favourite) - Number(a.id === favourite));
        if (social.supported === false) return swap(body, [el('p', { class: 'social-state' }, UNSUPPORTED)]);
        if (!friends.length && loading) return swap(body, [el('p', { class: 'social-state', role: 'status' }, 'Memuat daftar teman...')]);
        if (!friends.length && problem) {
          const retry = el('button', { class: 'btn btn-primary', type: 'button', 'data-key': 'retry' }, 'Coba lagi');
          retry.addEventListener('click', load);
          return swap(body, [el('p', { class: 'social-state', role: 'alert' }, problem), el('div', { class: 'social-foot' }, retry)]);
        }
        if (!friends.length) {
          return swap(body, [el('p', { class: 'social-state' }, 'Belum ada teman di daftarmu. Tambah dulu lewat ID atau namanya, lalu tantang dari sini.'), el('div', { class: 'social-foot' }, add)]);
        }
        const offline = friends.every((friend) => !friend.online);
        swap(body, [
          el('p', { class: 'pick-about' }, about + (offline ? '. Belum ada yang online, tapi undangan tetap berlaku 2 menit.' : '')),
          el('ul', { class: 'pick-list' }, friends.map(row)),
          el('div', { class: 'social-foot' }, add),
        ]);
        return undefined;
      }

      async function load() {
        loading = true;
        problem = '';
        draw();
        const answer = await social.refresh();
        loading = false;
        if (answer && !answer.ok) problem = answer.error || 'Daftar teman belum bisa dimuat.';
        draw();
        const first = open && document.activeElement === close && body.querySelector('.is-picked .btn');
        if (first) first.focus();
      }

      document.addEventListener('supis:social', draw);
      load();
    });
    return picking;
  }

  Supis.friendPicker = { open: pickFriend };

  // Dari halaman Teman (?lawan=SP...): layar Start langsung di mode Lawan Teman.
  if (new URLSearchParams(location.search).has('lawan')) {
    document.addEventListener('DOMContentLoaded', () => {
      const mode = document.querySelector('input[name="arena-mode"][value="friend"]');
      if (mode && !mode.checked) mode.click();
    });
  }

  let updating = false; // menandai chat terbaca mengirim supis:social lagi
  function update() {
    if (updating) return;
    updating = true;
    chat.update();
    showInvites();
    showChatNews();
    updating = false;
  }

  document.addEventListener('supis:social', update);
  update();

  Supis.socialUi = { avatar, lamp, sorted, swap, openDialog, UNSUPPORTED, FAILED };
})();
