/* Tebas Buah: 4 skin bilah untuk arena dan etalase toko. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { skins } = Supis;
  const TAU = Math.PI * 2;

  /* PRNG khusus hiasan agar tidak mengganggu urutan Math.random() milik gameplay. */
  let fxSeed = 0x51a7f319;
  function fxRand() {
    fxSeed = (fxSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(fxSeed ^ (fxSeed >>> 15), 1 | fxSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function hash(n) {
    const v = Math.sin(n * 127.1 + 3.17) * 43758.5453;
    return v - Math.floor(v);
  }

  const PALETTES = {
    dasar: {
      name: 'Bilah Baja',
      outer: '#7c93a8',
      mid: '#dbe8f5',
      core: '#ffffff',
      glow: 'rgba(186, 224, 255, 0.36)',
      sparks: ['#ffffff', '#dceeff', '#9bb8d3'],
      cursor: '#eef7ff',
      cursorRing: '#7c93a8',
    },
    perak: {
      name: 'Bilah Sakura',
      outer: '#e8588f',
      mid: '#ffb4d1',
      core: '#fff5fa',
      glow: 'rgba(255, 148, 194, 0.42)',
      sparks: ['#ff7eb3', '#ffc2dc', '#fff0f7', '#ffe2ee'],
      cursor: '#ffe4f0',
      cursorRing: '#e8588f',
    },
    safir: {
      name: 'Bilah Petir',
      outer: '#1570ff',
      mid: '#52e0ff',
      core: '#f0fdff',
      glow: 'rgba(72, 212, 255, 0.46)',
      sparks: ['#3cd8ff', '#8ef4ff', '#ffffff', '#3a86ff'],
      cursor: '#dffaff',
      cursorRing: '#28a9ff',
    },
    mahkota: {
      name: 'Bilah Naga',
      outer: '#d9381e',
      mid: '#ffb627',
      core: '#fffbe0',
      glow: 'rgba(255, 174, 38, 0.5)',
      sparks: ['#ffd24c', '#ff7b24', '#fff5b8', '#ff3d24'],
      cursor: '#fff3c4',
      cursorRing: '#f29f1d',
    },
  };

  function drawPetal(ctx, x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.4, r * 0.45, r * 0.75);
    ctx.quadraticCurveTo(0, r * 0.35, -r * 0.45, r * 0.75);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.4, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSparkStar(ctx, x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.28;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Gambar pita bilah meruncing yang mulus dari daftar titik [{ x, y, age, maxAge }]. */
  function drawRibbon(ctx, points, baseWidth, color, alphaScale) {
    const n = points.length;
    if (n < 2) return;
    const leftX = [];
    const leftY = [];
    const rightX = [];
    const rightY = [];

    for (let i = 0; i < n; i++) {
      const p = points[i];
      const life = Math.max(0, 1 - p.age / p.maxAge);
      const frac = i / (n - 1);
      // Ujung belakang sangat runcing, penuh dekat ujung bilah, sedikit meruncing di puncak ujung.
      const taper = Math.sin(Math.min(1, frac * 1.06) * Math.PI * 0.88);
      const halfW = Math.max(0.4, baseWidth * life * taper);

      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(n - 1, i + 1)];
      let dx = next.x - prev.x;
      let dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
      const nx = -dy;
      const ny = dx;

      leftX.push(p.x + nx * halfW);
      leftY.push(p.y + ny * halfW);
      rightX.push(p.x - nx * halfW);
      rightY.push(p.y - ny * halfW);
    }

    ctx.save();
    ctx.globalAlpha = alphaScale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(leftX[0], leftY[0]);
    for (let i = 1; i < n; i++) ctx.lineTo(leftX[i], leftY[i]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightX[i], rightY[i]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDragonHead(ctx, x, y, angle, scale, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Lidah api emas membungkus ujung bilah
    const flicker = 1 + 0.14 * Math.sin(time * 28);
    ctx.fillStyle = 'rgba(255, 92, 28, 0.72)';
    ctx.beginPath();
    ctx.moveTo(18 * flicker, 0);
    ctx.quadraticCurveTo(4, -14, -14, -9);
    ctx.lineTo(-6, -2);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-6, 2);
    ctx.lineTo(-14, 9);
    ctx.quadraticCurveTo(4, 14, 18 * flicker, 0);
    ctx.closePath();
    ctx.fill();

    // Siluet kepala naga emas bergaya tajam
    ctx.fillStyle = '#ffd047';
    ctx.strokeStyle = '#7a1f05';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(4, -7.5);
    ctx.lineTo(-7, -10.5);
    ctx.lineTo(-3, -4);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-3, 4);
    ctx.lineTo(-7, 10.5);
    ctx.lineTo(4, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mata menyala & kumis api kecil
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath();
    ctx.arc(3.5, -2.5, 1.7, 0, TAU);
    ctx.arc(3.5, 2.5, 1.7, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawLightningArcs(ctx, points, time, reduced) {
    const n = points.length;
    if (n < 3) return;
    const step = reduced ? 3 : 2;
    const tick = reduced ? 1 : Math.floor(time * 32);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(66, 214, 255, 0.72)' : '#eefcff';
      ctx.lineWidth = pass === 0 ? 3.2 : 1.4;
      ctx.beginPath();
      for (let i = 0; i < n; i += step) {
        const p = points[i];
        const prev = points[Math.max(0, i - 1)];
        const next = points[Math.min(n - 1, i + 1)];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const life = Math.max(0, 1 - p.age / p.maxAge);
        const jitter = (hash(i * 17.3 + tick * 5.7 + pass * 11) - 0.5) * 18 * life;
        const px = p.x + nx * jitter;
        const py = p.y + ny * jitter;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Cabang petir kecil di dekat ujung bilah
    if (!reduced) {
      for (let i = Math.max(1, n - 5); i < n - 1; i += 2) {
        const p = points[i];
        const life = Math.max(0, 1 - p.age / p.maxAge);
        if (life < 0.35) continue;
        const ang = hash(i * 31 + tick * 7) * TAU;
        const len = 10 + hash(i * 19 + tick) * 14;
        const mx = p.x + Math.cos(ang) * len * 0.55;
        const my = p.y + Math.sin(ang) * len * 0.55;
        const ex = p.x + Math.cos(ang + 0.45) * len;
        const ey = p.y + Math.sin(ang + 0.45) * len;
        ctx.strokeStyle = 'rgba(145, 244, 255, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mx, my);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Gambar jejak bilah lengkap sesuai skin. */
  function drawTrail(ctx, id, points, time, fever, reduced) {
    const p = PALETTES[id] || PALETTES.dasar;
    const n = points.length;
    if (n < 2) return;

    const feverBoost = fever ? 1.24 : 1;
    // Lapisan cahaya lembut luar
    drawRibbon(ctx, points, 15 * feverBoost, fever ? 'rgba(255, 214, 70, 0.38)' : p.glow, 1);
    // Bilah luar berwarna skin
    drawRibbon(ctx, points, 9.2 * feverBoost, p.outer, 0.92);
    // Lapisan tengah terang
    drawRibbon(ctx, points, 5.6 * feverBoost, p.mid, 0.96);
    // Inti tajam putih
    drawRibbon(ctx, points, 2.5 * feverBoost, p.core, 1);

    const tip = points[n - 1];
    const prev = points[n - 2];
    const tipLife = Math.max(0, 1 - tip.age / tip.maxAge);
    const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x);

    if (id === 'perak') {
      // Kelopak sakura melayang di sepanjang pita tebasan
      for (let i = 1; i < n; i += 2) {
        const pt = points[i];
        const life = Math.max(0, 1 - pt.age / pt.maxAge);
        if (life < 0.15) continue;
        const off = (hash(i * 13.7) - 0.5) * 18 * (1.2 - life);
        const rot = hash(i * 23.1) * TAU + (reduced ? 0 : time * 3.5);
        drawPetal(
          ctx,
          pt.x + Math.cos(rot) * off,
          pt.y + Math.sin(rot) * off,
          4.2 + (i % 3) * 1.1,
          rot,
          i % 2 ? '#ff9cc6' : '#ffd9ea',
          life * 0.9
        );
      }
    } else if (id === 'safir') {
      drawLightningArcs(ctx, points, time, reduced);
      if (tipLife > 0.3) {
        drawSparkStar(ctx, tip.x, tip.y, 11 * tipLife, time * 8, '#b8f8ff', tipLife * 0.9);
      }
    } else if (id === 'mahkota') {
      // Lidah api & bara emas sepanjang bilah
      if (!reduced) {
        for (let i = 1; i < n; i += 2) {
          const pt = points[i];
          const life = Math.max(0, 1 - pt.age / pt.maxAge);
          if (life < 0.2) continue;
          const ox = (hash(i * 19.3) - 0.5) * 14;
          const oy = -life * 5 + (hash(i * 29.7) - 0.5) * 10;
          ctx.save();
          ctx.globalAlpha = life * 0.85;
          ctx.fillStyle = i % 2 ? '#ffd95a' : '#ff6a26';
          ctx.beginPath();
          ctx.arc(pt.x + ox, pt.y + oy, 2.2 + life * 2.4, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
      if (tipLife > 0.25 && Math.hypot(tip.x - prev.x, tip.y - prev.y) > 1.5) {
        drawDragonHead(ctx, tip.x, tip.y, angle, 0.88 + tipLife * 0.25, reduced ? 0 : time);
      }
    } else {
      // dasar: kilau bintang baja di ujung bilah
      if (tipLife > 0.35) {
        drawSparkStar(ctx, tip.x, tip.y, 9.5 * tipLife, angle + 0.4, '#ffffff', tipLife * 0.92);
      }
    }
  }

  /** Tambahkan partikel hiasan bilah saat menebas buah. Menggunakan fxRand (bukan Math.random). */
  function spawnSliceFx(list, maxCount, id, x, y, angle, reduced) {
    const p = PALETTES[id] || PALETTES.dasar;
    const count = reduced ? 3 : id === 'mahkota' ? 9 : id === 'safir' ? 8 : id === 'perak' ? 8 : 6;
    for (let i = 0; i < count; i++) {
      if (list.length >= maxCount) list.shift();
      const spread = (fxRand() - 0.5) * 1.9;
      const a = angle + spread + (i % 2 ? 0 : Math.PI);
      const spd = 70 + fxRand() * 190;
      const shape =
        id === 'perak'
          ? 'petal'
          : id === 'safir'
            ? 'bolt'
            : id === 'mahkota'
              ? i % 2 === 0
                ? 'ember'
                : 'star'
              : 'star';
      list.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (id === 'perak' ? 35 : 15),
        r: id === 'perak' ? 4.5 + fxRand() * 3.2 : 2.8 + fxRand() * 3.4,
        rot: fxRand() * TAU,
        spin: (fxRand() - 0.5) * 9,
        age: 0,
        maxAge: id === 'perak' ? 0.65 + fxRand() * 0.35 : 0.34 + fxRand() * 0.24,
        color: p.sparks[i % p.sparks.length],
        shape,
        gravity: id === 'perak' ? 140 : id === 'mahkota' ? -90 : 280,
      });
    }
  }

  /** Gambar satu partikel hiasan skin. */
  function drawFxParticle(ctx, pt) {
    const life = Math.max(0, 1 - pt.age / pt.maxAge);
    if (life <= 0) return;
    if (pt.shape === 'petal') {
      drawPetal(ctx, pt.x, pt.y, pt.r, pt.rot, pt.color, life * 0.92);
    } else if (pt.shape === 'bolt') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.globalAlpha = life;
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-pt.r * 1.4, -pt.r * 0.5);
      ctx.lineTo(0, 0);
      ctx.lineTo(-pt.r * 0.4, pt.r * 0.6);
      ctx.lineTo(pt.r * 1.4, pt.r * 0.2);
      ctx.stroke();
      ctx.restore();
    } else if (pt.shape === 'ember') {
      ctx.save();
      ctx.globalAlpha = life * 0.95;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(1, pt.r * life), 0, TAU);
      ctx.fill();
      ctx.restore();
    } else {
      drawSparkStar(ctx, pt.x, pt.y, pt.r * (0.6 + life * 0.6), pt.rot, pt.color, life);
    }
  }

  /** Pratinjau etalase toko tanpa state luar, aman untuk reducedMotion dan Node test. */
  function preview(ctx, w, h, id, time) {
    const p = PALETTES[id] || PALETTES.dasar;
    const reduced = Boolean(Supis && Supis.reducedMotion);
    const t = reduced ? 0.58 : time || 0;

    ctx.save();

    // Latar papan kayu jati gelap hangat sesuai tema taman buah Nusantara
    const bg = ctx.createLinearGradient(0, 0, w, h);
    if (id === 'perak') {
      bg.addColorStop(0, '#36192a');
      bg.addColorStop(1, '#1c0d18');
    } else if (id === 'safir') {
      bg.addColorStop(0, '#10243d');
      bg.addColorStop(1, '#081224');
    } else if (id === 'mahkota') {
      bg.addColorStop(0, '#3c1b0e');
      bg.addColorStop(1, '#1c0b05');
    } else {
      bg.addColorStop(0, '#3a2516');
      bg.addColorStop(1, '#1e120a');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Papan kayu horizontal halus
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.08)';
    ctx.lineWidth = 1;
    const planks = 5;
    for (let i = 1; i < planks; i++) {
      const py = (h / planks) * i;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Bingkai bambu tipis
    ctx.strokeStyle = 'rgba(222, 180, 108, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    // Semangka terbelah dua di tengah sebagai objek tebasan
    const cx = w * 0.52;
    const cy = h * 0.52;
    const fr = Math.min(w, h) * 0.21;
    const splitPhase = reduced ? 0.62 : (t * 0.72) % 1;
    const sep = Math.max(0, (splitPhase - 0.18) / 0.82) * fr * 0.55;

    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.translate(cx + side * sep * 0.72, cy + side * sep * 0.52);
      ctx.rotate(-0.55 + side * sep * 0.015);
      const startA = side < 0 ? Math.PI : 0;
      const endA = side < 0 ? TAU : Math.PI;
      // Kulit hijau
      ctx.fillStyle = '#2d7a36';
      ctx.beginPath();
      ctx.arc(0, 0, fr, startA, endA);
      ctx.closePath();
      ctx.fill();
      // Lapisan putih tipis
      ctx.fillStyle = '#ecfad8';
      ctx.beginPath();
      ctx.arc(0, 0, fr * 0.86, startA, endA);
      ctx.closePath();
      ctx.fill();
      // Daging merah segar
      ctx.fillStyle = '#f23d52';
      ctx.beginPath();
      ctx.arc(0, 0, fr * 0.78, startA, endA);
      ctx.closePath();
      ctx.fill();
      // Biji hitam
      ctx.fillStyle = '#231418';
      for (let s = -1; s <= 1; s++) {
        ctx.beginPath();
        ctx.arc(s * fr * 0.3, side < 0 ? -fr * 0.34 : fr * 0.34, Math.max(1.2, fr * 0.075), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Jejak tebasan melengkung yang melintasi buah
    const pts = [];
    const total = 14;
    const head = reduced ? 0.92 : Math.min(1, splitPhase * 1.45);
    const tail = Math.max(0, head - 0.72);
    for (let i = 0; i < total; i++) {
      const f = tail + (head - tail) * (i / (total - 1));
      const px = w * (0.12 + f * 0.76);
      const py = h * (0.82 - f * 0.64) - Math.sin(f * Math.PI) * h * 0.14;
      pts.push({ x: px, y: py, age: (1 - i / (total - 1)) * 0.16, maxAge: 0.24 });
    }
    drawTrail(ctx, id, pts, t, false, reduced);

    // Aksen melayang khusus skin di sekeliling preview
    if (id === 'perak') {
      for (let i = 0; i < 6; i++) {
        const px = w * (0.18 + hash(i * 9 + 1) * 0.66) + (reduced ? 0 : Math.sin(t * 2 + i) * 6);
        const py = h * (0.16 + ((hash(i * 17 + 3) + (reduced ? 0 : t * 0.18)) % 0.74));
        drawPetal(ctx, px, py, 4.5 + (i % 2) * 1.6, i + t * 1.6, i % 2 ? '#ff9cc6' : '#ffd9ea', 0.85);
      }
    } else if (id === 'mahkota') {
      for (let i = 0; i < 8; i++) {
        const px = w * (0.15 + hash(i * 11 + 2) * 0.7);
        const py = h * (0.85 - ((hash(i * 15 + 4) + (reduced ? 0.3 : t * 0.32)) % 0.72));
        ctx.fillStyle = i % 2 ? '#ffd24c' : '#ff6b24';
        ctx.beginPath();
        ctx.arc(px, py, 2 + (i % 3) * 0.8, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'safir') {
      drawSparkStar(ctx, w * 0.26, h * 0.28, 6, t * 3, '#7ceeff', 0.85);
      drawSparkStar(ctx, w * 0.78, h * 0.72, 5.5, -t * 3, '#ffffff', 0.85);
    } else {
      drawSparkStar(ctx, w * 0.76, h * 0.26, 6.5, 0.4, '#ffffff', 0.85);
      drawSparkStar(ctx, w * 0.24, h * 0.74, 5, 0.2, p.mid, 0.75);
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const palette = PALETTES[id];
    data[id] = {
      id,
      palette,
      drawTrail: (ctx, points, time, fever, reduced) => drawTrail(ctx, id, points, time, fever, reduced),
      spawnSliceFx: (list, maxCount, x, y, angle, reduced) => spawnSliceFx(list, maxCount, id, x, y, angle, reduced),
      drawFxParticle,
    };
  }

  skins.define('tebas-buah', data, preview);
})();
