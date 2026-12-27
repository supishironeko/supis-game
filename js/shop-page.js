/* Toko skin: panggung untuk skin yang disorot, saringan, satu etalase per game dengan contoh skin yang bergerak,
   tombol beli dan pakai, dan cara mendapat gold.
   Nama, harga, dan efek ada di js/config.js, gambarnya di js/skins/<game>.js, saldonya di js/wallet.js. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, skins, wallet, ui, sound } = Supis;
  const { icon } = ui;
  const gold = (amount) => ui.number(amount) + ' gold';

  const counters = document.getElementById('counters');
  const news = document.getElementById('shop-news'); // dibacakan pembaca layar setelah membeli atau memakai

  /* ---------- Contoh yang bergerak ----------
     Hanya kanvas yang terlihat yang digambar, bergiliran paling banyak PER_FRAME tiap frame. Panggung selalu digambar.
     Kanvas yang keluar layar dikosongkan supaya memorinya kembali. */

  const RATIO = 3 / 4;
  const MIN_WIDTH = 160; // ukuran terkecil yang dijanjikan ke js/skins/<game>.js, lihat docs/V4.md
  const PER_FRAME = 5;
  const STILL = 1.2; // detik yang digambar saat gerakan dikurangi
  const visible = new Set();
  let turn = 0;
  let running = false;

  function paint(item, time) {
    const { canvas, ctx, game, skin } = item;
    const box = canvas.clientWidth;
    if (!box) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(box * dpr);
    const height = Math.round(width * RATIO);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const w = Math.max(MIN_WIDTH, box);
    ctx.setTransform(width / w, 0, 0, width / w, 0, 0);
    ctx.save();
    try {
      skins.preview(game.id, ctx, w, w * RATIO, skin.id, time);
    } catch (err) {
      visible.delete(item); // satu gambar yang rusak tidak boleh menghentikan yang lain
      watcher.unobserve(canvas);
      console.warn('Contoh skin gagal digambar:', game.id, skin.id, err);
    }
    ctx.restore();
  }

  function tick(now) {
    if (!visible.size) {
      running = false;
      return;
    }
    const items = [...visible].filter((item) => item !== stage.item);
    if (visible.has(stage.item)) paint(stage.item, now / 1000);
    const count = Math.min(PER_FRAME, items.length);
    for (let i = 0; i < count; i += 1) paint(items[(turn + i) % items.length], now / 1000);
    turn = items.length ? (turn + count) % items.length : 0;
    requestAnimationFrame(tick); // berhenti sendiri di tab yang tersembunyi
  }

  const itemOf = new WeakMap();
  const watcher = new IntersectionObserver((changes) => {
    for (const { target, isIntersecting } of changes) {
      const item = itemOf.get(target);
      target.parentElement.classList.toggle('is-seen', isIntersecting);
      if (!isIntersecting) target.width = target.height = 1;
      if (Supis.reducedMotion) {
        if (isIntersecting) paint(item, STILL);
      } else if (isIntersecting) visible.add(item);
      else visible.delete(item);
    }
    if (visible.size && !running) {
      running = true;
      requestAnimationFrame(tick);
    }
  }, { rootMargin: '20px' });

  if (Supis.reducedMotion) {
    window.addEventListener('resize', () => [stage, ...cards].forEach((card) => card.item.canvas.width > 1 && paint(card.item, STILL)));
  }

  /* ---------- Satu skin ---------- */

  const cards = [];
  const TIERS = [
    { id: 'dasar', label: 'Dasar', shape: '<circle cx="12" cy="12" r="8"/>' },
    { id: 'perak', label: 'Perak', shape: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/>' },
    { id: 'safir', label: 'Safir', shape: '<path d="M6 3h12l5 6-11 13L1 9z"/>' },
    { id: 'mahkota', label: 'Mahkota', shape: '<path d="m2 6 5.500 5L12 3l4.500 8L22 6l-2 14H4z"/>' },
  ];
  /** Kelangkaan mengikuti urutan skin satu game, dari yang gratis sampai yang paling mahal. */
  const tierOf = (game, skin) => TIERS[Math.min(TIERS.length - 1, skins.list(game.id).indexOf(skin))];
  const tierLabel = (tier) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + tier.shape + '</svg><span>' + tier.label + '</span>';
  const DOUBLE_CLICK = 500; // ms. Klik kedua pada "Ya, beli" jatuh di "Pakai dan main" yang muncul di tempat yang sama
  let asking = null; // kartu yang sedang meminta konfirmasi, paling banyak satu

  function button(label, className, action) {
    const node = el('button', { class: 'btn ' + (className || ''), type: 'button' }, label);
    node.addEventListener('click', action);
    return node;
  }

  function equip(card) {
    skins.equip(card.game.id, card.skin.id);
    sound.play('click');
    news.textContent = card.skin.name + ' dipakai.';
    card.step = '';
    updateAll();
  }

  function stateOf({ game, skin }) {
    if (skins.current(game.id) === skin.id) return 'used';
    if (skins.owned(game.id, skin.id)) return 'owned';
    return wallet.balance >= skin.price ? 'ready' : 'poor';
  }

  function ask(card) {
    if (asking && asking !== card) {
      asking.step = '';
      update(asking);
    }
    asking = card;
    card.step = 'ask';
    sound.play('click');
    update(card);
    card.action.querySelector('button').focus({ preventScroll: true });
    card.action.scrollIntoView({ block: 'nearest' }); // tombol Batal ikut terlihat di atas menu bawah
  }

  function cancel(card) {
    asking = null;
    card.step = '';
    update(card);
    const back = card.action.querySelector('button');
    if (back) back.focus();
  }

  async function buy(card) {
    asking = null;
    card.step = 'busy';
    let answer;
    try {
      answer = await wallet.buy(card.game.id, card.skin.id);
    } catch (err) {
      answer = { ok: false };
    }
    card.step = answer.ok ? 'won' : '';
    card.wonAt = performance.now();
    card.error.textContent = answer.ok ? '' : answer.error || 'Belum berhasil. Coba lagi sebentar lagi.';
    updateAll();
    const next = card.action.querySelector('a, button');
    if (next) next.focus({ preventScroll: true });
    card.action.scrollIntoView({ block: 'nearest' });
    if (!answer.ok) return;
    sound.play('buy');
    celebrate(card);
    news.textContent = card.skin.name + ' jadi milikmu. Sisa ' + gold(wallet.balance) + '.';
  }

  /** Koin berhamburan dari etalase, sekali dan sebentar. */
  function celebrate(card) {
    if (Supis.reducedMotion) return;
    const burst = el('div', { class: 'burst', 'aria-hidden': 'true' }, el('em'));
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2;
      const reach = 55 + (i % 3) * 28;
      const coin = el('i', { html: icon('gold') });
      coin.style.setProperty('--x', Math.round(Math.cos(angle) * reach * 1.3) + 'px');
      coin.style.setProperty('--y', Math.round(Math.sin(angle) * reach) + 'px');
      coin.style.animationDelay = (i % 4) * 30 + 'ms';
      burst.append(coin);
    }
    for (let i = 0; i < 18; i += 1) {
      const angle = (i / 18) * Math.PI * 2 + 0.2;
      const reach = 90 + (i % 4) * 30;
      const paper = el('b');
      paper.style.setProperty('--x', Math.round(Math.cos(angle) * reach * 1.2) + 'px');
      paper.style.setProperty('--y', Math.round(Math.sin(angle) * reach + 40) + 'px');
      paper.style.setProperty('--r', (i % 2 ? 1 : -1) * (240 + i * 20) + 'deg');
      paper.style.setProperty('--c', ['#ff6552', '#7fdcd2', '#ffc531', '#ffffff'][i % 4]);
      burst.append(paper);
    }
    card.window.append(burst);
    card.node.classList.add('is-won');
    setTimeout(() => {
      burst.remove();
      card.node.classList.remove('is-won');
    }, 2000);
  }

  const ACTIONS = {
    used: () => [el('p', { class: 'skin-used', html: icon('check') + '<span>Dipakai</span>' })],
    owned: (card) => [button('Pakai', '', () => equip(card))],
    ready: (card) => [button('Beli ' + gold(card.skin.price), 'btn-primary', () => ask(card))],
    poor({ skin }) {
      const bar = el('div', { class: 'saving', 'aria-hidden': 'true' }, el('i'));
      bar.firstChild.style.width = Math.floor((wallet.balance / skin.price) * 100) + '%';
      return [el('p', { class: 'skin-short' }, 'Kurang ' + gold(skin.price - wallet.balance)), bar];
    },
    ask: (card) => [
      el('p', { class: 'skin-ask' }, 'Beli ' + card.skin.name + '? Sisa gold-mu nanti ' + ui.number(wallet.balance - card.skin.price) + '.'),
      button('Ya, beli', 'btn-primary', () => buy(card)),
      button('Batal', '', () => cancel(card)),
    ],
    won(card) {
      const play = el('a', { class: 'btn btn-primary', href: 'games/' + card.game.id + '.html' }, 'Pakai dan main');
      play.addEventListener('click', () => skins.equip(card.game.id, card.skin.id));
      return [el('p', { class: 'skin-ask' }, card.skin.name + ' jadi milikmu!'), play, button('Pakai saja', '', () => equip(card))];
    },
  };

  /** Tombol hanya dibuat ulang bila isinya berubah, supaya fokus keyboard tidak hilang. */
  function update(card) {
    if (card.step === 'busy') return;
    const state = stateOf(card);
    if (card.step === 'ask' && state !== 'ready') card.step = '';
    if (card.step === 'won' && state !== 'owned') card.step = '';
    const step = card.step || state;
    const shown = step + (step === 'poor' || step === 'ask' ? wallet.balance : '');
    if (shown === card.shown) return;
    const hadFocus = card.action.contains(document.activeElement);
    card.shown = shown;
    card.node.dataset.state = state;
    card.tag.hidden = state === 'owned' || state === 'used';
    card.action.replaceChildren(...ACTIONS[step](card));
    if (step !== 'ready') card.error.textContent = '';
    if (hadFocus) (card.action.querySelector('a, button') || card.title).focus({ preventScroll: true });
  }

  function ignoreDoubleClick(card, event) {
    if (card.step !== 'won' || performance.now() - card.wonAt > DOUBLE_CLICK) return;
    event.preventDefault();
    event.stopPropagation();
  }

  const priceText = (skin) => icon('gold') + '<span class="visually-hidden">Harga </span><b>' + ui.number(skin.price) + '</b><span class="visually-hidden"> gold</span>';

  function skinCard(game, skin) {
    const canvas = el('canvas', { role: 'img', 'aria-label': 'Contoh ' + skin.name });
    const tag = el('p', { class: 'price-tag', html: priceText(skin) });
    const zoom = el('button', { class: 'skin-zoom', type: 'button', 'aria-label': 'Lihat ' + skin.name + ' lebih besar', html: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 1 0 13 6.500 6.500 0 0 1 0-13zM15.500 15.500 21 21M10.500 7.500v6M7.500 10.500h6" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>' });
    zoom.addEventListener('click', () => openBox(game, skin));
    const tier = tierOf(game, skin);
    const card = {
      game,
      skin,
      tag,
      step: '', // '', 'ask', 'busy', atau 'won'
      shown: '',
      title: el('h3', { tabindex: '-1' }, skin.name),
      window: el('div', { class: 'skin-window' }, [zoom, canvas, tag]),
      action: el('div', { class: 'skin-action' }),
      error: el('p', { class: 'skin-error', role: 'alert' }),
    };
    card.node = el('li', { class: 'skin', 'data-tier': tier.id }, [
      el('p', { class: 'tier', html: tierLabel(tier) }),
      card.window,
      card.title,
      el('p', { class: 'skin-effect' }, effectOf(skin)),
      card.action,
      card.error,
    ]);
    card.node.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && card.step === 'ask') cancel(card);
    });
    card.action.addEventListener('click', (event) => ignoreDoubleClick(card, event), true);
    card.item = { canvas, ctx: canvas.getContext('2d'), game, skin };
    itemOf.set(canvas, card.item);
    watcher.observe(canvas);
    cards.push(card);
    return card.node;
  }

  function effectOf(skin) {
    return skin.effect ? skin.effect + '.' : 'Tampilan bawaan, gratis dari awal.';
  }

  /* ---------- Panggung ----------
     Kartu biasa dengan game dan skin yang bisa ditukar, jadi tombol beli dan pakainya sama dengan di etalase.
     Berganti sendiri di antara skin mahkota yang belum dimiliki, atau dibuka besar dari etalase lewat dialog. */

  const REST = 6500;
  const slot = document.getElementById('podium');
  const picks = games.filter((game) => skins.list(game.id).length).map((game) => ({ game, skin: skins.list(game.id)[skins.list(game.id).length - 1] }));
  let spot = 0;
  let held = false; // pemain sedang melihat atau menekan panggung

  function makeStage() {
    const canvas = el('canvas', { role: 'img' });
    const tag = el('p', { class: 'price-tag' });
    const card = {
      tag,
      step: '',
      shown: '',
      title: el('h2', { tabindex: '-1' }),
      window: el('div', { class: 'skin-window' }, [canvas, tag]),
      action: el('div', { class: 'skin-action' }),
      error: el('p', { class: 'skin-error', role: 'alert' }),
      tier: el('p', { class: 'tier' }),
      home: el('p', { class: 'podium-game' }),
      effect: el('p', { class: 'skin-effect' }),
      item: { canvas, ctx: canvas.getContext('2d') },
    };
    const turnTo = (step) => () => {
      held = true;
      spot = (spot + step + picks.length) % picks.length;
      showStage(picks[spot].game, picks[spot].skin);
      sound.play('click');
    };
    const arrow = (name, label, step) => {
      const node = el('button', { type: 'button', 'aria-label': label, html: icon(name) });
      node.addEventListener('click', turnTo(step));
      return node;
    };
    card.place = el('span', {});
    card.node = el('div', { class: 'podium' }, [
      el('div', { class: 'podium-show' }, card.window),
      el('div', { class: 'podium-text' }, [card.tier, card.title, card.home, card.effect, card.action, card.error,
        el('div', { class: 'podium-nav' }, [arrow('left', 'Skin sebelumnya', -1), card.place, arrow('right', 'Skin berikutnya', 1)])]),
    ]);
    card.action.addEventListener('click', (event) => ignoreDoubleClick(card, event), true);
    card.node.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || card.step !== 'ask') return;
      event.preventDefault(); // batal membeli, dialognya tetap terbuka
      cancel(card);
    });
    for (const type of ['pointerenter', 'focusin']) card.node.addEventListener(type, () => { held = true; });
    for (const type of ['pointerleave', 'focusout']) card.node.addEventListener(type, () => { held = false; });
    itemOf.set(canvas, card.item);
    return card;
  }

  const stage = makeStage();

  function showStage(game, skin) {
    if (asking === stage) asking = null;
    const tier = tierOf(game, skin);
    Object.assign(stage, { game, skin, step: '', shown: '' });
    Object.assign(stage.item, { game, skin });
    stage.node.dataset.game = game.id;
    stage.node.dataset.tier = tier.id;
    stage.tier.innerHTML = tierLabel(tier);
    stage.tag.innerHTML = priceText(skin);
    stage.title.textContent = skin.name;
    stage.home.replaceChildren(ui.gameIcon(game.id), game.title);
    stage.effect.textContent = effectOf(skin);
    stage.error.textContent = '';
    stage.place.textContent = spot + 1 + ' / ' + picks.length;
    stage.item.canvas.setAttribute('aria-label', 'Contoh ' + skin.name);
    update(stage);
    if (Supis.reducedMotion) {
      paint(stage.item, STILL);
      return;
    }
    stage.node.classList.remove('is-new-show');
    requestAnimationFrame(() => stage.node.classList.add('is-new-show'));
  }

  const box = el('dialog', { class: 'podium-box', 'aria-label': 'Pratinjau skin' });
  const close = el('button', { class: 'podium-close', type: 'button', 'aria-label': 'Tutup' }, '×');
  close.addEventListener('click', () => box.close());
  box.addEventListener('click', (event) => {
    if (event.target === box) box.close(); // ketuk di luar kartu
  });
  box.append(close);
  box.addEventListener('close', () => {
    slot.append(stage.node);
    slot.style.minHeight = '';
    held = false;
    showStage(picks[spot].game, picks[spot].skin);
  });
  document.body.append(box);

  function openBox(game, skin) {
    slot.style.minHeight = slot.offsetHeight + 'px';
    box.append(stage.node);
    showStage(game, skin);
    sound.play('click');
    box.showModal();
  }

  if (!Supis.reducedMotion) {
    setInterval(() => {
      if (held || document.hidden || box.open || stage.step || !visible.has(stage.item)) return;
      spot = (spot + 1) % picks.length;
      showStage(picks[spot].game, picks[spot].skin);
    }, REST);
  }

  /* ---------- Etalase dan daftar game ---------- */

  const stocked = games.filter((game) => skins.list(game.id).length);
  const links = new Map(); // id game -> { link, count, shelf, category }
  const rail = document.getElementById('shop-games');

  for (const game of stocked) {
    const count = el('span', { class: 'rail-count' });
    const link = el('a', { href: '#' + game.id }, [ui.gameIcon(game.id), el('span', { class: 'rail-name' }, game.title), count]);
    rail.append(el('li', { 'data-game': game.id }, link));

    const shelf =
      el('section', { class: 'counter', id: game.id, 'data-game': game.id, 'aria-labelledby': game.id + '-title' }, [
        el('div', { class: 'counter-sign' }, [
          ui.gameIcon(game.id),
          el('h2', { id: game.id + '-title' }, game.title),
          el('a', { class: 'btn', href: 'games/' + game.id + '.html', 'aria-label': 'Main ' + game.title }, 'Main'),
        ]),
        el('ul', { class: 'shelf' }, skins.list(game.id).map((skin) => skinCard(game, skin))),
      ]);
    links.set(game.id, { link, count, shelf });
    counters.append(shelf);
  }

  /* ---------- Saringan ----------
     Kategori dan kepemilikan bisa digabung. Setelah membeli, kartunya tetap di tempat sampai saringannya ditekan lagi. */

  const filter = { kind: '', own: '' };
  const filterBar = document.getElementById('shop-filter');
  const nothing = el('div', { class: 'no-skin', role: 'status', hidden: true });
  counters.before(nothing);

  function chip(group, value, label, name) {
    const node = el('button', { class: 'shop-chip', type: 'button', ['data-' + group]: value, 'aria-pressed': String(filter[group] === value), html: (name ? icon(name) : '') + '<span>' + label + '</span>' });
    node.addEventListener('click', () => {
      filter[group] = group === 'own' && filter.own === value ? '' : value;
      sound.play('click');
      applyFilter();
    });
    return node;
  }

  function applyFilter() {
    for (const node of filterBar.querySelectorAll('.shop-chip')) {
      const group = node.dataset.own ? 'own' : 'kind';
      node.setAttribute('aria-pressed', String(filter[group] === node.dataset[group]));
    }
    const shown = new Set();
    for (const card of cards) {
      const mine = skins.owned(card.game.id, card.skin.id);
      const fits = (!filter.kind || card.game.category === filter.kind)
        && (!filter.own || (filter.own === 'bought' ? mine && card.skin.price > 0 : !mine && wallet.balance >= card.skin.price));
      card.node.hidden = !fits;
      if (fits) shown.add(card.game.id);
    }
    for (const [id, { link, shelf }] of links) shelf.hidden = link.parentElement.hidden = !shown.has(id);
    nothing.hidden = shown.size > 0;
    if (!shown.size) {
      nothing.replaceChildren(el('p', {}, filter.own === 'bought' ? 'Belum ada skin yang kamu beli di sini.' : 'Gold-mu belum cukup untuk skin di sini. Main dulu, yuk.'), button('Lihat semua skin', '', () => {
        filter.kind = filter.own = '';
        applyFilter();
      }));
    }
    mark();
  }

  filterBar.append(
    chip('kind', '', 'Semua'),
    ...(Supis.categories || []).filter((kind) => stocked.some((game) => game.category === kind.id)).map((kind) => chip('kind', kind.id, kind.label)),
    el('span', { class: 'shop-gap', 'aria-hidden': 'true' }),
    chip('own', 'bought', 'Sudah punya', 'check'),
    chip('own', 'ready', 'Bisa dibeli', 'gold')
  );

  // Tandai etalase yang sedang dilihat, dan geser daftarnya di HP supaya penandanya tetap terlihat.
  function mark() {
    const line = window.innerHeight * 0.4;
    const open = stocked.filter(({ id }) => !links.get(id).shelf.hidden);
    let here = open.length ? open[0].id : '';
    for (const { id } of open) if (document.getElementById(id).getBoundingClientRect().top <= line) here = id;
    for (const [id, { link }] of links) {
      const on = id === here;
      if (on === link.hasAttribute('aria-current')) continue;
      if (!on) {
        link.removeAttribute('aria-current');
        continue;
      }
      link.setAttribute('aria-current', 'true');
      const item = link.parentElement;
      if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft = item.offsetLeft - (rail.clientWidth - item.offsetWidth) / 2;
    }
  }

  let marking = false;
  window.addEventListener('scroll', () => {
    if (marking) return;
    marking = true;
    requestAnimationFrame(() => {
      marking = false;
      mark();
    });
  }, { passive: true });

  /* ---------- Cara dapat gold, dihitung dari js/config.js ---------- */

  document.getElementById('gold-rules').append(
    ...games.map((game) => el('div', { 'data-game': game.id }, [el('dt', {}, [ui.gameIcon(game.id), el('a', { href: 'games/' + game.id + '.html' }, game.title)]), el('dd', {}, ui.goldRule(game))]))
  );

  /* ---------- Pembelian yang dibatalkan server ---------- */

  const refundBox = document.getElementById('refund');
  refundBox.append(el('p', {}), button('Oke', '', () => {
    wallet.clearRefund();
    updateAll();
  }));

  function showRefund() {
    const { refund } = wallet;
    refundBox.hidden = !refund;
    if (refund) refundBox.firstChild.textContent = 'Pembelian ' + refund.name + ' dibatalkan karena gold di akunmu ternyata tidak cukup, mungkin sudah dipakai di perangkat lain. ' + gold(refund.price) + ' sudah dikembalikan.';
  }

  /* ---------- Tampilkan ---------- */

  function updateAll() {
    for (const node of document.querySelectorAll('[data-balance]')) node.textContent = ui.number(wallet.balance);
    for (const [id, { count }] of links) {
      const list = skins.list(id);
      count.textContent = list.filter((skin) => skins.owned(id, skin.id)).length + '/' + list.length;
      count.setAttribute('aria-label', 'punya ' + count.textContent.replace('/', ' dari ') + ' skin');
    }
    cards.forEach(update);
    update(stage);
    showRefund();
  }

  slot.append(stage.node);
  spot = Math.max(0, picks.findIndex(({ game, skin }) => !skins.owned(game.id, skin.id)));
  showStage(picks[spot].game, picks[spot].skin);
  watcher.observe(stage.item.canvas);
  updateAll();
  mark();
  for (const type of ['supis:wallet', 'supis:skin', 'supis:account']) document.addEventListener(type, updateAll);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) updateAll();
  });

  // Etalasenya baru dibuat di sini, jadi tautan seperti toko.html#snake digulir sendiri.
  const wanted = location.hash && document.getElementById(location.hash.slice(1));
  if (wanted) wanted.scrollIntoView({ behavior: 'instant' });
})();
