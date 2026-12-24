/* Toko skin: satu etalase per game dengan contoh skin yang bergerak, tombol beli dan pakai, dan cara mendapat gold.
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
     Hanya kanvas yang terlihat yang digambar. Bila banyak yang terlihat, tiap kanvas digambar selang satu frame. */

  const RATIO = 3 / 4;
  const MIN_WIDTH = 160; // ukuran terkecil yang dijanjikan ke js/skins/<game>.js, lihat docs/V4.md
  const BUSY = 6;
  const STILL = 1.2; // detik yang digambar saat gerakan dikurangi
  const visible = new Set();
  let frame = 0;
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
    frame += 1;
    let index = 0;
    for (const item of [...visible]) {
      index += 1;
      if (visible.size > BUSY && (index + frame) % 2) continue;
      paint(item, now / 1000);
    }
    requestAnimationFrame(tick); // berhenti sendiri di tab yang tersembunyi
  }

  const itemOf = new WeakMap();
  const watcher = new IntersectionObserver((changes) => {
    for (const { target, isIntersecting } of changes) {
      const item = itemOf.get(target);
      if (Supis.reducedMotion) {
        if (isIntersecting) paint(item, STILL);
      } else if (isIntersecting) visible.add(item);
      else visible.delete(item);
    }
    if (visible.size && !running) {
      running = true;
      requestAnimationFrame(tick);
    }
  }, { rootMargin: '80px' });

  if (Supis.reducedMotion) {
    window.addEventListener('resize', () => cards.forEach((card) => paint(card.item, STILL)));
  }

  /* ---------- Satu skin ---------- */

  const cards = [];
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
    const burst = el('div', { class: 'burst', 'aria-hidden': 'true' });
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2;
      const reach = 55 + (i % 3) * 28;
      const coin = el('i', { html: icon('gold') });
      coin.style.setProperty('--x', Math.round(Math.cos(angle) * reach * 1.3) + 'px');
      coin.style.setProperty('--y', Math.round(Math.sin(angle) * reach) + 'px');
      coin.style.animationDelay = (i % 4) * 30 + 'ms';
      burst.append(coin);
    }
    card.window.append(burst);
    setTimeout(() => burst.remove(), 1200);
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

  function skinCard(game, skin) {
    const canvas = el('canvas', { role: 'img', 'aria-label': 'Contoh ' + skin.name });
    const tag = el('p', { class: 'price-tag', html: icon('gold') + '<span class="visually-hidden">Harga </span><b>' + ui.number(skin.price) + '</b><span class="visually-hidden"> gold</span>' });
    const card = {
      game,
      skin,
      tag,
      step: '', // '', 'ask', 'busy', atau 'won'
      shown: '',
      title: el('h3', { tabindex: '-1' }, skin.name),
      window: el('div', { class: 'skin-window' }, [canvas, tag]),
      action: el('div', { class: 'skin-action' }),
      error: el('p', { class: 'skin-error', role: 'alert' }),
    };
    card.node = el('li', { class: 'skin' }, [
      card.window,
      card.title,
      el('p', { class: 'skin-effect' }, skin.effect ? skin.effect + '.' : 'Tampilan bawaan, gratis dari awal.'),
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

  /* ---------- Etalase dan daftar game ---------- */

  const stocked = games.filter((game) => skins.list(game.id).length);
  const links = new Map(); // id game -> { link, count }
  const rail = document.getElementById('shop-games');

  for (const game of stocked) {
    const count = el('span', { class: 'rail-count' });
    const link = el('a', { href: '#' + game.id }, [ui.gameIcon(game.id), el('span', { class: 'rail-name' }, game.title), count]);
    links.set(game.id, { link, count });
    rail.append(el('li', { 'data-game': game.id }, link));

    counters.append(
      el('section', { class: 'counter', id: game.id, 'data-game': game.id, 'aria-labelledby': game.id + '-title' }, [
        el('div', { class: 'counter-sign' }, [
          el('h2', { id: game.id + '-title' }, game.title),
          el('a', { class: 'btn', href: 'games/' + game.id + '.html', 'aria-label': 'Main ' + game.title }, 'Main'),
        ]),
        el('ul', { class: 'shelf' }, skins.list(game.id).map((skin) => skinCard(game, skin))),
      ])
    );
  }

  // Tandai etalase yang sedang dilihat, dan geser daftarnya di HP supaya penandanya tetap terlihat.
  function mark() {
    const line = window.innerHeight * 0.4;
    let here = stocked[0].id;
    for (const { id } of stocked) if (document.getElementById(id).getBoundingClientRect().top <= line) here = id;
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
    showRefund();
  }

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
