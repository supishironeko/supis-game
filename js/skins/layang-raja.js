/* Layang Raja: 4 skin layangan Nusantara untuk arena dan etalase toko. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { skins } = Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    dasar: {
      name: 'Layang Kertas',
      primary: '#ff5d38',
      secondary: '#ffd166',
      trim: '#fff6e0',
      deep: '#7d200c',
      string: '#fff7e6',
      stringTaut: '#ffdf85',
      sparks: ['#fff5cc', '#ffab40', '#ff6438'],
    },
    perak: {
      name: 'Layang Merak',
      primary: '#16a39a',
      secondary: '#1d4ed8',
      trim: '#facc15',
      deep: '#0b3d4a',
      string: '#d6fff7',
      stringTaut: '#74f7e4',
      sparks: ['#7efce8', '#38bdf8', '#fde047'],
    },
    safir: {
      name: 'Layang Halilintar',
      primary: '#2563eb',
      secondary: '#38bdf8',
      trim: '#fef08a',
      deep: '#102459',
      string: '#bae6fd',
      stringTaut: '#67e8f9',
      sparks: ['#e0f2fe', '#38bdf8', '#fde047'],
    },
    mahkota: {
      name: 'Layang Naga',
      primary: '#d92638',
      secondary: '#f59e0b',
      trim: '#fef3c7',
      deep: '#5c0c16',
      string: '#fde68a',
      stringTaut: '#fbbf24',
      sparks: ['#fef08a', '#fb923c', '#f43f5e'],
    },
  };

  function quadPt(ax, ay, cx, cy, bx, by, t) {
    const u = 1 - t;
    return {
      x: u * u * ax + 2 * u * t * cx + t * t * bx,
      y: u * u * ay + 2 * u * t * cy + t * t * by,
    };
  }

  function drawTailRibbon(ctx, id, time, scale, pulling) {
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.6 : time;
    const freq = pulling ? 11 : 6.5;
    const amp = pulling ? 6 : 11;

    if (id === 'mahkota') {
      // Ekor naga panjang meliuk dengan sisik emas dan sirip punggung
      const segs = 12;
      let px = 0;
      let py = 20;
      for (let i = 1; i <= segs; i++) {
        const f = i / segs;
        const wave = Math.sin(t * (freq * 0.72) - i * 0.68) * (amp * (0.45 + f * 1.15));
        const nx = wave;
        const ny = 20 + i * 7.2;
        const r = Math.max(2.6, (1 - f * 0.68) * 7.8);

        ctx.strokeStyle = i % 2 === 0 ? '#f59e0b' : '#dc2626';
        ctx.lineWidth = r * 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        // Sisik emas berkilau di tiap ruas
        ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(nx, ny, r * 0.52, 0, TAU);
        ctx.fill();

        // Sirip kecil di sisi ruas
        if (i % 2 === 1 && i < segs) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(nx - r, ny);
          ctx.lineTo(nx - r - 4.5, ny - 2.5);
          ctx.lineTo(nx - r * 0.4, ny + 3);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(nx + r, ny);
          ctx.lineTo(nx + r + 4.5, ny - 2.5);
          ctx.lineTo(nx + r * 0.4, ny + 3);
          ctx.closePath();
          ctx.fill();
        }
        px = nx;
        py = ny;
      }
      // Rumbai ujung ekor naga
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 6, py + 11);
      ctx.lineTo(px, py + 8);
      ctx.lineTo(px + 6, py + 11);
      ctx.closePath();
      ctx.fill();
      return;
    }

    if (id === 'perak') {
      // Tiga helai bulu merak yang melambai anggun
      const strands = [
        { ox: -7, len: 52, phase: 0.4 },
        { ox: 0, len: 66, phase: 0 },
        { ox: 7, len: 52, phase: -0.4 },
      ];
      for (let s = 0; s < strands.length; s++) {
        const st = strands[s];
        const tipX = st.ox * 1.8 + Math.sin(t * (freq * 0.65) + st.phase) * (amp * 1.15);
        const midX = st.ox * 1.2 + Math.sin(t * (freq * 0.65) + st.phase - 1.0) * (amp * 0.55);
        const tipY = 20 + st.len;
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(st.ox * 0.6, 18);
        ctx.quadraticCurveTo(midX, 20 + st.len * 0.5, tipX, tipY);
        ctx.stroke();

        // Mata bulu merak di ujung
        ctx.fillStyle = '#0d9488';
        ctx.beginPath();
        ctx.ellipse(tipX, tipY, 5.2, 7.2, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(tipX, tipY, 3.3, 4.5, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(tipX, tipY + 0.5, 2.0, 0, TAU);
        ctx.fill();
      }
      return;
    }

    if (id === 'safir') {
      // Ekor petir zig-zag listrik biru-kuning
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 21);
      for (let i = 1; i <= 6; i++) {
        const zig = (i % 2 === 0 ? -1 : 1) * (5 + Math.sin(t * 14 + i) * 2.5);
        ctx.lineTo(zig, 21 + i * 9.5);
      }
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 21);
      for (let i = 1; i <= 6; i++) {
        const zig = (i % 2 === 0 ? -1 : 1) * (5 + Math.sin(t * 14 + i) * 2.5);
        ctx.lineTo(zig, 21 + i * 9.5);
      }
      ctx.stroke();
      return;
    }

    // dasar: ekor pita kertas minyak dengan simpul pita melambai
    const pts = [{ x: 0, y: 20 }];
    for (let i = 1; i <= 6; i++) {
      const f = i / 6;
      pts.push({
        x: Math.sin(t * freq - i * 0.85) * amp * f,
        y: 20 + i * 9,
      });
    }
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // Pita kupu-kupu kertas di ekor
    for (let i = 2; i <= 5; i++) {
      const p = pts[i];
      ctx.fillStyle = i % 2 === 0 ? '#ff5d38' : '#fff6e0';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 5.5, p.y - 2.6);
      ctx.lineTo(p.x - 5.5, p.y + 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 5.5, p.y - 2.6);
      ctx.lineTo(p.x + 5.5, p.y + 2.6);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawKite(ctx, id, x, y, angle, scale, time, opts) {
    const o = opts || {};
    const p = PALETTES[id] || PALETTES.dasar;
    const sc = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 2);
    ctx.scale(sc, sc);

    // Aura Betot Kilat bila sedang aktif
    if (o.burst) {
      const pulse = 1 + (Supis.reducedMotion ? 0 : Math.sin(time * 16) * 0.12);
      const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, 36 * pulse);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.35)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 36 * pulse, 0, TAU);
      ctx.fill();
    }

    drawTailRibbon(ctx, id, time, sc, Boolean(o.pulling));

    // Bentuk badan layangan aduan Nusantara (wajik ramping aerodinamis)
    if (id === 'mahkota') {
      // Layang Naga: sayap emas-merah megah + kepala naga di pucuk
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(24, -4);
      ctx.lineTo(15, 7);
      ctx.lineTo(0, 22);
      ctx.lineTo(-15, 7);
      ctx.lineTo(-24, -4);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -24, 0, 22);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(0.55, '#b91c1c');
      grad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Ornamen sayap emas
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(15, -3);
      ctx.lineTo(0, 11);
      ctx.lineTo(-15, -3);
      ctx.closePath();
      ctx.fill();

      // Tanduk naga emas di pucuk
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, -18);
      ctx.quadraticCurveTo(-13, -27, -10, -32);
      ctx.moveTo(5, -18);
      ctx.quadraticCurveTo(13, -27, 10, -32);
      ctx.stroke();

      // Mata naga menyala zamrud
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(-5, -8, 2.6, 0, TAU);
      ctx.arc(5, -8, 2.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.arc(-5, -8, 1.1, 0, TAU);
      ctx.arc(5, -8, 1.1, 0, TAU);
      ctx.fill();
    } else if (id === 'perak') {
      // Layang Merak: sayap melebar dengan motif bulu merak
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(22, -12, 23, -3);
      ctx.lineTo(0, 22);
      ctx.lineTo(-23, -3);
      ctx.quadraticCurveTo(-22, -12, 0, -24);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, -24, 0, 22);
      grad.addColorStop(0, '#2dd4bf');
      grad.addColorStop(0.55, '#0f766e');
      grad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mata bulu di kedua sayap
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(s * 10, -3, 4.6, 6, s * 0.25, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(s * 10, -2.5, 2.4, 0, TAU);
        ctx.fill();
      }
      // Mahkota jambul merak di ujung atas
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 2, -23);
        ctx.lineTo(i * 6, -30);
        ctx.stroke();
        ctx.fillStyle = '#2dd4bf';
        ctx.beginPath();
        ctx.arc(i * 6, -30, 1.9, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'safir') {
      // Layang Halilintar: wajik tajam biru safir + lambang petir emas
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(22, -4);
      ctx.lineTo(0, 23);
      ctx.lineTo(-22, -4);
      ctx.closePath();
      const grad = ctx.createLinearGradient(-20, -20, 20, 20);
      grad.addColorStop(0, '#38bdf8');
      grad.addColorStop(0.5, '#1d4ed8');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Simbol petir menyala di tengah
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(3, -15);
      ctx.lineTo(-6, -1);
      ctx.lineTo(1, -1);
      ctx.lineTo(-4, 14);
      ctx.lineTo(7, -3);
      ctx.lineTo(0, -3);
      ctx.closePath();
      ctx.fill();
    } else {
      // dasar: Layang Kertas minyak khas Nusantara (dua warna cerah + lengkung bambu)
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(21, -4);
      ctx.lineTo(0, 22);
      ctx.lineTo(-21, -4);
      ctx.closePath();
      ctx.fillStyle = p.primary;
      ctx.fill();

      // Panel bawah warna kuning hangat
      ctx.beginPath();
      ctx.moveTo(-21, -4);
      ctx.lineTo(0, 2);
      ctx.lineTo(21, -4);
      ctx.lineTo(0, 22);
      ctx.closePath();
      ctx.fillStyle = p.secondary;
      ctx.fill();

      // Belah tengah krem halus
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(10, -4);
      ctx.lineTo(0, 2);
      ctx.lineTo(-10, -4);
      ctx.closePath();
      ctx.fillStyle = '#fff6e0';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(21, -4);
      ctx.lineTo(0, 22);
      ctx.lineTo(-21, -4);
      ctx.closePath();
      ctx.strokeStyle = p.deep;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Rangka silang bambu (halus di atas kertas)
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(0, 20);
    ctx.moveTo(-19, -4);
    ctx.quadraticCurveTo(0, -9, 19, -4);
    ctx.stroke();

    // Titik ikat tali kama
    ctx.fillStyle = '#fffdf5';
    ctx.beginPath();
    ctx.arc(0, -4, 2.3, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  function drawStringFx(ctx, id, ax, ay, cx, cy, kx, ky, time, opts) {
    const o = opts || {};
    const p = PALETTES[id] || PALETTES.dasar;
    const calm = Boolean(Supis.reducedMotion);
    const tension = o.tension || 0;
    const burst = Boolean(o.burst);

    ctx.save();
    // Garis benang utama
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, kx, ky);
    if (burst) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.2;
    } else if (tension > 72) {
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 2.4;
    } else if (o.pulling) {
      ctx.strokeStyle = p.stringTaut;
      ctx.lineWidth = 2.1;
    } else {
      ctx.strokeStyle = p.string;
      ctx.lineWidth = 1.6;
    }
    ctx.lineCap = 'round';
    ctx.stroke();

    // Efek khusus skin di sepanjang benang (hanya hiasan)
    if (id === 'safir' && !calm) {
      // Kilatan listrik biru merambat sepanjang benang
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const pt = quadPt(ax, ay, cx, cy, kx, ky, f);
        const jitter = i === 0 || i === steps ? 0 : Math.sin(time * 28 + i * 3.7) * (o.pulling ? 5.5 : 3.2);
        const px = pt.x + jitter;
        const py = pt.y + jitter * 0.4;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (id === 'mahkota') {
      // Manik kilau emas mengalir pelan di sepanjang benang
      for (let i = 0; i < 4; i++) {
        const f = ((i * 0.25 + (calm ? 0.15 : time * 0.45)) % 0.85) + 0.08;
        const pt = quadPt(ax, ay, cx, cy, kx, ky, f);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.2, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'perak') {
      // Kilau zamrud halus di benang
      for (let i = 0; i < 3; i++) {
        const f = ((i * 0.33 + (calm ? 0.2 : time * 0.32)) % 0.82) + 0.1;
        const pt = quadPt(ax, ay, cx, cy, kx, ky, f);
        ctx.fillStyle = 'rgba(126, 252, 232, 0.85)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function spawnCutFx(particles, id, x, y, rand) {
    const p = PALETTES[id] || PALETTES.dasar;
    const rng = rand || Math.random;
    const count = Supis.reducedMotion ? 6 : 16;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + rng() * 0.5;
      const spd = 75 + rng() * 145;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 2.4 + rng() * 2.8,
        life: 0.4 + rng() * 0.35,
        maxLife: 0.75,
        color: p.sparks[i % p.sparks.length],
        shape: id === 'safir' ? 'spark' : id === 'mahkota' ? 'diamond' : 'confetti',
        rot: rng() * TAU,
      });
    }
  }

  function preview(ctx, w, h, id, time) {
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.8 : time;
    ctx.save();

    // Langit senja Nusantara berlapis
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (id === 'safir') {
      sky.addColorStop(0, '#16244d');
      sky.addColorStop(0.58, '#2d4b8c');
      sky.addColorStop(1, '#f59e56');
    } else if (id === 'perak') {
      sky.addColorStop(0, '#134e5e');
      sky.addColorStop(0.55, '#4aa3a0');
      sky.addColorStop(1, '#f8c37a');
    } else if (id === 'mahkota') {
      sky.addColorStop(0, '#3b102f');
      sky.addColorStop(0.52, '#a83343');
      sky.addColorStop(1, '#fbbf49');
    } else {
      sky.addColorStop(0, '#2c3d7a');
      sky.addColorStop(0.5, '#d96b38');
      sky.addColorStop(1, '#ffd07a');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Matahari senja lembut
    const sunX = w * 0.74;
    const sunY = h * 0.66;
    const sunR = Math.min(w, h) * 0.18;
    const glow = ctx.createRadialGradient(sunX, sunY, sunR * 0.2, sunX, sunY, sunR * 2.1);
    glow.addColorStop(0, 'rgba(255, 245, 200, 0.9)');
    glow.addColorStop(0.5, 'rgba(255, 196, 102, 0.35)');
    glow.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.1, 0, TAU);
    ctx.fill();

    // Awan sore bergerak perlahan
    const cloudDrift = calm ? 0 : (t * 8) % (w + 60);
    ctx.fillStyle = 'rgba(255, 242, 222, 0.28)';
    for (let i = 0; i < 2; i++) {
      const bx = ((i * w * 0.56 + cloudDrift) % (w + 60)) - 30;
      const by = h * (0.24 + i * 0.16);
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, TAU);
      ctx.arc(bx + 12, by - 4, 16, 0, TAU);
      ctx.arc(bx + 26, by, 12, 0, TAU);
      ctx.fill();
    }

    // Siluet genteng kampung di bagian bawah
    ctx.fillStyle = 'rgba(28, 17, 36, 0.78)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.85);
    ctx.lineTo(w * 0.14, h * 0.77);
    ctx.lineTo(w * 0.28, h * 0.85);
    ctx.lineTo(w * 0.38, h * 0.85);
    ctx.lineTo(w * 0.48, h * 0.78);
    ctx.lineTo(w * 0.62, h * 0.85);
    ctx.lineTo(w * 0.78, h * 0.81);
    ctx.lineTo(w, h * 0.86);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Benang melengkung & layangan terbang
    const ax = w * 0.16;
    const ay = h * 0.94;
    const kx = w * 0.56 + Math.sin(t * 2.1) * (w * 0.05);
    const ky = h * 0.37 + Math.cos(t * 2.6) * (h * 0.04);
    const cx = (ax + kx) * 0.5 + 10;
    const cy = (ay + ky) * 0.5 + 18;

    drawStringFx(ctx, id, ax, ay, cx, cy, kx, ky, t, { pulling: true, tension: 20, burst: false });

    const sc = Math.min(w, h) / 145;
    const ang = -Math.PI * 0.34 + Math.sin(t * 2.1) * 0.14;
    drawKite(ctx, id, kx, ky, ang, sc, t, { pulling: true, burst: false });

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    data[id] = {
      id,
      palette: p,
      drawKite: (ctx, x, y, angle, scale, time, opts) => drawKite(ctx, id, x, y, angle, scale, time, opts),
      drawStringFx: (ctx, ax, ay, cx, cy, kx, ky, time, opts) =>
        drawStringFx(ctx, id, ax, ay, cx, cy, kx, ky, time, opts),
      spawnCutFx: (particles, x, y, rand) => spawnCutFx(particles, id, x, y, rand),
    };
  }

  skins.define('layang-raja', data, preview);
})();
