/* Perang Laut - 4 skin armada (dasar, perak, safir, mahkota) untuk arena dan toko. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    dasar: {
      name: 'Armada Baja',
      seaTop: '#0b2d4d',
      seaMid: '#0e3c66',
      seaBot: '#07223d',
      fog: 'rgba(13, 47, 79, 0.72)',
      fogLine: 'rgba(104, 186, 232, 0.22)',
      wave: 'rgba(128, 212, 255, 0.14)',
      radar: '#42f59b',
      radarDim: 'rgba(66, 245, 155, 0.22)',
      frameOuter: '#081b2e',
      frameRim: '#4ca6e8',
      trayBg: '#091d30',
      trayBorder: '#2e6c9e',
      hullMain: '#6f879e',
      hullDark: '#394b5e',
      hullLight: '#a9bfd4',
      deckAccent: '#e6f1fa',
      shotColor: '#ffd966',
      shotTrail: 'rgba(255, 244, 204, 0.8)',
      spark: ['#ff9f43', '#ffd166', '#fff4cc', '#ff5e57'],
      splash: ['#c9f2ff', '#7bd3f6', '#ffffff'],
    },
    perak: {
      name: 'Armada Bajak',
      seaTop: '#0c2b2e',
      seaMid: '#123e42',
      seaBot: '#081e21',
      fog: 'rgba(14, 42, 44, 0.74)',
      fogLine: 'rgba(222, 184, 114, 0.24)',
      wave: 'rgba(148, 214, 198, 0.14)',
      radar: '#f5c256',
      radarDim: 'rgba(245, 194, 86, 0.22)',
      frameOuter: '#1c120a',
      frameRim: '#c9933b',
      trayBg: '#17100b',
      trayBorder: '#8c5f27',
      hullMain: '#6e4226',
      hullDark: '#3d2110',
      hullLight: '#9c643c',
      deckAccent: '#1e1b18',
      shotColor: '#ff9642',
      shotTrail: 'rgba(176, 170, 162, 0.78)',
      spark: ['#ff7b3b', '#ffc44d', '#5c5550', '#ffe8b5'],
      splash: ['#d6ebe6', '#86bfb5', '#ffffff'],
    },
    safir: {
      name: 'Armada Hantu',
      seaTop: '#0b1838',
      seaMid: '#112552',
      seaBot: '#070f26',
      fog: 'rgba(14, 27, 64, 0.76)',
      fogLine: 'rgba(92, 240, 232, 0.24)',
      wave: 'rgba(104, 242, 240, 0.15)',
      radar: '#5ef2ea',
      radarDim: 'rgba(94, 242, 234, 0.24)',
      frameOuter: '#060c1f',
      frameRim: '#4ce0e8',
      trayBg: '#081026',
      trayBorder: '#28778f',
      hullMain: '#3ec7cf',
      hullDark: '#165a6e',
      hullLight: '#a6fffb',
      deckAccent: '#d9fffe',
      shotColor: '#7cf7ff',
      shotTrail: 'rgba(124, 247, 255, 0.75)',
      spark: ['#7cf7ff', '#4ce0e8', '#b8f7ff', '#8778ff'],
      splash: ['#aef9ff', '#57cbd9', '#e8ffff'],
    },
    mahkota: {
      name: 'Armada Kerajaan',
      seaTop: '#0c224f',
      seaMid: '#13326e',
      seaBot: '#081636',
      fog: 'rgba(15, 34, 78, 0.74)',
      fogLine: 'rgba(255, 214, 92, 0.24)',
      wave: 'rgba(164, 206, 255, 0.15)',
      radar: '#ffd447',
      radarDim: 'rgba(255, 212, 71, 0.24)',
      frameOuter: '#141538',
      frameRim: '#ffd447',
      trayBg: '#101433',
      trayBorder: '#c99726',
      hullMain: '#a62639',
      hullDark: '#5e111e',
      hullLight: '#e04f64',
      deckAccent: '#ffd447',
      shotColor: '#ffe066',
      shotTrail: 'rgba(255, 224, 102, 0.85)',
      spark: ['#ffe46b', '#ff9b42', '#fff7d4', '#ff5975'],
      splash: ['#d9f0ff', '#8bc4f9', '#fff6d1'],
    },
  };

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawStar(ctx, x, y, outerR, innerR, pts, rot) {
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = rot + (i * Math.PI) / pts;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* Gambar lambung kapal top-down di dalam kotak (x, y, w, h) dengan arah horizontal/vertikal. */
  function drawShip(ctx, id, x, y, w, h, opts) {
    const o = opts || {};
    const th = THEMES[id] || THEMES.dasar;
    const isEnemy = Boolean(o.enemy);
    const sunk = Boolean(o.sunk);
    const boss = Boolean(o.boss);
    const time = o.time || 0;
    const horiz = w >= h;
    const pad = Math.max(2, Math.min(w, h) * 0.12);
    const rx = x + pad;
    const ry = y + pad;
    const rw = Math.max(6, w - pad * 2);
    const rh = Math.max(6, h - pad * 2);
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;

    ctx.save();
    if (sunk) {
      ctx.globalAlpha = 0.72;
    } else if (id === 'safir' && !isEnemy) {
      ctx.globalAlpha = 0.82 + 0.1 * Math.sin(time * 3.5);
    }

    // Warna dasar: musuh memakai corak gelap-merah/baja tua agar langsung beda dari armada sendiri
    const hullMain = sunk
      ? '#3d2a2e'
      : isEnemy
        ? (boss ? '#8a1e2e' : '#63333d')
        : th.hullMain;
    const hullDark = sunk
      ? '#211417'
      : isEnemy
        ? '#33141c'
        : th.hullDark;
    const hullLight = sunk
      ? '#5e4349'
      : isEnemy
        ? '#b85c6a'
        : th.hullLight;
    const accent = sunk
      ? '#8a6b70'
      : isEnemy
        ? '#ffb3a7'
        : th.deckAccent;

    // Bayangan bawah lambung di air
    ctx.fillStyle = 'rgba(2, 10, 20, 0.38)';
    roundRect(ctx, rx + 2, ry + 3, rw, rh, Math.min(rw, rh) * 0.42);
    ctx.fill();

    // Bentuk lambung meruncing di haluan
    ctx.beginPath();
    if (o.isBlock2x3) {
      // Kapal Induk Bos 2x3: dek lebar tegas dengan sudut miring
      const cut = Math.min(rw, rh) * 0.16;
      ctx.moveTo(rx + cut, ry);
      ctx.lineTo(rx + rw - cut, ry);
      ctx.lineTo(rx + rw, ry + cut);
      ctx.lineTo(rx + rw, ry + rh - cut);
      ctx.lineTo(rx + rw - cut, ry + rh);
      ctx.lineTo(rx + cut, ry + rh);
      ctx.lineTo(rx, ry + rh - cut);
      ctx.lineTo(rx, ry + cut);
      ctx.closePath();
    } else if (horiz) {
      const bow = Math.min(rw * 0.24, rh * 0.75);
      const stern = Math.min(rw * 0.14, rh * 0.35);
      ctx.moveTo(rx + stern, ry);
      ctx.lineTo(rx + rw - bow, ry);
      ctx.quadraticCurveTo(rx + rw, ry + rh * 0.25, rx + rw, cy);
      ctx.quadraticCurveTo(rx + rw, ry + rh * 0.75, rx + rw - bow, ry + rh);
      ctx.lineTo(rx + stern, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, cy);
      ctx.quadraticCurveTo(rx, ry, rx + stern, ry);
      ctx.closePath();
    } else {
      const bow = Math.min(rh * 0.24, rw * 0.75);
      const stern = Math.min(rh * 0.14, rw * 0.35);
      ctx.moveTo(rx, ry + bow);
      ctx.quadraticCurveTo(rx + rw * 0.25, ry, cx, ry);
      ctx.quadraticCurveTo(rx + rw * 0.75, ry, rx + rw, ry + bow);
      ctx.lineTo(rx + rw, ry + rh - stern);
      ctx.quadraticCurveTo(rx + rw, ry + rh, cx, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - stern);
      ctx.closePath();
    }

    const grad = ctx.createLinearGradient(rx, ry, horiz ? rx : rx + rw, horiz ? ry + rh : ry);
    grad.addColorStop(0, hullLight);
    grad.addColorStop(0.5, hullMain);
    grad.addColorStop(1, hullDark);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = id === 'mahkota' && !isEnemy && !sunk ? '#ffd447' : id === 'safir' && !isEnemy && !sunk ? '#9efffe' : hullDark;
    ctx.lineWidth = boss ? 2.2 : 1.5;
    ctx.stroke();

    // Detail khas masing-masing skin di atas dek
    if (o.isBlock2x3) {
      // Landasan kapal induk Maharaja
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(rx + rw * 0.12, cy);
      ctx.lineTo(rx + rw * 0.88, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      // Menara komando di samping
      roundRect(ctx, rx + rw * 0.56, ry + rh * 0.12, rw * 0.22, rh * 0.26, 3);
      ctx.fillStyle = hullDark;
      ctx.fill();
      ctx.strokeStyle = '#ffd447';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (id === 'perak' && !isEnemy) {
      // Armada Bajak: papan dek kayu & layar hitam bergaris
      ctx.strokeStyle = 'rgba(30, 18, 8, 0.45)';
      ctx.lineWidth = 1;
      if (horiz) {
        ctx.beginPath();
        ctx.moveTo(rx + rw * 0.18, cy);
        ctx.lineTo(rx + rw * 0.8, cy);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx, ry + rh * 0.18);
        ctx.lineTo(cx, ry + rh * 0.8);
        ctx.stroke();
      }
      // Layar hitam kecil melintang
      const sw = horiz ? Math.max(5, rw * 0.16) : rw * 0.72;
      const sh = horiz ? rh * 0.74 : Math.max(5, rh * 0.16);
      roundRect(ctx, cx - sw * 0.5, cy - sh * 0.5, sw, sh, 2);
      ctx.fillStyle = '#1d1b1e';
      ctx.fill();
      ctx.strokeStyle = '#d9b061';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    } else if (id === 'safir' && !isEnemy) {
      // Armada Hantu: garis energi bercahaya di tulang punggung kapal
      ctx.strokeStyle = 'rgba(204, 255, 255, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (horiz) {
        ctx.moveTo(rx + rw * 0.2, cy);
        ctx.lineTo(rx + rw * 0.82, cy);
      } else {
        ctx.moveTo(cx, ry + rh * 0.2);
        ctx.lineTo(cx, ry + rh * 0.82);
      }
      ctx.stroke();
      ctx.fillStyle = '#d6ffff';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(rw, rh) * 0.22, 0, TAU);
      ctx.fill();
    } else if (id === 'mahkota' && !isEnemy) {
      // Armada Kerajaan: hiasan garis emas & umbul berkibar
      ctx.strokeStyle = '#ffd447';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (horiz) {
        ctx.moveTo(rx + rw * 0.16, cy);
        ctx.lineTo(rx + rw * 0.82, cy);
      } else {
        ctx.moveTo(cx, ry + rh * 0.16);
        ctx.lineTo(cx, ry + rh * 0.82);
      }
      ctx.stroke();
      // Mahkota/umbul berkibar halus di tengah
      const flutter = Math.sin(time * 6 + cx * 0.05) * 2.2;
      ctx.fillStyle = '#ffd447';
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy - 3);
      ctx.lineTo(cx + 7, cy - 1 + flutter * 0.4);
      ctx.lineTo(cx - 2, cy + 3);
      ctx.closePath();
      ctx.fill();
    } else {
      // Armada Baja & kapal lawan: garis dek putih/terang & menara komando
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha *= 0.85;
      ctx.beginPath();
      if (horiz) {
        ctx.moveTo(rx + rw * 0.18, cy);
        ctx.lineTo(rx + rw * 0.78, cy);
      } else {
        ctx.moveTo(cx, ry + rh * 0.18);
        ctx.lineTo(cx, ry + rh * 0.78);
      }
      ctx.stroke();

      const tw = Math.min(rw, rh) * 0.46;
      roundRect(ctx, cx - tw * 0.5, cy - tw * 0.5, tw, tw, 2.5);
      ctx.fillStyle = hullDark;
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Mahkota kecil di atas kapal Bos
    if (boss && !sunk) {
      ctx.fillStyle = '#ffd447';
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy + 3);
      ctx.lineTo(cx - 7, cy - 4);
      ctx.lineTo(cx - 2, cy - 1);
      ctx.lineTo(cx, cy - 6);
      ctx.lineTo(cx + 2, cy - 1);
      ctx.lineTo(cx + 7, cy - 4);
      ctx.lineTo(cx + 6, cy + 3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function spawnFx(particles, id, x, y, kind, rng) {
    const rand = rng || (() => 0.5);
    const th = THEMES[id] || THEMES.dasar;
    const count =
      kind === 'sunk' ? 20 :
      kind === 'mine' ? 22 :
      kind === 'hit' ? 12 :
      kind === 'armor' ? 10 :
      kind === 'sonar' ? 8 : 9;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + (rand() - 0.5) * 0.5;
      const spd =
        kind === 'sunk' || kind === 'mine' ? 95 + rand() * 85 :
        kind === 'hit' ? 65 + rand() * 65 :
        kind === 'miss' ? 40 + rand() * 48 : 50 + rand() * 45;
      let col;
      if (kind === 'miss') {
        col = th.splash[i % th.splash.length];
      } else if (kind === 'armor') {
        col = i % 2 === 0 ? '#d7e6f5' : '#ffba52';
      } else if (kind === 'sonar') {
        col = th.radar;
      } else {
        col = th.spark[i % th.spark.length];
      }
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (kind === 'miss' ? 26 : 12),
        r: (kind === 'sunk' || kind === 'mine' ? 3.8 : 2.6) + rand() * 2.4,
        life: 0.34 + rand() * 0.34,
        maxLife: 0.68,
        color: col,
        smoke: (id === 'perak' && kind === 'hit' && i % 3 === 0) || (kind === 'sunk' && i % 4 === 0),
        star: id === 'mahkota' && (kind === 'hit' || kind === 'sunk') && i % 3 === 0,
      });
    }
  }

  function preview(ctx, w, h, id, time) {
    const t = window.Supis && window.Supis.reducedMotion ? 0 : time;
    const th = THEMES[id] || THEMES.dasar;
    ctx.save();

    // Laut gradasi dalam
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, th.seaTop);
    sea.addColorStop(0.55, th.seaMid);
    sea.addColorStop(1, th.seaBot);
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    // Garis grid peta laut tipis
    const step = Math.max(18, Math.round(Math.min(w, h) * 0.22));
    ctx.strokeStyle = th.fogLine;
    ctx.lineWidth = 1;
    for (let gx = step; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = step; gy < h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Ombak lembut bergerak
    ctx.strokeStyle = th.wave;
    ctx.lineWidth = 1.6;
    for (let row = 0; row < 4; row++) {
      const wy = h * (0.2 + row * 0.22);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const dy = Math.sin(x * 0.06 + t * 2.2 + row * 1.4) * 2.6;
        if (x === 0) ctx.moveTo(x, wy + dy);
        else ctx.lineTo(x, wy + dy);
      }
      ctx.stroke();
    }

    // Cincin radar sapu
    const rcx = w * 0.72;
    const rcy = h * 0.36;
    const rr = Math.min(w, h) * 0.26;
    ctx.strokeStyle = th.radarDim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rcx, rcy, rr, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rcx, rcy, rr * 0.55, 0, TAU);
    ctx.stroke();

    const sweep = t * 1.8;
    ctx.strokeStyle = th.radar;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rcx, rcy);
    ctx.lineTo(rcx + Math.cos(sweep) * rr, rcy + Math.sin(sweep) * rr);
    ctx.stroke();

    // Kapal utama gaya skin
    const bob = Math.sin(t * 2.6) * 2.2;
    drawShip(ctx, id, w * 0.1, h * 0.44 + bob, w * 0.58, h * 0.28, { time: t });

    // Kapal pengawal kecil
    drawShip(ctx, id, w * 0.52, h * 0.72 - bob * 0.6, w * 0.36, h * 0.2, { time: t + 1 });

    // Efek khas tiap skin pada preview
    if (id === 'perak') {
      // Asap meriam bajak laut
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.8 + i * 0.33) % 1;
        ctx.fillStyle = 'rgba(210, 205, 198, ' + (0.45 * (1 - p)).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(w * 0.66 + p * 18, h * 0.48 - p * 14, 4 + p * 7, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'safir') {
      // Kabut spektral berkilau
      ctx.fillStyle = 'rgba(94, 242, 234, 0.16)';
      ctx.beginPath();
      ctx.ellipse(w * 0.42, h * 0.58, w * 0.34, h * 0.14, 0, 0, TAU);
      ctx.fill();
    } else if (id === 'mahkota') {
      // Kilau bintang emas
      for (let i = 0; i < 4; i++) {
        const a = t * 1.4 + i * 1.57;
        const sx = w * 0.36 + Math.cos(a) * w * 0.24;
        const sy = h * 0.32 + Math.sin(a) * h * 0.16;
        ctx.fillStyle = '#ffe066';
        drawStar(ctx, sx, sy, 4.8, 1.8, 4, a);
        ctx.fill();
      }
    }

    // Bingkai luar rapi
    ctx.strokeStyle = th.frameRim;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    data[id] = {
      id,
      theme: THEMES[id],
      drawShip: (ctx, x, y, w, h, opts) => drawShip(ctx, id, x, y, w, h, opts),
      spawnFx: (particles, x, y, kind, rng) => spawnFx(particles, id, x, y, kind, rng),
    };
  }

  skins.define('perang-laut', data, preview);
})();
