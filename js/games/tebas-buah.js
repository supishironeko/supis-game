/* Tebas Buah: tebas buah tropis Nusantara yang melambung, rangkai kombo, belah durian 3 tebasan,
   aktifkan Demam Panen Nusantara, dan jauhi bom mercon. Semua gambar dan suara dibuat dengan kode. */
(function () {
  'use strict';

  /* ---------- Pengaturan & Logika Murni (tanpa DOM/Canvas) ---------- */

  const ID = 'tebas-buah';
  const W = 480;
  const H = 680;
  const GRAVITY = 740;
  const MAX_LIVES = 3;
  const COMBO_WINDOW = 0.17;
  const COMBO_MAX_SPAN = 0.32;
  const FEVER_DURATION = 7.0;
  const FREEZE_DURATION = 4.0;
  const DOUBLE_DURATION = 6.0;
  const DURIAN_HP = 3;
  const DURIAN_HIT_CD = 0.11;

  const CATALOG = {
    manggis: {
      kind: 'manggis',
      category: 'fruit',
      label: 'Manggis',
      r: 27,
      hp: 1,
      points: 6,
      fever: 3.0,
      juice: '#c43c7a',
      rind: '#541440',
      flesh: '#fff7fb',
    },
    salak: {
      kind: 'salak',
      category: 'fruit',
      label: 'Salak',
      r: 25,
      hp: 1,
      points: 6,
      fever: 3.0,
      juice: '#e6c28b',
      rind: '#6e3a1a',
      flesh: '#faecd2',
    },
    pepaya: {
      kind: 'pepaya',
      category: 'fruit',
      label: 'Pepaya',
      r: 30,
      hp: 1,
      points: 8,
      fever: 3.3,
      juice: '#ff8524',
      rind: '#84a826',
      flesh: '#ff7d24',
    },
    semangka: {
      kind: 'semangka',
      category: 'fruit',
      label: 'Semangka',
      r: 34,
      hp: 1,
      points: 9,
      fever: 3.5,
      juice: '#ff3b52',
      rind: '#277233',
      flesh: '#f2364d',
    },
    belimbing: {
      kind: 'belimbing',
      category: 'fruit',
      label: 'Belimbing',
      r: 27,
      hp: 1,
      points: 8,
      fever: 3.3,
      juice: '#ffd436',
      rind: '#c79610',
      flesh: '#ffe866',
    },
    mangga: {
      kind: 'mangga',
      category: 'fruit',
      label: 'Mangga',
      r: 29,
      hp: 1,
      points: 7,
      fever: 3.1,
      juice: '#ffb020',
      rind: '#f07e1f',
      flesh: '#ffd44c',
    },
    durian: {
      kind: 'durian',
      category: 'durian',
      label: 'Durian',
      r: 39,
      hp: DURIAN_HP,
      hitPoints: 8,
      points: 34,
      fever: 15,
      juice: '#ffe066',
      rind: '#84a82c',
      flesh: '#fff2aa',
    },
    beku: {
      kind: 'beku',
      category: 'special',
      label: 'Kelapa Es',
      r: 29,
      hp: 1,
      points: 11,
      fever: 8,
      juice: '#63e3ff',
      rind: '#239cc4',
      flesh: '#e8fbff',
    },
    ganda: {
      kind: 'ganda',
      category: 'special',
      label: 'Nanas Emas',
      r: 30,
      hp: 1,
      points: 12,
      fever: 9,
      juice: '#ffd24c',
      rind: '#d98a12',
      flesh: '#fff3ad',
    },
    pelangi: {
      kind: 'pelangi',
      category: 'special',
      label: 'Naga Pelangi',
      r: 31,
      hp: 1,
      points: 16,
      fever: 28,
      juice: '#ff66c4',
      rind: '#e62e8a',
      flesh: '#fff2fa',
    },
    bom: {
      kind: 'bom',
      category: 'bomb',
      label: 'Bom',
      r: 28,
      hp: 1,
      points: 0,
      fever: 0,
      juice: '#ff4838',
      rind: '#262b36',
      flesh: '#ff5c38',
    },
  };

  const NORMAL_FRUITS = ['manggis', 'salak', 'pepaya', 'semangka', 'belimbing', 'mangga'];
  const SPECIAL_FRUITS = ['beku', 'ganda', 'pelangi'];

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /** Jarak kuadrat titik (cx, cy) ke segmen (x1, y1)-(x2, y2). Mendukung segmen panjang nol (ketuk). */
  function segmentCircleHit(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 1e-6) {
      t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const px = x1 + t * dx;
    const py = y1 + t * dy;
    const distSq = (cx - px) * (cx - px) + (cy - py) * (cy - py);
    return distSq <= r * r;
  }

  function createEngine(onEvent) {
    const emit = typeof onEvent === 'function' ? onEvent : function () {};
    let nextId = 1;

    const state = {
      score: 0,
      lives: MAX_LIVES,
      combo: 0,
      bestCombo: 0,
      cleanStreak: 0,
      slicedCount: 0,
      duriansCleared: 0,
      feversTriggered: 0,
      feverCharge: 0,
      feverTimer: 0,
      feverGrace: 0,
      freezeTimer: 0,
      doubleTimer: 0,
      clock: 0,
      waveTimer: 0.45,
      waveCount: 0,
      over: false,
      items: [],
      comboBuf: { count: 0, timer: 0, span: 0, x: 0, y: 0 },
    };

    function reset() {
      nextId = 1;
      state.score = 0;
      state.lives = MAX_LIVES;
      state.combo = 0;
      state.bestCombo = 0;
      state.cleanStreak = 0;
      state.slicedCount = 0;
      state.duriansCleared = 0;
      state.feversTriggered = 0;
      state.feverCharge = 0;
      state.feverTimer = 0;
      state.feverGrace = 0;
      state.freezeTimer = 0;
      state.doubleTimer = 0;
      state.clock = 0;
      state.waveTimer = 0.4;
      state.waveCount = 0;
      state.over = false;
      state.items.length = 0;
      state.comboBuf.count = 0;
      state.comboBuf.timer = 0;
      state.comboBuf.span = 0;
      state.comboBuf.x = W / 2;
      state.comboBuf.y = H / 2;
    }

    function scoreMult() {
      let m = 1;
      if (state.doubleTimer > 0) m *= 2;
      if (state.feverTimer > 0) m *= 2;
      return m;
    }

    function pickNormalFruit() {
      const idx = Math.floor(Math.random() * NORMAL_FRUITS.length);
      return NORMAL_FRUITS[idx];
    }

    function pickSpecialFruit() {
      const idx = Math.floor(Math.random() * SPECIAL_FRUITS.length);
      return SPECIAL_FRUITS[idx];
    }

    /** Luncurkan satu buah/bom. Semua acak memakai Math.random() agar identik saat battle. */
    function spawnItem(kind, opts) {
      const spec = CATALOG[kind] || CATALOG.semangka;
      const o = opts || {};
      const x = typeof o.x === 'number' ? o.x : 64 + Math.random() * (W - 128);
      const y = typeof o.y === 'number' ? o.y : H + spec.r + 6;
      const apexY = typeof o.apexY === 'number' ? o.apexY : 132 + Math.random() * 175;
      const rise = Math.max(260, y - apexY);
      const vy = typeof o.vy === 'number' ? o.vy : -Math.sqrt(2 * GRAVITY * rise);
      const flightHalf = -vy / GRAVITY;
      let vx;
      if (typeof o.vx === 'number') {
        vx = o.vx;
      } else {
        const targetX = 88 + Math.random() * (W - 176);
        vx = clamp((targetX - x) / Math.max(0.55, flightHalf), -220, 220);
      }

      const item = {
        id: nextId++,
        kind: spec.kind,
        category: spec.category,
        r: spec.r,
        hp: spec.hp,
        maxHp: spec.hp,
        hitCooldown: 0,
        x,
        y,
        vx,
        vy,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 3.8,
        bonus: Boolean(o.bonus),
        age: 0,
      };
      state.items.push(item);
      return item;
    }

    function spawnBonusVolley(cx) {
      const base = clamp(cx || W / 2, 110, W - 110);
      for (let i = 0; i < 3; i++) {
        const offset = (i - 1) * 86;
        const x = clamp(base + offset, 58, W - 58);
        spawnItem(pickNormalFruit(), {
          x,
          y: H + 34 + i * 18,
          vx: (W / 2 - x) * 0.35 + (Math.random() - 0.5) * 40,
          apexY: 150 + (i % 2) * 52,
          bonus: true,
        });
      }
    }

    function spawnWave() {
      state.waveCount++;
      const t = state.clock;

      // Mode Demam Panen: hujan buah Nusantara tanpa bom!
      if (state.feverTimer > 0) {
        const count = 3 + (Math.random() < 0.5 ? 1 : 0);
        const fromSides = state.waveCount % 2 === 0;
        for (let i = 0; i < count; i++) {
          const kind = pickNormalFruit();
          if (fromSides) {
            const left = i % 2 === 0;
            spawnItem(kind, {
              x: left ? 36 + Math.random() * 42 : W - 36 - Math.random() * 42,
              y: H - 60 - Math.random() * 90,
              vx: (left ? 1 : -1) * (135 + Math.random() * 85),
              vy: -(540 + Math.random() * 140),
              bonus: true,
            });
          } else {
            const x = 68 + ((W - 136) * i) / Math.max(1, count - 1) + (Math.random() - 0.5) * 26;
            spawnItem(kind, {
              x: clamp(x, 54, W - 54),
              y: H + 32 + i * 18,
              vx: (W / 2 - x) * 0.24,
              apexY: 135 + Math.random() * 120,
              bonus: true,
            });
          }
        }
        state.waveTimer = 1.05;
        return;
      }

      // 10 detik awal: ramah dan mudah dipahami
      if (t < 10) {
        const count = t < 3.5 ? 1 : t < 7 ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const x = count === 1 ? 150 + Math.random() * (W - 300) : 92 + ((W - 184) * i) / (count - 1);
          spawnItem(pickNormalFruit(), {
            x: clamp(x + (Math.random() - 0.5) * 32, 68, W - 68),
            y: H + 32 + i * 22,
            apexY: 165 + Math.random() * 90,
          });
        }
        if (t >= 7 && Math.random() < 0.35) {
          spawnItem('bom', {
            x: Math.random() < 0.5 ? 72 : W - 72,
            y: H + 42,
            apexY: 205 + Math.random() * 70,
          });
        }
        state.waveTimer = Math.max(1.45, 1.85 - t * 0.03);
        return;
      }

      // Gelombang berkembang dengan pola bervariasi
      const difficulty = clamp((t - 10) / 130, 0, 1);
      const roll = Math.random();
      const fruitXs = [];

      if (roll < 0.28) {
        // Pola kipas: 3-5 buah sejajar lengkung, mantap untuk kombo satu tebasan
        const count = 3 + (difficulty > 0.35 && Math.random() < 0.65 ? 1 : 0) + (difficulty > 0.75 && Math.random() < 0.45 ? 1 : 0);
        const startX = 68 + Math.random() * 44;
        const endX = W - 68 - Math.random() * 44;
        const sharedApex = 155 + Math.random() * 100;
        for (let i = 0; i < count; i++) {
          const frac = count === 1 ? 0.5 : i / (count - 1);
          const x = startX + (endX - startX) * frac;
          fruitXs.push(x);
          spawnItem(pickNormalFruit(), {
            x,
            y: H + 32 + Math.abs(frac - 0.5) * 34,
            vx: (frac - 0.5) * 80,
            apexY: sharedApex + Math.abs(frac - 0.5) * 28,
          });
        }
      } else if (roll < 0.54) {
        // Pola silang kiri-kanan
        const pairs = 2 + (difficulty > 0.5 && Math.random() < 0.5 ? 1 : 0);
        for (let i = 0; i < pairs; i++) {
          const leftX = 62 + Math.random() * 58;
          const rightX = W - 62 - Math.random() * 58;
          fruitXs.push(leftX, rightX);
          spawnItem(pickNormalFruit(), {
            x: leftX,
            y: H + 32 + i * 28,
            vx: 105 + Math.random() * 75,
            apexY: 148 + Math.random() * 115,
          });
          if (i < pairs - 1 || Math.random() < 0.75) {
            spawnItem(pickNormalFruit(), {
              x: rightX,
              y: H + 32 + i * 28,
              vx: -(105 + Math.random() * 75),
              apexY: 148 + Math.random() * 115,
            });
          }
        }
      } else if (roll < 0.76) {
        // Pola air mancur tengah
        const count = 3 + (Math.random() < 0.5 + difficulty * 0.35 ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const x = W / 2 + (Math.random() - 0.5) * 86;
          fruitXs.push(x);
          spawnItem(pickNormalFruit(), {
            x,
            y: H + 34 + i * 32,
            vx: (i - (count - 1) / 2) * 72 + (Math.random() - 0.5) * 30,
            apexY: 135 + Math.random() * 105,
          });
        }
      } else {
        // Pola Durian pengawal (1 Durian + 2 buah samping)
        const dx = 140 + Math.random() * (W - 280);
        fruitXs.push(dx);
        spawnItem('durian', {
          x: dx,
          y: H + 44,
          vx: (W / 2 - dx) * 0.25,
          apexY: 165 + Math.random() * 65,
        });
        for (let s = -1; s <= 1; s += 2) {
          const sx = clamp(dx + s * 115, 62, W - 62);
          fruitXs.push(sx);
          spawnItem(pickNormalFruit(), {
            x: sx,
            y: H + 48,
            vx: -s * (35 + Math.random() * 45),
            apexY: 195 + Math.random() * 80,
          });
        }
      }

      // Peluang buah spesial (beku, ganda 2x, atau naga pelangi)
      if (Math.random() < 0.16) {
        spawnItem(pickSpecialFruit(), {
          x: 84 + Math.random() * (W - 168),
          y: H + 40,
          apexY: 150 + Math.random() * 110,
        });
      }

      // Peluang bom mercon (terpisah cukup aman dari buah agar adil)
      const canBomb = state.feverGrace <= 0 && t >= 7;
      const bombChance = 0.28 + difficulty * 0.28;
      if (canBomb && Math.random() < bombChance) {
        const bombCount = difficulty > 0.65 && Math.random() < 0.3 ? 2 : 1;
        for (let b = 0; b < bombCount; b++) {
          let bx = 74 + Math.random() * (W - 148);
          for (let tries = 0; tries < 5; tries++) {
            const tooClose = fruitXs.some((fx) => Math.abs(fx - bx) < 62);
            if (!tooClose) break;
            bx = 74 + Math.random() * (W - 148);
          }
          fruitXs.push(bx);
          spawnItem('bom', {
            x: bx,
            y: H + 46 + b * 24,
            apexY: 185 + Math.random() * 115,
          });
        }
      }

      const baseDelay = 1.72 - difficulty * 0.56;
      state.waveTimer = clamp(baseDelay + (Math.random() - 0.5) * 0.24, 1.02, 1.9);
    }

    function addFeverCharge(amount) {
      if (state.feverTimer > 0) return;
      state.feverCharge = Math.min(100, state.feverCharge + amount);
      if (state.feverCharge >= 100) {
        triggerFever();
      }
    }

    function triggerFever() {
      state.feverTimer = FEVER_DURATION;
      state.feverCharge = 100;
      state.feversTriggered++;
      // Tepis semua bom yang masih ada di layar menjadi percikan emas aman!
      for (let i = state.items.length - 1; i >= 0; i--) {
        const it = state.items[i];
        if (it.category === 'bomb') {
          state.items.splice(i, 1);
          emit('bombDeflect', { x: it.x, y: it.y });
        }
      }
      state.waveTimer = 0.12;
      emit('feverStart', { duration: FEVER_DURATION });
    }

    function flushCombo() {
      const buf = state.comboBuf;
      if (buf.count >= 3) {
        const mult = scoreMult();
        const capped = Math.min(buf.count, 8);
        const bonus = capped * 5 * mult;
        state.score += bonus;
        state.combo = buf.count;
        if (buf.count > state.bestCombo) state.bestCombo = buf.count;
        addFeverCharge(Math.min(16, 6 + capped * 1.5));
        emit('combo', { count: buf.count, bonus, x: buf.x, y: buf.y, mult });
      } else if (buf.count > 0) {
        state.combo = buf.count;
        if (buf.count > state.bestCombo) state.bestCombo = buf.count;
      }
      buf.count = 0;
      buf.timer = 0;
      buf.span = 0;
    }

    function recordComboHit(x, y) {
      const buf = state.comboBuf;
      if (buf.count === 0) buf.span = COMBO_MAX_SPAN;
      buf.count++;
      buf.timer = COMBO_WINDOW;
      buf.x = clamp(x, 76, W - 76);
      buf.y = clamp(y, 110, H - 120);
      if (buf.count > state.bestCombo) state.bestCombo = buf.count;
      state.combo = buf.count;
    }

    /** Proses satu segmen tebasan (x1, y1) -> (x2, y2). Mengembalikan jumlah target terkena. */
    function slashSegment(x1, y1, x2, y2) {
      if (state.over) return 0;
      const angle = Math.atan2(y2 - y1, x2 - x1);
      let hits = 0;
      const snapshot = state.items.slice();

      for (let sIdx = snapshot.length - 1; sIdx >= 0; sIdx--) {
        const item = snapshot[sIdx];
        const idx = state.items.indexOf(item);
        if (idx === -1) continue;

        const pad = item.category === 'bomb' ? -3 : 6;
        if (!segmentCircleHit(x1, y1, x2, y2, item.x, item.y, Math.max(8, item.r + pad))) continue;

        if (item.category === 'bomb') {
          state.items.splice(idx, 1);
          hits++;
          if (state.feverTimer > 0) {
            const pts = 10 * scoreMult();
            state.score += pts;
            emit('bombDeflect', { x: item.x, y: item.y, points: pts });
            continue;
          }
          // Ledakan bom: -1 nyawa, putus kombo, bersihkan bom lain di layar agar adil
          state.lives = Math.max(0, state.lives - 1);
          state.combo = 0;
          state.cleanStreak = 0;
          state.comboBuf.count = 0;
          state.comboBuf.timer = 0;
          state.comboBuf.span = 0;
          state.feverCharge = Math.max(0, state.feverCharge - 20);
          for (let j = state.items.length - 1; j >= 0; j--) {
            if (state.items[j].category === 'bomb') state.items.splice(j, 1);
          }
          emit('bomb', { x: item.x, y: item.y, lives: state.lives });
          if (state.lives <= 0) {
            state.over = true;
            emit('over', { reason: 'bomb' });
            return hits;
          }
          return hits;
        }

        // Durian: butuh 3 tebasan dengan mantul naik tiap tebasan
        if (item.category === 'durian') {
          if (item.hitCooldown > 0) continue;
          item.hp--;
          item.hitCooldown = DURIAN_HIT_CD;
          hits++;
          const spec = CATALOG.durian;
          const mult = scoreMult();

          if (item.hp > 0) {
            const pts = spec.hitPoints * mult;
            state.score += pts;
            item.vy = item.y < 140 ? -150 : Math.min(item.vy - 170, -350);
            item.vx = clamp(item.vx * 0.65 + (W / 2 - item.x) * 0.45, -160, 160);
            item.spin = (item.vx >= 0 ? 1 : -1) * 4.5;
            emit('durianHit', {
              x: item.x,
              y: item.y,
              angle,
              hp: item.hp,
              maxHp: item.maxHp,
              points: pts,
            });
            continue;
          }

          // Tebasan ke-3: belah durian besar!
          state.items.splice(idx, 1);
          const pts = spec.points * mult;
          state.score += pts;
          state.slicedCount++;
          state.duriansCleared++;
          state.cleanStreak++;
          recordComboHit(item.x, item.y);
          addFeverCharge(spec.fever);
          emit('slice', {
            kind: item.kind,
            category: item.category,
            x: item.x,
            y: item.y,
            vx: item.vx,
            vy: item.vy,
            r: item.r,
            rot: item.rot,
            angle,
            points: pts,
            mult,
            durianFinisher: true,
          });
          continue;
        }

        // Buah biasa & buah spesial
        state.items.splice(idx, 1);
        hits++;
        const spec = CATALOG[item.kind];
        const mult = scoreMult();
        const pts = spec.points * mult;
        state.score += pts;
        state.slicedCount++;
        state.cleanStreak++;
        recordComboHit(item.x, item.y);

        if (item.kind === 'beku') {
          state.freezeTimer = FREEZE_DURATION;
          addFeverCharge(spec.fever);
          emit('special', { kind: 'beku', x: item.x, y: item.y, duration: FREEZE_DURATION });
        } else if (item.kind === 'ganda') {
          state.doubleTimer = DOUBLE_DURATION;
          addFeverCharge(spec.fever);
          emit('special', { kind: 'ganda', x: item.x, y: item.y, duration: DOUBLE_DURATION });
        } else if (item.kind === 'pelangi') {
          spawnBonusVolley(item.x);
          addFeverCharge(spec.fever);
          emit('special', { kind: 'pelangi', x: item.x, y: item.y });
        } else {
          const streakBonus = Math.min(1.0, state.cleanStreak * 0.08);
          addFeverCharge(spec.fever + streakBonus);
        }

        emit('slice', {
          kind: item.kind,
          category: item.category,
          x: item.x,
          y: item.y,
          vx: item.vx,
          vy: item.vy,
          r: item.r,
          rot: item.rot,
          angle,
          points: pts,
          mult,
          durianFinisher: false,
        });
      }

      return hits;
    }

    function step(dt) {
      if (state.over) return;
      state.clock += dt;

      if (state.freezeTimer > 0) state.freezeTimer = Math.max(0, state.freezeTimer - dt);
      if (state.doubleTimer > 0) state.doubleTimer = Math.max(0, state.doubleTimer - dt);
      if (state.feverGrace > 0) state.feverGrace = Math.max(0, state.feverGrace - dt);

      if (state.feverTimer > 0) {
        state.feverTimer = Math.max(0, state.feverTimer - dt);
        state.feverCharge = (state.feverTimer / FEVER_DURATION) * 100;
        if (state.feverTimer <= 0) {
          state.feverCharge = 0;
          state.feverGrace = 1.25;
          emit('feverEnd', {});
        }
      }

      if (state.comboBuf.count > 0) {
        state.comboBuf.timer -= dt;
        state.comboBuf.span -= dt;
        if (state.comboBuf.timer <= 0 || state.comboBuf.span <= 0) flushCombo();
      }

      const timeScale = state.freezeTimer > 0 ? 0.48 : 1;
      const simDt = dt * timeScale;

      // Gerakkan semua benda di udara
      for (let i = state.items.length - 1; i >= 0; i--) {
        const it = state.items[i];
        it.age += dt;
        if (it.hitCooldown > 0) it.hitCooldown = Math.max(0, it.hitCooldown - dt);

        // Di puncak lengkungan saat Demam Panen, buah melambat lembut agar mudah dikombo
        const apexHang = state.feverTimer > 0 && Math.abs(it.vy) < 155 ? 0.46 : 1;
        it.vy += GRAVITY * apexHang * simDt;
        it.x += it.vx * simDt;
        it.y += it.vy * simDt;
        it.rot += it.spin * simDt;

        // Pantulan lembut di dinding samping agar buah tidak hilang menyamping
        const margin = it.r + 6;
        if (it.x < margin && it.vx < 0) {
          it.x = margin;
          it.vx = -it.vx * 0.72;
        } else if (it.x > W - margin && it.vx > 0) {
          it.x = W - margin;
          it.vx = -it.vx * 0.72;
        }

        // Jatuh ke bawah layar
        if (it.vy > 0 && it.y > H + it.r + 16) {
          state.items.splice(i, 1);
          const penalize = (it.category === 'fruit' || it.category === 'durian') && state.feverTimer <= 0 && !it.bonus;
          if (penalize) {
            state.lives = Math.max(0, state.lives - 1);
            state.cleanStreak = 0;
            state.combo = 0;
            emit('miss', { x: clamp(it.x, 36, W - 36), lives: state.lives, kind: it.kind });
            if (state.lives <= 0) {
              flushCombo();
              state.over = true;
              emit('over', { reason: 'miss' });
              return;
            }
          }
        }
      }

      state.waveTimer -= simDt;
      if (state.waveTimer <= 0) {
        spawnWave();
      }
    }

    reset();

    return {
      state,
      reset,
      step,
      slashSegment,
      spawnItem,
      spawnWave,
      triggerFever,
      flushCombo,
      scoreMult,
    };
  }

  /* ---------- Antarmuka ---------- */

  const Supis = window.Supis;
  const { sound, reducedMotion } = Supis;
  const TAU = Math.PI * 2;
  const DISPLAY = '"Bungee", "Arial Black", sans-serif';
  const BODY = '"Lexend", system-ui, sans-serif';
  const MIN_TEXT = 12;

  /* PRNG khusus efek visual agar acak hiasan tidak menyentuh Math.random() milik gameplay. */
  let fxSeed = 0x2c91b74d;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  sound.define({
    'tebas:whoosh': [['noise', 3200, 900, 0.08, 0.22, 0], ['triangle', 480, 210, 0.07, 0.14, 0]],
    'tebas:slice': [['noise', 4600, 1600, 0.07, 0.28, 0], ['triangle', 680, 1120, 0.09, 0.24, 0]],
    'tebas:combo': [['triangle', 659, 659, 0.09, 0.24, 0], ['triangle', 880, 880, 0.1, 0.24, 0.06], ['sine', 1319, 1319, 0.18, 0.22, 0.12]],
    'tebas:durianHit': [['noise', 1500, 420, 0.11, 0.42, 0], ['sawtooth', 260, 140, 0.1, 0.24, 0], ['triangle', 520, 320, 0.09, 0.26, 0.02]],
    'tebas:durianBreak': [['noise', 2200, 340, 0.18, 0.48, 0], ['triangle', 523, 784, 0.14, 0.28, 0], ['sine', 1047, 1568, 0.24, 0.24, 0.08]],
    'tebas:freeze': [['sine', 1320, 1980, 0.16, 0.2, 0], ['triangle', 1760, 880, 0.26, 0.18, 0.07]],
    'tebas:double': [['square', 587, 587, 0.08, 0.12, 0], ['square', 880, 880, 0.08, 0.12, 0.07], ['triangle', 1175, 1760, 0.22, 0.22, 0.14]],
    'tebas:rainbow': [['sine', 523, 659, 0.08, 0.2, 0], ['sine', 784, 1047, 0.1, 0.2, 0.07], ['sine', 1319, 1760, 0.22, 0.2, 0.14]],
    'tebas:fever': [['triangle', 392, 523, 0.12, 0.3, 0], ['square', 659, 784, 0.12, 0.14, 0.08], ['triangle', 1047, 1319, 0.28, 0.28, 0.16], ['sine', 1568, 1568, 0.34, 0.2, 0.22]],
    'tebas:boom': [['noise', 1900, 80, 0.45, 0.65, 0], ['sawtooth', 170, 42, 0.42, 0.34, 0]],
    'tebas:miss': [['triangle', 330, 180, 0.22, 0.3, 0]],
    'tebas:deflect': [['sine', 1047, 1568, 0.14, 0.2, 0]],
  });

  const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19];

  /* ---------- Pool Efek Visual ---------- */

  const MAX_STAINS = 22;
  const MAX_HALVES = 28;
  const MAX_PARTICLES = 90;
  const MAX_POPUPS = 12;
  const MAX_MISS = 4;

  const trail = [];
  const stains = [];
  const halves = [];
  const juiceParticles = [];
  const fxParticles = [];
  const popups = [];
  const missMarks = [];

  let skin = Supis.skins.data(ID);
  let shake = 0;
  let flash = 0;
  let flashColor = '#ffffff';
  let whooshCd = 0;
  let hasSlicedOnce = false;
  let endDelay = 0;
  let endReason = '';
  let finishSent = false;

  // Kursor keyboard
  const kbCursor = {
    x: W / 2,
    y: H * 0.52,
    visible: false,
    slashCd: 0,
    lastDirX: 1,
    lastDirY: -0.5,
  };

  // Pointer drag state
  const pointer = {
    down: false,
    id: null,
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    moved: 0,
  };

  const keyboardFine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');

  function addStain(x, y, color, radius) {
    if (stains.length >= MAX_STAINS) stains.shift();
    const blobs = [];
    const blobCount = reducedMotion ? 2 : 5;
    for (let i = 0; i < blobCount; i++) {
      const a = fxRand() * TAU;
      const d = radius * (0.25 + fxRand() * 0.85);
      blobs.push({
        ox: Math.cos(a) * d,
        oy: Math.sin(a) * d,
        r: radius * (0.22 + fxRand() * 0.34),
      });
    }
    stains.push({ x, y, r: radius * 0.65, color, age: 0, maxAge: 5.8, blobs });
  }

  function addHalves(ev) {
    const nx = -Math.sin(ev.angle);
    const ny = Math.cos(ev.angle);
    for (let side = -1; side <= 1; side += 2) {
      if (halves.length >= MAX_HALVES) halves.shift();
      const push = 95 + fxRand() * 65;
      halves.push({
        kind: ev.kind,
        side,
        x: ev.x + nx * side * 5,
        y: ev.y + ny * side * 5,
        vx: ev.vx * 0.55 + nx * side * push + Math.cos(ev.angle) * 28,
        vy: Math.min(ev.vy * 0.5, -55) + ny * side * push - 50,
        r: ev.r,
        rot: ev.angle,
        spin: side * (2.6 + fxRand() * 2.8),
        age: 0,
        maxAge: 2.2,
      });
    }
  }

  function addJuice(x, y, color, count, speedScale) {
    const n = reducedMotion ? Math.max(2, Math.floor(count * 0.35)) : count;
    for (let i = 0; i < n; i++) {
      if (juiceParticles.length >= MAX_PARTICLES) juiceParticles.shift();
      const a = fxRand() * TAU;
      const spd = (65 + fxRand() * 210) * (speedScale || 1);
      juiceParticles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        r: 2.5 + fxRand() * 4.5,
        color,
        age: 0,
        maxAge: 0.42 + fxRand() * 0.34,
      });
    }
  }

  function addPopup(text, sub, x, y, color, big) {
    if (popups.length >= MAX_POPUPS) popups.shift();
    popups.push({
      text,
      sub: sub || '',
      x: clamp(x, 74, W - 74),
      y: clamp(y, 108, H - 90),
      color: color || '#ffffff',
      big: Boolean(big),
      age: 0,
      maxAge: big ? 1.15 : 0.78,
    });
  }

  function addMissMark(x) {
    if (missMarks.length >= MAX_MISS) missMarks.shift();
    missMarks.push({ x, age: 0, maxAge: 1.05 });
  }

  function handleEngineEvent(type, ev) {
    if (type === 'slice') {
      hasSlicedOnce = true;
      const spec = CATALOG[ev.kind];
      addStain(ev.x, ev.y, spec.juice, ev.r * (ev.durianFinisher ? 1.35 : 0.95));
      addHalves(ev);
      addJuice(ev.x, ev.y, spec.juice, ev.durianFinisher ? 18 : 11, ev.durianFinisher ? 1.3 : 1);
      if (skin && skin.spawnSliceFx) {
        skin.spawnSliceFx(fxParticles, MAX_PARTICLES, ev.x, ev.y, ev.angle, reducedMotion);
      }

      if (ev.durianFinisher) {
        addPopup('DURIAN BELAH!', '+' + ev.points, ev.x, ev.y - 16, '#ffe159', true);
        if (!reducedMotion) shake = Math.max(shake, 10);
        sound.play('tebas:durianBreak');
        sound.buzz(35);
      } else {
        const pitch = 2 ** (LADDER[Math.min(engine.state.combo, LADDER.length - 1)] / 12);
        sound.play('tebas:slice', pitch);
        addPopup('+' + ev.points, ev.mult > 1 ? ev.mult + 'x' : '', ev.x, ev.y - 10, ev.mult > 1 ? '#ffe159' : '#ffffff', false);
        sound.buzz(12);
      }
      updateHud();
    } else if (type === 'durianHit') {
      hasSlicedOnce = true;
      const done = ev.maxHp - ev.hp;
      addJuice(ev.x, ev.y, '#ffe169', 9, 1.15);
      if (skin && skin.spawnSliceFx) {
        skin.spawnSliceFx(fxParticles, MAX_PARTICLES, ev.x, ev.y, ev.angle, reducedMotion);
      }
      if (!reducedMotion) shake = Math.max(shake, 5.5);
      addPopup('Retak ' + done + '/' + ev.maxHp + '!', '+' + ev.points, ev.x, ev.y - 26, '#ffe57a', false);
      sound.play('tebas:durianHit', 1 + done * 0.12);
      sound.buzz(22);
      updateHud();
    } else if (type === 'combo') {
      addPopup('KOMBO x' + ev.count + '!', '+' + ev.bonus, ev.x, ev.y - 24, '#ffd24c', true);
      sound.play('tebas:combo', 1 + Math.min(0.4, (ev.count - 3) * 0.08));
      updateHud();
    } else if (type === 'special') {
      if (ev.kind === 'beku') {
        addPopup('BEKU 4s!', 'Waktu melambat', ev.x, ev.y - 18, '#7ceeff', true);
        if (!reducedMotion) {
          flash = 0.28;
          flashColor = '#7ceeff';
        }
        sound.play('tebas:freeze');
      } else if (ev.kind === 'ganda') {
        addPopup('SKOR 2x!', '6 detik emas', ev.x, ev.y - 18, '#ffd94a', true);
        if (!reducedMotion) {
          flash = 0.25;
          flashColor = '#ffd94a';
        }
        sound.play('tebas:double');
      } else if (ev.kind === 'pelangi') {
        addPopup('PANEN PELANGI!', '+28% Demam', ev.x, ev.y - 18, '#ff94de', true);
        addJuice(ev.x, ev.y, '#ff66c4', 8, 1.2);
        addJuice(ev.x, ev.y, '#5ce1ff', 8, 1.2);
        addJuice(ev.x, ev.y, '#ffd44c', 8, 1.2);
        sound.play('tebas:rainbow');
      }
    } else if (type === 'feverStart') {
      addPopup('DEMAM PANEN!', 'Skor 2x, tanpa bom', W / 2, H * 0.34, '#ffe159', true);
      if (!reducedMotion) {
        flash = 0.34;
        flashColor = '#ffd94a';
        shake = Math.max(shake, 8);
      }
      sound.play('tebas:fever');
      sound.buzz(40);
    } else if (type === 'bombDeflect') {
      addJuice(ev.x, ev.y, '#ffe066', 12, 1.15);
      addPopup('BOM DITEPIS!', ev.points ? '+' + ev.points : '', ev.x, ev.y - 14, '#ffe159', false);
      sound.play('tebas:deflect');
      updateHud();
    } else if (type === 'bomb') {
      addJuice(ev.x, ev.y, '#ff5938', 22, 1.45);
      addJuice(ev.x, ev.y, '#ffd24c', 12, 1.2);
      addPopup('BOM!', '-1 Nyawa', ev.x, ev.y - 16, '#ff6a52', true);
      if (!reducedMotion) {
        shake = 16;
        flash = 0.52;
        flashColor = '#ff4b36';
      }
      sound.play('tebas:boom');
      sound.buzz(110);
      updateHud();
    } else if (type === 'miss') {
      addMissMark(ev.x);
      sound.play('tebas:miss');
      updateHud();
    } else if (type === 'over') {
      endReason = ev.reason || 'miss';
      endDelay = 0.65;
      updateHud();
    }
  }

  const engine = createEngine(handleEngineEvent);

  /* ---------- Shell & Canvas ---------- */

  const shell = Supis.mount({
    id: ID,
    hud: [
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'best', label: 'Rekor', value: Supis.scores.text(ID) },
      { id: 'lives', label: 'Nyawa', value: MAX_LIVES },
    ],
    pausable: true,
    onStart: resetAll,
    onReady: resetAll,
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Tebas Buah Nusantara');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  function wearSkin() {
    skin = Supis.skins.data(ID);
  }
  document.addEventListener('supis:skin', wearSkin);

  function updateHud() {
    shell.setHud('score', engine.state.score);
    shell.setHud('lives', engine.state.lives);
  }

  function resetAll() {
    wearSkin();
    engine.reset();
    trail.length = 0;
    stains.length = 0;
    halves.length = 0;
    juiceParticles.length = 0;
    fxParticles.length = 0;
    popups.length = 0;
    missMarks.length = 0;
    shake = 0;
    flash = 0;
    whooshCd = 0;
    hasSlicedOnce = false;
    endDelay = 0;
    endReason = '';
    finishSent = false;
    pointer.down = false;
    pointer.id = null;
    kbCursor.x = W / 2;
    kbCursor.y = H * 0.52;
    kbCursor.visible = false;
    kbCursor.slashCd = 0;
    shell.setHud('best', Supis.scores.text(ID));
    updateHud();
  }

  function finishRound() {
    if (finishSent) return;
    finishSent = true;
    const s = engine.state;
    const parts = [];
    parts.push(Supis.formatNumber(s.slicedCount) + ' buah terbelah');
    if (s.duriansCleared > 0) parts.push(s.duriansCleared + ' durian');
    if (s.bestCombo >= 3) parts.push('kombo terbaik x' + s.bestCombo);
    const cause = endReason === 'bomb' ? 'Nyawa habis terkena bom mercon. ' : 'Tiga buah luput atau terkena bom. ';
    const message = cause + parts.join(', ') + '.';
    shell.finish({
      result: 'over',
      title: 'Game Over',
      message,
      score: s.score,
    });
    shell.setHud('best', Supis.scores.text(ID));
  }

  /* ---------- Latar Offscreen (Cached 60fps) ---------- */

  const bgCache = { canvas: null, ctx: null, scale: 0 };

  function ensureBackground() {
    const scale = canvas.width / W;
    if (bgCache.canvas && bgCache.scale === scale) return;
    if (!bgCache.canvas) {
      bgCache.canvas = document.createElement('canvas');
      bgCache.ctx = bgCache.canvas.getContext('2d');
    }
    const cw = Math.max(1, Math.ceil(W * scale));
    const ch = Math.max(1, Math.ceil(H * scale));
    bgCache.canvas.width = cw;
    bgCache.canvas.height = ch;
    bgCache.scale = scale;

    const g = bgCache.ctx;
    g.setTransform(scale, 0, 0, scale, 0, 0);

    // Dasar papan kayu jati Nusantara hangat
    const baseGrad = g.createLinearGradient(0, 0, 0, H);
    baseGrad.addColorStop(0, '#3a2214');
    baseGrad.addColorStop(0.45, '#4b2d1b');
    baseGrad.addColorStop(1, '#2a170c');
    g.fillStyle = baseGrad;
    g.fillRect(0, 0, W, H);

    // Papan kayu horizontal dengan variasi nada hangat
    const plankCount = 9;
    const plankH = H / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const py = i * plankH;
      g.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 158, 0.035)' : 'rgba(14, 6, 2, 0.075)';
      g.fillRect(0, py, W, plankH);

      // Celah antar papan
      g.fillStyle = 'rgba(18, 8, 3, 0.42)';
      g.fillRect(0, py, W, 2);
      g.fillStyle = 'rgba(255, 224, 178, 0.06)';
      g.fillRect(0, py + 2, W, 1);

      // Serat kayu halus deterministik
      g.strokeStyle = 'rgba(255, 216, 160, 0.045)';
      g.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        const gy = py + 14 + k * 22;
        g.beginPath();
        g.moveTo(0, gy);
        g.bezierCurveTo(
          W * 0.3,
          gy + ((i + k) % 2 ? 7 : -6),
          W * 0.7,
          gy + ((i + k) % 2 ? -6 : 7),
          W,
          gy
        );
        g.stroke();
      }
    }

    // Cahaya lentera tropis hangat di tengah atas
    const lantern = g.createRadialGradient(W * 0.5, H * 0.28, 20, W * 0.5, H * 0.34, W * 0.85);
    lantern.addColorStop(0, 'rgba(255, 204, 112, 0.22)');
    lantern.addColorStop(0.5, 'rgba(220, 138, 54, 0.08)');
    lantern.addColorStop(1, 'rgba(18, 8, 3, 0.48)');
    g.fillStyle = lantern;
    g.fillRect(0, 0, W, H);

    // Pilar bambu kiri & kanan dengan ruas emas
    for (let side = 0; side < 2; side++) {
      const bx = side === 0 ? 0 : W - 14;
      const bamGrad = g.createLinearGradient(bx, 0, bx + 14, 0);
      bamGrad.addColorStop(0, '#3e4e18');
      bamGrad.addColorStop(0.45, '#7c992c');
      bamGrad.addColorStop(0.8, '#53691d');
      bamGrad.addColorStop(1, '#26330d');
      g.fillStyle = bamGrad;
      g.fillRect(bx, 0, 14, H);

      // Ruas bambu
      for (let y = 78; y < H; y += 116) {
        g.fillStyle = '#24300c';
        g.fillRect(bx, y, 14, 3);
        g.fillStyle = '#c9dc64';
        g.fillRect(bx, y + 3, 14, 2);
      }
    }

    // Balok kayu atas & bawah serta ornamen sudut emas Nusantara
    g.fillStyle = '#221209';
    g.fillRect(0, 0, W, 10);
    g.fillRect(0, H - 10, W, 10);
    g.strokeStyle = 'rgba(232, 186, 94, 0.42)';
    g.lineWidth = 2;
    g.strokeRect(15, 11, W - 30, H - 22);

    // Ornamen wajik kecil di 4 sudut dalam
    const corners = [
      [25, 21],
      [W - 25, 21],
      [25, H - 21],
      [W - 25, H - 21],
    ];
    g.fillStyle = 'rgba(232, 186, 94, 0.55)';
    for (const [cx, cy] of corners) {
      g.beginPath();
      g.moveTo(cx, cy - 6);
      g.lineTo(cx + 6, cy);
      g.lineTo(cx, cy + 6);
      g.lineTo(cx - 6, cy);
      g.closePath();
      g.fill();
    }

    // Pita ukiran tipis di latar tengah (simbol Nusantara lembut)
    g.save();
    g.translate(W / 2, H * 0.48);
    g.strokeStyle = 'rgba(255, 218, 150, 0.055)';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 128, 0, TAU);
    g.stroke();
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, 112, 0, TAU);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      g.beginPath();
      g.moveTo(Math.cos(a) * 112, Math.sin(a) * 112);
      g.lineTo(Math.cos(a) * 128, Math.sin(a) * 128);
      g.stroke();
    }
    g.restore();
  }

  /* ---------- Gambar Buah Nusantara & Bom ---------- */

  function drawWholeItem(item, time) {
    const r = item.r;
    ctx.save();
    ctx.translate(item.x, item.y);

    // Bayangan jatuh lembut pada papan kayu
    ctx.fillStyle = 'rgba(10, 4, 1, 0.28)';
    ctx.beginPath();
    ctx.arc(5, 8, r * 0.96, 0, TAU);
    ctx.fill();

    ctx.rotate(item.rot);

    if (item.kind === 'manggis') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#9e387a');
      g.addColorStop(0.55, '#591442');
      g.addColorStop(1, '#2b071f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#1b0514';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Kelopak hijau 4 daun khas manggis
      ctx.fillStyle = '#53b838';
      ctx.strokeStyle = '#1e4a10';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.62);
      ctx.quadraticCurveTo(-r * 0.52, -r * 1.12, -r * 0.56, -r * 0.56);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.48, 0, -r * 0.58);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.48, r * 0.56, -r * 0.56);
      ctx.quadraticCurveTo(r * 0.52, -r * 1.12, 0, -r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tangkai kecil & kilau
      ctx.strokeStyle = '#3a6e1c';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(3, -r * 1.14);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 210, 240, 0.38)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.15, r * 0.24, r * 0.14, -0.5, 0, TAU);
      ctx.fill();
    } else if (item.kind === 'salak') {
      // Bentuk tetesan air cokelat bersisik
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.1, r * 0.1, 0, 0, r * 1.15);
      g.addColorStop(0, '#ad6838');
      g.addColorStop(0.55, '#6e3a1a');
      g.addColorStop(1, '#361909');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.bezierCurveTo(r * 0.95, -r * 0.42, r * 1.05, r * 0.92, 0, r * 0.98);
      ctx.bezierCurveTo(-r * 1.05, r * 0.92, -r * 0.95, -r * 0.42, 0, -r * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#240f04';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pola sisik wajik khas salak
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 206, 152, 0.28)';
      ctx.lineWidth = 1.2;
      for (let d = -r * 2; d <= r * 2; d += 9) {
        ctx.beginPath();
        ctx.moveTo(d, -r * 1.2);
        ctx.lineTo(d + r * 1.6, r * 1.1);
        ctx.moveTo(d, -r * 1.2);
        ctx.lineTo(d - r * 1.6, r * 1.1);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = 'rgba(255, 232, 200, 0.34)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, r * 0.05, r * 0.2, r * 0.12, -0.5, 0, TAU);
      ctx.fill();
    } else if (item.kind === 'pepaya') {
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#78a828');
      g.addColorStop(0.45, '#f2a422');
      g.addColorStop(1, '#d95816');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.84, r * 1.12, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#3d2208';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Garis rusuk pepaya tipis
      ctx.strokeStyle = 'rgba(255, 240, 170, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, 0, r * 0.28, r * 0.94, 0, -1.2, 1.2);
      ctx.stroke();
      // Tangkai hijau
      ctx.fillStyle = '#4c7c1d';
      ctx.fillRect(-3, -r * 1.24, 6, 8);
    } else if (item.kind === 'semangka') {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#58b849');
      g.addColorStop(0.6, '#277a32');
      g.addColorStop(1, '#124219');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();

      // Garis belang semangka
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.clip();
      ctx.strokeStyle = '#123e18';
      ctx.lineWidth = 5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.42, -r);
        ctx.quadraticCurveTo(i * r * 0.65, 0, i * r * 0.42, r);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = '#0e2b12';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();

      ctx.fillStyle = 'rgba(235, 255, 224, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, -r * 0.32, r * 0.26, r * 0.14, -0.6, 0, TAU);
      ctx.fill();
    } else if (item.kind === 'belimbing') {
      // Bentuk bintang 5 sudut kuning emas segar
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r * 1.1);
      g.addColorStop(0, '#fff799');
      g.addColorStop(0.55, '#ffd42e');
      g.addColorStop(1, '#ba8008');
      ctx.fillStyle = g;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 === 0 ? r * 1.1 : r * 0.56;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#6e4a05';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Garis rusuk hijau limau tipis
      ctx.strokeStyle = 'rgba(130, 178, 30, 0.65)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * TAU) / 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
    } else if (item.kind === 'mangga') {
      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#ff4d42');
      g.addColorStop(0.45, '#ffaa24');
      g.addColorStop(1, '#84b828');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.88, r * 1.06, -0.25, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#472108';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Daun mangga hijau
      ctx.fillStyle = '#3da334';
      ctx.strokeStyle = '#194714';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, -r * 0.96);
      ctx.quadraticCurveTo(r * 0.68, -r * 1.32, r * 0.72, -r * 0.78);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.76, 2, -r * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 250, 210, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.3, -r * 0.22, r * 0.22, r * 0.12, -0.5, 0, TAU);
      ctx.fill();
    } else if (item.kind === 'durian') {
      // Aura emas saat sudah retak
      const cracked = item.maxHp - item.hp;
      if (cracked > 0) {
        const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.48);
        glow.addColorStop(0, 'rgba(255, 224, 92, 0.55)');
        glow.addColorStop(1, 'rgba(255, 224, 92, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.48, 0, TAU);
        ctx.fill();
      }

      // 16 duri tajam melingkar
      ctx.fillStyle = '#6f8f26';
      ctx.strokeStyle = '#243308';
      ctx.lineWidth = 1.6;
      const spikes = 16;
      for (let i = 0; i < spikes; i++) {
        const a = (i * TAU) / spikes;
        const a1 = a - 0.16;
        const a2 = a + 0.16;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a1) * (r * 0.84), Math.sin(a1) * (r * 0.84));
        ctx.lineTo(Math.cos(a) * (r * 1.18), Math.sin(a) * (r * 1.18));
        ctx.lineTo(Math.cos(a2) * (r * 0.84), Math.sin(a2) * (r * 0.84));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Badan durian besar
      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 0.94);
      g.addColorStop(0, '#c8de54');
      g.addColorStop(0.58, '#8bad2e');
      g.addColorStop(1, '#4d6614');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#243308';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Garis retak emas sesuai jumlah tebasan!
      if (cracked >= 1) {
        ctx.strokeStyle = '#fff194';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, -r * 0.35);
        ctx.lineTo(-r * 0.1, 0);
        ctx.lineTo(-r * 0.25, r * 0.45);
        ctx.stroke();
      }
      if (cracked >= 2) {
        ctx.strokeStyle = '#ffd236';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(r * 0.52, -r * 0.42);
        ctx.lineTo(r * 0.08, -r * 0.04);
        ctx.lineTo(r * 0.42, r * 0.42);
        ctx.moveTo(-r * 0.1, 0);
        ctx.lineTo(r * 0.12, r * 0.52);
        ctx.stroke();
      }

      // Indikator sisa HP durian (3 titik emas di bagian bawah tanpa ikut berputar)
      ctx.rotate(-item.rot);
      for (let h = 0; h < item.maxHp; h++) {
        const px = (h - 1) * 11;
        const py = r + 10;
        ctx.fillStyle = h < item.hp ? '#ffe052' : 'rgba(20, 14, 8, 0.65)';
        ctx.strokeStyle = '#261708';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    } else if (item.kind === 'beku') {
      // Kelapa Es berkilau dengan cincin embun dingin
      const aura = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.45);
      aura.addColorStop(0, 'rgba(116, 236, 255, 0.55)');
      aura.addColorStop(1, 'rgba(116, 236, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, TAU);
      ctx.fill();

      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#ebfcff');
      g.addColorStop(0.5, '#5ad6f5');
      g.addColorStop(1, '#126996');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#e0fbff';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Kepingan salju 6 lengan
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(-Math.cos(a) * r * 0.56, -Math.sin(a) * r * 0.56);
        ctx.lineTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56);
        ctx.stroke();
      }
    } else if (item.kind === 'ganda') {
      // Nanas Emas 2x dengan mahkota daun zamrud
      const aura = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.5);
      aura.addColorStop(0, 'rgba(255, 224, 90, 0.6)');
      aura.addColorStop(1, 'rgba(255, 224, 90, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, TAU);
      ctx.fill();

      // Mahkota daun nanas
      ctx.fillStyle = '#3bb538';
      ctx.strokeStyle = '#154714';
      ctx.lineWidth = 1.4;
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.moveTo(s * 6, -r * 0.72);
        ctx.lineTo(s * 14, -r * 1.38 + Math.abs(s) * 4);
        ctx.lineTo(s * 2, -r * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#fff9c4');
      g.addColorStop(0.5, '#ffc82e');
      g.addColorStop(1, '#b86806');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 0.88, r * 1.0, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#633300';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label 2x tegak
      ctx.rotate(-item.rot);
      ctx.font = '700 18px ' + DISPLAY;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4f2400';
      ctx.strokeText('2x', 0, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('2x', 0, 3);
    } else if (item.kind === 'pelangi') {
      // Buah Naga Pelangi dengan aura warna-warni
      const hue = reducedMotion ? 320 : (time * 160) % 360;
      const aura = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.55);
      aura.addColorStop(0, 'hsla(' + Math.round(hue) + ', 95%, 65%, 0.62)');
      aura.addColorStop(1, 'hsla(' + Math.round((hue + 90) % 360) + ', 95%, 60%, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.55, 0, TAU);
      ctx.fill();

      // Sisik ujung hijau buah naga
      ctx.fillStyle = '#7be038';
      ctx.strokeStyle = '#331229';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.25) * r * 0.78, Math.sin(a - 0.25) * r * 0.78);
        ctx.lineTo(Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24);
        ctx.lineTo(Math.cos(a + 0.25) * r * 0.78, Math.sin(a + 0.25) * r * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      const g = ctx.createLinearGradient(-r, -r, r, r);
      g.addColorStop(0, '#ff47a3');
      g.addColorStop(0.5, '#ffd44c');
      g.addColorStop(1, '#3ce3ff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Bintang kecil di tengah
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 0.42 : r * 0.16;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
    } else if (item.kind === 'bom') {
      // Cincin bahaya merah berdenyut
      const pulse = reducedMotion ? 1 : 0.94 + 0.12 * Math.sin(time * 12);
      ctx.strokeStyle = 'rgba(255, 62, 48, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.26 * pulse, 0, TAU);
      ctx.stroke();

      const aura = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.45);
      aura.addColorStop(0, 'rgba(255, 58, 42, 0.42)');
      aura.addColorStop(1, 'rgba(255, 58, 42, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, TAU);
      ctx.fill();

      // Bola besi gelap mengkilap
      const g = ctx.createRadialGradient(-r * 0.32, -r * 0.34, r * 0.08, 0, 0, r);
      g.addColorStop(0, '#5a6375');
      g.addColorStop(0.42, '#242936');
      g.addColorStop(1, '#0c0e14');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ff4a38';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Leher sumbu
      ctx.fillStyle = '#3d4557';
      ctx.fillRect(-6, -r - 4, 12, 8);

      // Tanda silang bahaya merah di tengah
      ctx.strokeStyle = '#ff4b3a';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -10);
      ctx.lineTo(10, 10);
      ctx.moveTo(10, -10);
      ctx.lineTo(-10, 10);
      ctx.stroke();

      // Sumbu menyala + percikan api
      ctx.strokeStyle = '#d4a35c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -r - 4);
      ctx.quadraticCurveTo(10, -r - 16, 18, -r - 12);
      ctx.stroke();

      const sparkR = reducedMotion ? 6 : 5 + Math.sin(time * 36) * 2.2;
      ctx.fillStyle = '#ff5e24';
      ctx.beginPath();
      ctx.arc(19, -r - 12, sparkR * 1.35, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff5a8';
      ctx.beginPath();
      ctx.arc(19, -r - 12, sparkR * 0.75, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  /** Gambar belahan buah dengan kulit, daging buah, dan biji/segmen khas masing-masing. */
  function drawHalf(half) {
    const spec = CATALOG[half.kind] || CATALOG.semangka;
    const r = half.r;
    const alpha = clamp(1 - (half.age / half.maxAge) * 0.65, 0, 1);
    const startA = half.side < 0 ? Math.PI : 0;
    const endA = half.side < 0 ? TAU : Math.PI;
    const dir = half.side < 0 ? -1 : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(half.x, half.y);
    ctx.rotate(half.rot);

    // Kulit luar
    ctx.fillStyle = spec.rind;
    ctx.beginPath();
    ctx.arc(0, 0, r, startA, endA);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    if (half.kind === 'semangka') {
      // Lapisan putih tipis
      ctx.fillStyle = '#ecfad8';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.87, startA, endA);
      ctx.closePath();
      ctx.fill();
      // Daging merah
      ctx.fillStyle = spec.flesh;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.79, startA, endA);
      ctx.closePath();
      ctx.fill();
      // Biji hitam melengkung
      ctx.fillStyle = '#241216';
      for (let i = -2; i <= 2; i++) {
        const a = (dir < 0 ? -Math.PI / 2 : Math.PI / 2) + i * 0.42;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 2.3, 0, TAU);
        ctx.fill();
      }
    } else if (half.kind === 'manggis') {
      // Kulit dalam magenta tebal
      ctx.fillStyle = '#9c2463';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, startA, endA);
      ctx.closePath();
      ctx.fill();
      // Daging putih bersegmen khas manggis!
      ctx.fillStyle = '#fff9fc';
      for (let i = 0; i < 3; i++) {
        const a = (dir < 0 ? -Math.PI / 2 : Math.PI / 2) + (i - 1) * 0.78;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.24, r * 0.16, a, 0, TAU);
        ctx.fill();
      }
    } else if (half.kind === 'salak') {
      // Daging krem & biji cokelat mengkilap di tengah
      ctx.fillStyle = spec.flesh;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#52220d';
      ctx.beginPath();
      ctx.arc(0, dir * r * 0.28, r * 0.28, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 196, 0.55)';
      ctx.beginPath();
      ctx.arc(-2, dir * r * 0.24, r * 0.08, 0, TAU);
      ctx.fill();
    } else if (half.kind === 'pepaya') {
      // Daging oranye cerah + gerombolan biji hitam di rongga tengah
      ctx.fillStyle = spec.flesh;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d95412';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1f1614';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(i * 4.2, dir * (4 + (i % 2 ? 4 : 1)), 2.1, 0, TAU);
        ctx.fill();
      }
    } else if (half.kind === 'durian') {
      // Lapisan putih kulit tebal + daging kuning krem legit
      ctx.fillStyle = '#f2f0cf';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.ellipse(-r * 0.28, dir * r * 0.34, r * 0.28, r * 0.2, 0.2, 0, TAU);
      ctx.ellipse(r * 0.28, dir * r * 0.34, r * 0.28, r * 0.2, -0.2, 0, TAU);
      ctx.fill();
    } else if (half.kind === 'belimbing') {
      ctx.fillStyle = spec.flesh;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, startA, endA);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9e6c09';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 6, dir * r * 0.28, 2, 0, TAU);
        ctx.fill();
      }
    } else {
      // Mangga & buah spesial
      ctx.fillStyle = spec.flesh;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, startA, endA);
      ctx.closePath();
      ctx.fill();
      if (half.kind === 'mangga') {
        ctx.fillStyle = '#ffeeb0';
        ctx.beginPath();
        ctx.ellipse(0, dir * r * 0.24, r * 0.32, r * 0.14, 0, 0, TAU);
        ctx.fill();
      } else if (half.kind === 'pelangi') {
        ctx.fillStyle = '#291224';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(i * 6, dir * (6 + Math.abs(i) * 2), 1.7, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Garis kilau potongan baru
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, 0);
    ctx.lineTo(r * 0.88, 0);
    ctx.stroke();

    ctx.restore();
  }

  /* ---------- Gambar HUD Canvas & Efek Suasana ---------- */

  function setFont(weight, size, family) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssScale = canvas.width / dpr / W;
    const fitted = Math.max(size, MIN_TEXT / Math.max(0.25, cssScale));
    ctx.font = weight + fitted + 'px ' + family;
    return fitted;
  }

  function drawHeart(x, y, r, full) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.82);
    ctx.bezierCurveTo(-r * 1.2, r * 0.1, -r * 1.05, -r * 0.9, 0, -r * 0.28);
    ctx.bezierCurveTo(r * 1.05, -r * 0.9, r * 1.2, r * 0.1, 0, r * 0.82);
    ctx.closePath();
    ctx.fillStyle = full ? '#ff4f5e' : 'rgba(24, 12, 6, 0.65)';
    ctx.fill();
    ctx.strokeStyle = full ? '#450a14' : 'rgba(232, 186, 94, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (full) {
      ctx.fillStyle = 'rgba(255, 224, 230, 0.7)';
      ctx.beginPath();
      ctx.arc(-r * 0.34, -r * 0.26, r * 0.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCanvasHud(time) {
    const s = engine.state;

    // 1. Nyawa (kiri atas)
    for (let i = 0; i < MAX_LIVES; i++) {
      drawHeart(38 + i * 28, 34, 11, i < s.lives);
    }

    // 2. Meteran Demam Panen (tengah atas)
    const barW = 174;
    const barH = 16;
    const barX = W / 2 - barW / 2;
    const barY = 26;
    const pct = clamp(s.feverCharge / 100, 0, 1);
    const fever = s.feverTimer > 0;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 10, 4, 0.72)';
    ctx.strokeStyle = fever ? '#ffe159' : '#c99c4e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 8);
    ctx.fill();
    ctx.stroke();

    if (pct > 0.01) {
      const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      if (fever) {
        fillGrad.addColorStop(0, '#ff8f1f');
        fillGrad.addColorStop(0.5, '#ffe354');
        fillGrad.addColorStop(1, '#fff8c2');
      } else {
        fillGrad.addColorStop(0, '#62b81a');
        fillGrad.addColorStop(0.65, '#c4e32b');
        fillGrad.addColorStop(1, '#ffd43b');
      }
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.roundRect(barX + 2, barY + 2, Math.max(8, (barW - 4) * pct), barH - 4, 6);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    setFont('700 ', 12, BODY);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#241208';
    const meterText = fever ? 'DEMAM PANEN ' + s.feverTimer.toFixed(1) + 'd' : 'DEMAM PANEN';
    ctx.strokeText(meterText, W / 2, barY + barH + 5);
    ctx.fillStyle = fever ? '#ffe354' : '#f7e5c2';
    ctx.fillText(meterText, W / 2, barY + barH + 5);

    // 3. Lencana pengali / power-up aktif (kanan atas)
    let badgeY = 26;
    const mult = engine.scoreMult();
    if (mult > 1) {
      ctx.fillStyle = 'rgba(34, 16, 4, 0.82)';
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(W - 86, badgeY, 64, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      setFont('', 16, DISPLAY);
      ctx.fillStyle = '#ffe052';
      ctx.fillText(mult + 'x', W - 54, badgeY + 14);
      badgeY += 32;
    }

    if (s.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(8, 42, 62, 0.84)';
      ctx.strokeStyle = '#74e8ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(W - 96, badgeY, 74, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      setFont('700 ', 12, BODY);
      ctx.fillStyle = '#c4f7ff';
      ctx.fillText('BEKU ' + s.freezeTimer.toFixed(1) + 'd', W - 59, badgeY + 11);
      badgeY += 27;
    }

    if (s.doubleTimer > 0) {
      ctx.fillStyle = 'rgba(66, 36, 4, 0.84)';
      ctx.strokeStyle = '#ffd24c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(W - 96, badgeY, 74, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      setFont('700 ', 12, BODY);
      ctx.fillStyle = '#fff0a8';
      ctx.fillText('EMAS ' + s.doubleTimer.toFixed(1) + 'd', W - 59, badgeY + 11);
    }

    // Petunjuk awal singkat di 10 detik pertama sampai pemain menebas buah pertama
    if (shell.state === 'playing' && !hasSlicedOnce && s.clock < 8) {
      const alpha = clamp(1 - Math.max(0, s.clock - 6) / 2, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(20, 10, 4, 0.72)';
      ctx.strokeStyle = 'rgba(232, 186, 94, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(54, H - 102, W - 108, 34, 17);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      setFont('700 ', 14, BODY);
      const hint = kbCursor.visible
        ? 'Panah/WASD gerak, Spasi tebas'
        : keyboardFine && keyboardFine.matches
          ? 'Seret mouse melewati buah untuk menebas'
          : 'Usap jari melewati buah untuk menebas';
      ctx.fillStyle = '#fff6dc';
      ctx.fillText(hint, W / 2, H - 85);
    }

    // Bingkai suasana Beku & Demam Panen
    if (s.freezeTimer > 0) {
      const a = 0.25 + (reducedMotion ? 0.08 : 0.08 * Math.sin(time * 6));
      ctx.strokeStyle = 'rgba(116, 236, 255, ' + a.toFixed(2) + ')';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, W - 14, H - 14);
    }
    if (fever) {
      const a = 0.36 + (reducedMotion ? 0.1 : 0.14 * Math.sin(time * 8));
      ctx.strokeStyle = 'rgba(255, 214, 68, ' + a.toFixed(2) + ')';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, W - 14, H - 14);
    }
    ctx.restore();
  }

  function drawKeyboardCursor(time) {
    if (!kbCursor.visible || shell.state !== 'playing') return;
    const pal = (skin && skin.palette) || { cursor: '#ffffff', cursorRing: '#7ed321' };
    ctx.save();
    ctx.translate(kbCursor.x, kbCursor.y);
    const pulse = reducedMotion ? 1 : 1 + 0.08 * Math.sin(time * 8);
    ctx.scale(pulse, pulse);

    ctx.strokeStyle = pal.cursorRing;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = pal.cursor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(-10, 0);
    ctx.moveTo(10, 0);
    ctx.lineTo(24, 0);
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -10);
    ctx.moveTo(0, 10);
    ctx.lineTo(0, 24);
    ctx.stroke();

    ctx.fillStyle = pal.cursor;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /** Pajangan buah mengambang lembut di layar Start agar panggung terlihat hidup dan kaya. */
  const SHOWCASE = [
    { kind: 'semangka', x: 76, y: 92, r: 34, phase: 0 },
    { kind: 'manggis', x: 406, y: 88, r: 27, phase: 1.4 },
    { kind: 'durian', x: 404, y: 582, r: 39, phase: 2.3 },
    { kind: 'belimbing', x: 78, y: 586, r: 27, phase: 3.6 },
    { kind: 'pepaya', x: 240, y: 604, r: 30, phase: 4.8 },
    { kind: 'mangga', x: 240, y: 74, r: 29, phase: 5.5 },
  ];

  function drawShowcase(time) {
    for (const item of SHOWCASE) {
      const dy = reducedMotion ? 0 : Math.sin(time * 1.7 + item.phase) * 9;
      const rot = reducedMotion ? item.phase * 0.2 : Math.sin(time * 0.9 + item.phase) * 0.24;
      drawWholeItem(
        {
          kind: item.kind,
          x: item.x,
          y: item.y + dy,
          r: item.r,
          rot,
          hp: item.kind === 'durian' ? DURIAN_HP : 1,
          maxHp: item.kind === 'durian' ? DURIAN_HP : 1,
        },
        time
      );
    }
  }

  /* ---------- Aksi Tebasan ---------- */

  function pushTrailPoint(x, y) {
    trail.push({ x, y, age: 0, maxAge: 0.22 });
    if (trail.length > 26) trail.shift();
  }

  function performSlash(x1, y1, x2, y2) {
    if (shell.state !== 'playing' || engine.state.over) return 0;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist > 14 && whooshCd <= 0) {
      sound.play('tebas:whoosh', 0.95 + (fxRand() - 0.5) * 0.2);
      whooshCd = 0.14;
    }
    return engine.slashSegment(x1, y1, x2, y2);
  }

  function triggerQuickFlick(cx, cy, dirX, dirY, span) {
    const len = Math.hypot(dirX, dirY) || 1;
    const ux = dirX / len;
    const uy = dirY / len;
    const half = (span || 96) / 2;
    const x1 = clamp(cx - ux * half, 12, W - 12);
    const y1 = clamp(cy - uy * half, 12, H - 12);
    const x2 = clamp(cx + ux * half, 12, W - 12);
    const y2 = clamp(cy + uy * half, 12, H - 12);

    trail.length = 0;
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const arch = Math.sin(f * Math.PI) * 14;
      const px = x1 + (x2 - x1) * f - uy * arch;
      const py = y1 + (y2 - y1) * f + ux * arch;
      trail.push({ x: px, y: py, age: (1 - f) * 0.08, maxAge: 0.24 });
    }
    performSlash(x1, y1, x2, y2);
  }

  /* ---------- Loop Permainan ---------- */

  function update(dt) {
    if (whooshCd > 0) whooshCd = Math.max(0, whooshCd - dt);
    if (shake > 0) shake = Math.max(0, shake - dt * 36);
    if (flash > 0) flash = Math.max(0, flash - dt * 1.4);

    // Gerak kursor keyboard (Panah / WASD)
    const keys = shell.keys;
    let mx = 0;
    let my = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
    if (mx !== 0 || my !== 0) {
      kbCursor.visible = true;
      const mlen = Math.hypot(mx, my);
      mx /= mlen;
      my /= mlen;
      kbCursor.lastDirX = mx;
      kbCursor.lastDirY = my;
      const spd = 540;
      kbCursor.x = clamp(kbCursor.x + mx * spd * dt, 24, W - 24);
      kbCursor.y = clamp(kbCursor.y + my * spd * dt, 62, H - 28);
    }
    if (kbCursor.slashCd > 0) kbCursor.slashCd = Math.max(0, kbCursor.slashCd - dt);

    // Logika utama
    if (!engine.state.over) {
      engine.step(dt);
    } else if (!finishSent) {
      endDelay -= dt;
      if (endDelay <= 0) finishRound();
    }

    // Update efek visual
    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].age += dt;
      if (trail[i].age >= trail[i].maxAge) trail.splice(i, 1);
    }
    for (let i = stains.length - 1; i >= 0; i--) {
      stains[i].age += dt;
      if (stains[i].age >= stains[i].maxAge) stains.splice(i, 1);
    }
    for (let i = halves.length - 1; i >= 0; i--) {
      const h = halves[i];
      h.age += dt;
      h.vy += GRAVITY * 1.05 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.spin * dt;
      if (h.age >= h.maxAge || h.y > H + 80) halves.splice(i, 1);
    }
    for (let i = juiceParticles.length - 1; i >= 0; i--) {
      const p = juiceParticles[i];
      p.age += dt;
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.maxAge) juiceParticles.splice(i, 1);
    }
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.age += dt;
      p.vy += (p.gravity || 240) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.age >= p.maxAge) fxParticles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.age += dt;
      pop.y -= (pop.big ? 38 : 48) * dt;
      if (pop.age >= pop.maxAge) popups.splice(i, 1);
    }
    for (let i = missMarks.length - 1; i >= 0; i--) {
      missMarks[i].age += dt;
      if (missMarks[i].age >= missMarks[i].maxAge) missMarks.splice(i, 1);
    }
  }

  function render(time) {
    ensureBackground();
    ctx.save();

    if (shake > 0.2 && !reducedMotion) {
      const sx = Math.sin(time * 95) * shake;
      const sy = Math.cos(time * 112) * shake * 0.75;
      ctx.translate(sx, sy);
    }

    // 1. Latar kayu jati & bambu (dari cache offscreen)
    ctx.drawImage(bgCache.canvas, 0, 0, bgCache.canvas.width, bgCache.canvas.height, 0, 0, W, H);

    // 2. Kunang-kunang hangat tipis di latar (deterministik, tidak memakai Math.random)
    if (!reducedMotion) {
      ctx.fillStyle = engine.state.feverTimer > 0 ? '#ffe570' : '#ffcf7d';
      for (let i = 0; i < 8; i++) {
        const fx = ((i * 73 + Math.sin(time * 0.6 + i * 2.1) * 28) % (W - 48)) + 24;
        const fy = ((i * 97 - time * 14 + H * 2) % (H - 80)) + 40;
        const fa = 0.14 + 0.14 * Math.sin(time * 2.4 + i * 1.7);
        ctx.globalAlpha = fa;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8 + (i % 2), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 3. Noda jus yang menempel sementara lalu memudar di papan kayu
    for (const st of stains) {
      const a = Math.max(0, 1 - st.age / st.maxAge) * 0.34;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, TAU);
      for (const b of st.blobs) {
        ctx.moveTo(st.x + b.ox + b.r, st.y + b.oy);
        ctx.arc(st.x + b.ox, st.y + b.oy, b.r, 0, TAU);
      }
      ctx.fill();
      ctx.restore();
    }

    // 4. Layar Start: tampilkan pajangan buah tropis
    if (shell.state === 'ready') {
      drawShowcase(time);
      ctx.restore();
      return;
    }

    // 5. Potongan buah terbelah
    for (const h of halves) drawHalf(h);

    // 6. Buah utuh & bom melambung
    for (const item of engine.state.items) drawWholeItem(item, time);

    // 7. Cipratan jus
    for (const p of juiceParticles) {
      const life = Math.max(0, 1 - p.age / p.maxAge);
      ctx.save();
      ctx.globalAlpha = life * 0.92;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, p.r * life), 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 8. Partikel hiasan skin
    if (skin && skin.drawFxParticle) {
      for (const p of fxParticles) skin.drawFxParticle(ctx, p);
    }

    // 9. Jejak bilah sesuai skin
    if (trail.length >= 2 && skin && skin.drawTrail) {
      skin.drawTrail(ctx, trail, time, engine.state.feverTimer > 0, reducedMotion);
    }

    // 10. Tanda silang merah saat buah luput
    for (const m of missMarks) {
      const life = Math.max(0, 1 - m.age / m.maxAge);
      ctx.save();
      ctx.globalAlpha = life;
      ctx.translate(m.x, H - 36);
      ctx.strokeStyle = '#ff4b3a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, -12);
      ctx.lineTo(12, 12);
      ctx.moveTo(12, -12);
      ctx.lineTo(-12, 12);
      ctx.stroke();
      ctx.restore();
    }

    // 11. Teks melayang skor, kombo, durian, spesial
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const pop of popups) {
      const life = clamp(1 - pop.age / pop.maxAge, 0, 1);
      ctx.globalAlpha = Math.min(1, life * 3.0);
      const sz = setFont('', pop.big ? 26 : 20, DISPLAY);
      ctx.lineJoin = 'round';
      ctx.lineWidth = pop.big ? 6 : 4.5;
      ctx.strokeStyle = '#241007';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      if (pop.sub) {
        setFont('700 ', 13, BODY);
        ctx.lineWidth = 4;
        ctx.strokeText(pop.sub, pop.x, pop.y + sz * 0.85);
        ctx.fillStyle = '#fff8e2';
        ctx.fillText(pop.sub, pop.x, pop.y + sz * 0.85);
      }
    }
    ctx.restore();

    // 12. Kursor keyboard & HUD di atas canvas
    drawKeyboardCursor(time);
    drawCanvasHud(time);

    // 13. Kilat lembut saat bom / spesial / demam (nonaktif saat reducedMotion)
    if (flash > 0.01 && !reducedMotion) {
      ctx.save();
      ctx.globalAlpha = flash * 0.5;
      ctx.fillStyle = flashColor;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
  }

  /* ---------- Kontrol Mouse, Sentuh, dan Keyboard ---------- */

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (shell.state !== 'playing' || engine.state.over) return;
    event.preventDefault();
    kbCursor.visible = false;
    const pos = view.toLogical(event);
    pointer.down = true;
    pointer.id = event.pointerId;
    pointer.x = pos.x;
    pointer.y = pos.y;
    pointer.startX = pos.x;
    pointer.startY = pos.y;
    pointer.moved = 0;
    trail.length = 0;
    pushTrailPoint(pos.x, pos.y);
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* abaikan bila gagal capture */
      }
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointer.down || event.pointerId !== pointer.id) return;
    if (shell.state !== 'playing' || engine.state.over) return;
    event.preventDefault();
    const pos = view.toLogical(event);
    const dist = Math.hypot(pos.x - pointer.x, pos.y - pointer.y);
    if (dist < 2.5) return;
    pointer.moved += dist;
    performSlash(pointer.x, pointer.y, pos.x, pos.y);
    pushTrailPoint(pos.x, pos.y);
    pointer.x = pos.x;
    pointer.y = pos.y;
  });

  function endPointer(event) {
    if (!pointer.down || event.pointerId !== pointer.id) return;
    // Ketuk / klik cepat tanpa menyeret -> ayunan singkat tepat di titik ketuk
    if (pointer.moved < 10 && shell.state === 'playing' && !engine.state.over) {
      triggerQuickFlick(pointer.startX, pointer.startY, 1, -0.75, 86);
    }
    pointer.down = false;
    pointer.id = null;
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const MOVE_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS']);

  shell.onKey((code, info) => {
    if (MOVE_KEYS.has(code)) {
      kbCursor.visible = true;
      return true;
    }
    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      kbCursor.visible = true;
      if (!info.repeat && kbCursor.slashCd <= 0 && !engine.state.over) {
        kbCursor.slashCd = 0.14;
        triggerQuickFlick(kbCursor.x, kbCursor.y, kbCursor.lastDirX, kbCursor.lastDirY, 154);
      }
      return true;
    }
    return false;
  });

  shell.loop(update, render);

  /* ---------- AI (Lawan AI / Battle) ---------- */

  const bot = {
    lastClock: 0,
    cooldown: 0.3,
    ignored: new Set(),
  };

  shell.bot((dt, ai) => {
    const s = engine.state;
    if (s.clock < bot.lastClock) {
      bot.cooldown = 0.35;
      bot.ignored.clear();
    }
    bot.lastClock = s.clock;
    if (s.over) return;

    bot.cooldown -= dt;
    if (bot.cooldown > 0) return;

    // Cari buah yang sudah masuk area layar
    const fruits = [];
    const bombs = [];
    for (const it of s.items) {
      if (it.y > H - 22 || it.y < 36) continue;
      if (it.category === 'bomb') bombs.push(it);
      else fruits.push(it);
    }
    if (!fruits.length) return;

    const skill = ai.skill; // easy: 0.35, medium: 0.65, hard: 0.92
    const ignoreChance = skill < 0.5 ? 0.38 : skill < 0.8 ? 0.11 : 0.02;

    // Saring kandidat buah sesuai tingkat kecerdasan
    const candidates = [];
    for (const f of fruits) {
      if (f.category === 'durian' && f.hitCooldown > 0) continue;
      if (bot.ignored.has(f.id)) continue;
      if (f.age < (skill < 0.5 ? 0.32 : skill < 0.8 ? 0.18 : 0.08)) continue;
      if (f.category === 'fruit' && ai.rand() < ignoreChance * 0.35) {
        bot.ignored.add(f.id);
        continue;
      }
      candidates.push(f);
    }
    if (!candidates.length) {
      bot.cooldown = 0.12;
      return;
    }

    // Prioritaskan buah spesial, durian, atau buah yang mulai jatuh
    candidates.sort((a, b) => {
      const scoreOf = (f) => {
        let p = 0;
        if (f.category === 'special') p += 90;
        if (f.category === 'durian') p += 80;
        if (f.vy > 0) p += f.y * 0.4;
        return p;
      };
      return scoreOf(b) - scoreOf(a);
    });

    // Tentukan garis tebasan: hard/medium mencoba merangkai 2+ buah dalam satu ayunan
    const primary = candidates[0];
    let x1 = primary.x - 42;
    let y1 = primary.y + 24;
    let x2 = primary.x + 42;
    let y2 = primary.y - 24;

    if (skill >= 0.6 && candidates.length >= 2) {
      let bestPair = null;
      let bestDist = 230;
      for (let i = 1; i < candidates.length; i++) {
        const other = candidates[i];
        const d = Math.hypot(other.x - primary.x, other.y - primary.y);
        if (d < bestDist && d > 18) {
          const hitsBomb = bombs.some((b) => segmentCircleHit(primary.x, primary.y, other.x, other.y, b.x, b.y, b.r + 14));
          if (!hitsBomb) {
            bestDist = d;
            bestPair = other;
          }
        }
      }
      if (bestPair) {
        const dx = bestPair.x - primary.x;
        const dy = bestPair.y - primary.y;
        const len = Math.hypot(dx, dy) || 1;
        x1 = clamp(primary.x - (dx / len) * 28, 16, W - 16);
        y1 = clamp(primary.y - (dy / len) * 28, 16, H - 16);
        x2 = clamp(bestPair.x + (dx / len) * 28, 16, W - 16);
        y2 = clamp(bestPair.y + (dy / len) * 28, 16, H - 16);
      }
    }

    // Kesalahan kecil pada easy/medium agar terasa alami
    if (skill < 0.8) {
      const jitter = (1 - skill) * 34;
      const jx = (ai.rand() - 0.5) * jitter;
      const jy = (ai.rand() - 0.5) * jitter;
      x1 = clamp(x1 + jx, 12, W - 12);
      y1 = clamp(y1 + jy, 12, H - 12);
      x2 = clamp(x2 + jx, 12, W - 12);
      y2 = clamp(y2 + jy, 12, H - 12);
    }

    // Cek bahaya bom di lintasan (AI pandai menghindari bom, easy kadang ceroboh)
    const bombSafe = s.feverTimer > 0 || !bombs.some((b) => segmentCircleHit(x1, y1, x2, y2, b.x, b.y, b.r + 12));
    const recklessChance = skill < 0.5 ? 0.14 : skill < 0.8 ? 0.03 : 0.0;
    if (!bombSafe && ai.rand() > recklessChance) {
      bot.cooldown = 0.12;
      return;
    }

    // Gambar jejak tebasan AI yang mulus dan eksekusi tebasan dengan aturan sama seperti pemain
    trail.length = 0;
    for (let i = 0; i <= 7; i++) {
      const f = i / 7;
      trail.push({
        x: x1 + (x2 - x1) * f,
        y: y1 + (y2 - y1) * f,
        age: (1 - f) * 0.09,
        maxAge: 0.22,
      });
    }
    performSlash(x1, y1, x2, y2);

    const baseCd = skill < 0.5 ? 0.56 : skill < 0.8 ? 0.28 : 0.14;
    bot.cooldown = baseCd + ai.rand() * (skill < 0.5 ? 0.24 : 0.09);
  });

  shell.ready();
})();
