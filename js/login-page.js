/* Halaman masuk: pintu depan arcade. Tanpa sesi, js/gate.js mengarahkan semua halaman ke sini,
   dan setelah berhasil pemain diantar ke Supis.gate.target(). */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, account, forms, scenes, store, gate } = Supis;
  const { field, form, serverButton } = forms;

  const box = document.getElementById('login');
  const target = gate.target();
  const targetGame = games.find((game) => target.startsWith('games/' + game.id + '.html'));

  const BLOCKED = 'Browser ini memblokir penyimpanan situs, jadi login tidak bisa diingat dan gamenya belum bisa dibuka. Izinkan cookie dan data situs, atau keluar dari mode privat, lalu muat ulang halaman ini.';
  const OFFLINE = 'Kamu sedang offline. Sambungkan internet dulu untuk masuk atau daftar.';

  /* ---------- Sudah pernah masuk di browser ini? Kalau belum, tab Daftar yang terbuka. ---------- */

  function canStore() {
    try {
      localStorage.setItem('supis:login:test', '1');
      localStorage.removeItem('supis:login:test');
      return true;
    } catch (err) {
      return false;
    }
  }

  function returning() {
    if (store.get('login:known', false)) return true;
    try {
      return Object.keys(localStorage).some((key) => key.startsWith('supis:account:log:') && key !== 'supis:account:log:guest');
    } catch (err) {
      return false;
    }
  }

  const storageWorks = canStore();
  // Diisikan lagi, supaya browser tidak mengisinya dengan akun situs lain di alamat github.io yang sama.
  const lastName = String(store.get('login:name', '') || '');
  let mode = returning() ? 'login' : 'register';

  /* ---------- Username acak ---------- */

  const THINGS = ['ular', 'komet', 'layang', 'durian', 'manggis', 'nitro', 'koin', 'balok', 'menara', 'angkot', 'joystick', 'kumbang'];
  const MOODS = ['gesit', 'kilat', 'santai', 'iseng', 'jago', 'ngebut', 'nekat', 'kalem'];
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const randomName = () => pick(THINGS) + '.' + pick(MOODS) + (10 + Math.floor(Math.random() * 990));

  /* ---------- Form ---------- */

  const tidy = (value) => value.trim().toLowerCase();
  const emailTip = (value) => (value.includes('@') && tidy(value) !== lastName ? 'Akun di sini pakai username, bukan email. Email yang terisi sendiri biasanya milik situs lain.' : '');
  /** Bagian depan email, sebagai usulan username. */
  const fromEmail = (value) => (value.includes('@') ? tidy(value).split('@')[0].replace(/[^a-z0-9._]/g, '').slice(0, 20) : value);

  function usernameField(options) {
    const item = field(Object.assign({ name: 'username', label: 'Username' }, options, {
      attrs: { type: 'text', autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false' },
    }));
    // Huruf besar selalu dikecilkan, jadi pemain melihat username yang sebenarnya dipakai.
    item.input.addEventListener('blur', () => { item.input.value = tidy(item.input.value); });
    return item;
  }

  function connect(action) {
    return ({ username, password }) => (storageWorks ? account[action]({ username: tidy(username), password }) : Promise.resolve({ ok: false, error: 'Izinkan penyimpanan situs dulu, caranya ada di atas.' }));
  }

  function registerLink() {
    const button = el('button', { class: 'btn-link', type: 'button' }, 'Daftar di sini');
    button.addEventListener('click', () => {
      choose('register');
      box.querySelector('[name="username"]').focus();
    });
    return el('p', { class: 'switch' }, ['Belum punya akun? ', button]);
  }

  function loginForm() {
    return form({
      fields: [
        usernameField({ check: 'login', tip: emailTip }),
        field({ name: 'password', label: 'Password', check: 'password', attrs: { type: 'password', autocomplete: 'current-password' } }),
      ],
      submit: 'Masuk',
      busy: 'Sedang masuk...',
      send: connect('login'),
      done: arrive,
      after: [
        registerLink(),
        el('p', { class: 'fine-print' }, 'Akun lama yang dulu daftar pakai email: ketik emailnya di kolom username.'),
      ],
    });
  }

  function registerForm() {
    return form({
      before: [el('p', { class: 'free-name' }, 'Buat akun baru yang tidak ada kaitannya dengan akunmu di tempat lain. Anonim juga boleh, misalnya user123.')],
      fields: [
        usernameField({
          check: 'username',
          hint: '3 sampai 20 huruf, angka, titik, atau garis bawah.',
          action: { label: 'Acak', title: 'Buatkan username acak', run: (input) => { input.value = randomName(); } },
        }),
        field({ name: 'password', label: 'Password', check: 'newPassword', hint: 'Minimal 8 karakter, ada huruf dan angka.', attrs: { type: 'password', autocomplete: 'new-password' } }),
      ],
      submit: 'Buat akun',
      busy: 'Membuat akun...',
      send: connect('register'),
      done: arrive,
      blame: (error) => (/username/i.test(error) ? 'username' : ''),
      after: [
        el('p', { class: 'fine-print' }, 'Pakai password baru, jangan yang dari akun lain, lalu catat. Kami tidak menyimpan email, jadi password yang lupa tidak bisa dipulihkan otomatis.'),
      ],
    });
  }

  /* ---------- Tab Masuk dan Daftar ---------- */

  const tabs = [['login', 'Masuk'], ['register', 'Daftar']].map(([id, label]) => {
    const tab = el('button', { type: 'button', role: 'tab', id: 'tab-' + id, 'aria-controls': 'form-panel' }, label);
    tab.addEventListener('click', () => {
      Supis.sound.play('click');
      choose(id);
    });
    return { id, tab };
  });
  const tablist = el('div', { class: 'form-tabs', role: 'tablist', 'aria-label': 'Masuk atau daftar' }, tabs.map((item) => item.tab));
  const panel = el('div', { role: 'tabpanel', id: 'form-panel' });

  /** Username yang sudah diketik ikut pindah ke tab lain, password tidak. */
  function choose(id) {
    const typed = panel.querySelector('[name="username"]');
    const name = typed && tidy(typed.value) !== lastName ? typed.value : '';
    mode = id;
    for (const item of tabs) {
      item.tab.setAttribute('aria-selected', String(item.id === id));
      item.tab.tabIndex = item.id === id ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', 'tab-' + id);
    panel.replaceChildren(id === 'login' ? loginForm() : registerForm());
    const input = panel.querySelector('[name="username"]');
    input.value = id === 'login' ? name || lastName : fromEmail(name);
    input.dispatchEvent(new Event('input')); // sarannya ikut menyesuaikan
  }

  tablist.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    choose(mode === 'login' ? 'register' : 'login');
    tabs.find((item) => item.id === mode).tab.focus();
  });

  /* ---------- Setelah berhasil ---------- */

  function leave() {
    location.replace(target);
  }

  /** Langsung ke tujuan, kecuali ada ronde lama di browser ini yang bisa ikut ke akun. */
  function arrive() {
    store.set('login:known', true);
    if (!gate.signedIn()) {
      notice.textContent = BLOCKED;
      return;
    }
    if (!account.guestCount) {
      box.replaceChildren(el('p', { class: 'arrive', role: 'status' }, 'Halo, ' + account.user.name + '. Pintunya kebuka...'));
      leave();
      return;
    }

    const title = el('h2', { tabindex: '-1' }, 'Halo, ' + account.user.name);
    const skip = el('button', { class: 'btn', type: 'button' }, 'Nanti saja');
    skip.addEventListener('click', leave);
    const move = serverButton('Pindahkan dan lanjut', 'Memindahkan...', async () => {
      const answer = await account.importGuest();
      if (answer.ok) leave();
      return answer;
    }, 'btn btn-primary');
    box.replaceChildren(
      el('div', { class: 'arrive' }, [
        title,
        el('p', {}, 'Ada ' + Supis.formatNumber(account.guestCount) + ' ronde yang dimainkan di browser ini sebelum kamu punya akun. Pindahkan supaya riwayat, rekor, dan gold-nya masuk ke akunmu.'),
        move.button,
        move.message,
        skip,
      ])
    );
    title.focus();
  }

  // Masuk lewat tab lain: tab ini ikut diantar ke tujuannya.
  window.addEventListener('storage', () => gate.check());

  /* ---------- Pemberitahuan: penyimpanan diblokir atau offline ---------- */

  const notice = el('p', { class: 'booth-notice', role: 'status' });

  function showNotice() {
    notice.textContent = !storageWorks ? BLOCKED : navigator.onLine === false ? OFFLINE : '';
  }

  window.addEventListener('online', showNotice);
  window.addEventListener('offline', showNotice);

  /* ---------- Tampilkan ---------- */

  box.replaceChildren(
    notice,
    tablist,
    ...(targetGame ? [el('p', { class: 'booth-next', 'data-game': targetGame.id }, ['Setelah ini langsung ke ', el('b', {}, targetGame.title), '.'])] : []),
    panel
  );
  choose(mode);
  showNotice();

  document.getElementById('lineup').append(
    ...games.map((game) =>
      el('li', { class: 'mini-cab', 'data-game': game.id }, [
        el('span', { class: 'mini-name' }, game.title),
        el('span', { class: 'mini-screen', html: scenes.screen(game.id) }),
        el('span', { class: 'mini-panel', html: scenes.panel(game.id) }),
      ])
    )
  );
})();
