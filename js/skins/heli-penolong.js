/* Heli Penolong: 4 skin helikopter penyelamat dengan bentuk berbeda untuk arena dan toko. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { skins } = Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    dasar: {
      name: 'Heli Merah',
      body: '#dc2626',
      bodyDark: '#991b1b',
      accent: '#ffffff',
      stripe: '#fecaca',
      cockpit: '#7dd3fc',
      cockpitDark: '#0284c7',
      skid: '#cbd5e1',
      rotor: '#1e293b',
      badge: '#ef4444',
      sparks: ['#fff7ed', '#fca5a5', '#fde047'],
    },
    perak: {
      name: 'Heli Rimba',
      body: '#15803d',
      bodyDark: '#14532d',
      accent: '#bef264',
      stripe: '#4ade80',
      cockpit: '#fde68a',
      cockpitDark: '#ca8a04',
      skid: '#a8a29e',
      rotor: '#1c1917',
      badge: '#84cc16',
      sparks: ['#bbf7d0', '#4ade80', '#fde047'],
    },
    safir: {
      name: 'Heli Malam',
      body: '#1e3a8a',
      bodyDark: '#0f172a',
      accent: '#38bdf8',
      stripe: '#0ea5e9',
      cockpit: '#67e8f9',
      cockpitDark: '#0369a1',
      skid: '#64748b',
      rotor: '#020617',
      badge: '#38bdf8',
      sparks: ['#bae6fd', '#38bdf8', '#e0f2fe'],
    },
    mahkota: {
      name: 'Heli Kerajaan',
      body: '#9f1239',
      bodyDark: '#4c0519',
      accent: '#fbbf24',
      stripe: '#fde047',
      cockpit: '#fef08a',
      cockpitDark: '#d97706',
      skid: '#f59e0b',
      rotor: '#78350f',
      badge: '#facc15',
      sparks: ['#fef9c3', '#fbbf24', '#fb7185'],
    },
  };

  function drawSkinEffectsBack(ctx, id, time, opts) {
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.8 : time;

    if (id === 'safir') {
      // Lampu sorot biru menyapu ke bawah dari hidung heli
      const sweep = calm ? 0.12 : Math.sin(t * 2.4) * 0.28 + 0.12;
      ctx.save();
      ctx.translate(16, 10);
      ctx.rotate(sweep);
      const beam = ctx.createLinearGradient(0, 0, 12, 118);
      beam.addColorStop(0, 'rgba(103, 232, 249, 0.44)');
      beam.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
      beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(-3, 0);
      ctx.lineTo(3, 0);
      ctx.lineTo(36, 118);
      ctx.lineTo(-26, 118);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (id === 'mahkota') {
      // Pita emas panjang berkibar mengikuti ekor helikopter
      ctx.save();
      const segs = 9;
      let px = -40;
      let py = -6;
      for (let i = 1; i <= segs; i++) {
        const f = i / segs;
        const nx = -40 - i * 6.5;
        const ny = -6 + Math.sin(t * 9 - i * 0.85) * (4 + f * 7);
        ctx.strokeStyle = i % 2 === 0 ? '#fde047' : '#f59e0b';
        ctx.lineWidth = Math.max(1.8, (1 - f * 0.55) * 5.2);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        px = nx;
        py = ny;
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 6, py - 3.5);
      ctx.lineTo(px - 3, py);
      ctx.lineTo(px - 6, py + 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (id === 'perak') {
      // Dedaunan rimba berputar beterbangan di bawah hembusan baling
      const leafCount = calm ? 3 : 6;
      const thrustBoost = opts && opts.thrust ? 1.35 : 0.85;
      for (let i = 0; i < leafCount; i++) {
        const phase = (t * 2.1 * thrustBoost + i * 0.43) % 1;
        const ang = t * 5 + i * 1.9;
        const lx = Math.sin(ang) * (16 + phase * 22);
        const ly = 14 + phase * 36;
        const alpha = (1 - phase) * 0.82;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(lx, ly);
        ctx.rotate(ang * 1.4);
        ctx.fillStyle = i % 2 === 0 ? '#4ade80' : '#a3e635';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.8, 2.2, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(4, 0);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawRotor(ctx, id, p, time, opts) {
    const calm = Boolean(Supis.reducedMotion);
    const spinSpeed = opts && opts.thrust ? 38 : 24;
    const phase = calm ? 0.55 : time * spinSpeed;
    const span = 44 + (id === 'perak' ? 6 : 0);
    const bladeW = Math.abs(Math.cos(phase)) * span;
    const bladeW2 = Math.abs(Math.sin(phase)) * span;

    // Tiang rotor utama
    ctx.fillStyle = p.rotor;
    ctx.fillRect(-3, -24, 6, 10);

    // Piringan blur baling ringan
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -23, span, 3.6, 0, 0, TAU);
    ctx.fill();

    // Bilah baling utama
    ctx.strokeStyle = p.rotor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-bladeW, -23);
    ctx.lineTo(bladeW, -23);
    ctx.stroke();

    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-bladeW2 * 0.9, -23);
    ctx.lineTo(bladeW2 * 0.9, -23);
    ctx.stroke();

    // Tutup hub / mahkota untuk skin mahkota
    if (id === 'mahkota') {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7, -23);
      ctx.lineTo(-9, -31);
      ctx.lineTo(-3.5, -27);
      ctx.lineTo(0, -34);
      ctx.lineTo(3.5, -27);
      ctx.lineTo(9, -31);
      ctx.lineTo(7, -23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -26.5, 1.8, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(0, -23, 3.6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = p.rotor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  function drawTailRotor(ctx, x, y, r, p, time) {
    const calm = Boolean(Supis.reducedMotion);
    const a = calm ? 0.7 : time * 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fill();
    ctx.rotate(a);
    ctx.strokeStyle = p.rotor;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.arc(0, 0, 2.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawSkids(ctx, p, wide) {
    const x1 = wide ? -22 : -18;
    const x2 = wide ? 24 : 20;
    ctx.strokeStyle = p.skid;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1 + 6, 11);
    ctx.lineTo(x1 + 3, 21);
    ctx.moveTo(x2 - 8, 11);
    ctx.lineTo(x2 - 5, 21);
    ctx.moveTo(x1, 21);
    ctx.lineTo(x2, 21);
    ctx.quadraticCurveTo(x2 + 6, 21, x2 + 7, 16);
    ctx.stroke();
  }

  function drawHeli(ctx, id, x, y, tilt, facing, scale, time, opts) {
    const o = opts || {};
    const p = PALETTES[id] || PALETTES.dasar;
    const sc = scale || 1;
    const dir = facing < 0 ? -1 : 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt || 0);
    ctx.scale(dir * sc, sc);

    drawSkinEffectsBack(ctx, id, time, o);
    drawSkids(ctx, p, id === 'perak');

    if (id === 'perak') {
      // HELI RIMBA: bodi kargo kokoh hijau-rimba + sirip ekor tinggi + pelindung ekor
      // Ekor kokoh
      ctx.fillStyle = p.bodyDark;
      ctx.beginPath();
      ctx.moveTo(-16, -8);
      ctx.lineTo(-44, -10);
      ctx.lineTo(-47, -21);
      ctx.lineTo(-37, -21);
      ctx.lineTo(-35, -13);
      ctx.lineTo(-16, -2);
      ctx.closePath();
      ctx.fill();

      // Bodi kargo berotot (lebih kotak kuat)
      const grad = ctx.createLinearGradient(0, -16, 0, 14);
      grad.addColorStop(0, '#22c55e');
      grad.addColorStop(0.55, p.body);
      grad.addColorStop(1, p.bodyDark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-22, -12);
      ctx.lineTo(14, -13);
      ctx.lineTo(27, -2);
      ctx.lineTo(25, 11);
      ctx.lineTo(-19, 12);
      ctx.lineTo(-24, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Garis kargo kuning-hijau & jendela samping kargo
      ctx.fillStyle = p.accent;
      ctx.fillRect(-19, 2, 36, 4.2);
      ctx.fillStyle = '#052e16';
      ctx.fillRect(-13, -7, 10, 7);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-11.5, -5.5, 7, 4);

      // Kokpit besar miring
      ctx.fillStyle = p.cockpit;
      ctx.beginPath();
      ctx.moveTo(4, -10);
      ctx.lineTo(14, -10);
      ctx.lineTo(24, -1);
      ctx.lineTo(4, -1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Baling ekor dengan cincin pelindung
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-42, -13, 8.5, 0, TAU);
      ctx.stroke();
      drawTailRotor(ctx, -42, -13, 6.8, p, time);
    } else if (id === 'safir') {
      // HELI MALAM: bentuk taktis ramping sudut tajam + sirip sayap samping + lampu sorot
      // Ekor tajam
      ctx.fillStyle = p.bodyDark;
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.lineTo(-46, -9);
      ctx.lineTo(-50, -21);
      ctx.lineTo(-41, -18);
      ctx.lineTo(-37, -11);
      ctx.lineTo(-14, 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Bodi stealth bersudut tajam
      const grad = ctx.createLinearGradient(-20, -14, 28, 12);
      grad.addColorStop(0, '#2563eb');
      grad.addColorStop(0.55, p.body);
      grad.addColorStop(1, p.bodyDark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-20, -9);
      ctx.lineTo(6, -14);
      ctx.lineTo(31, 3);
      ctx.lineTo(20, 11);
      ctx.lineTo(-18, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Garis neon sian sepanjang badan
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(22, 4);
      ctx.stroke();

      // Kaca kokpit tajam berpendar sian
      ctx.fillStyle = p.cockpit;
      ctx.beginPath();
      ctx.moveTo(2, -11);
      ctx.lineTo(25, 1.5);
      ctx.lineTo(4, 1.5);
      ctx.closePath();
      ctx.fill();

      // Lampu sorot kecil di dagu heli
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(17, 9, 3.2, 0, TAU);
      ctx.fill();

      drawTailRotor(ctx, -45, -13, 7, p, time);
    } else if (id === 'mahkota') {
      // HELI KERAJAAN: bodi elegan melengkung marun-emas + bingkai emas + sirip megah
      ctx.fillStyle = p.bodyDark;
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-43, -9);
      ctx.lineTo(-47, -22);
      ctx.lineTo(-37, -19);
      ctx.lineTo(-34, -10);
      ctx.lineTo(-14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Bodi melengkung megah
      const grad = ctx.createLinearGradient(0, -16, 0, 14);
      grad.addColorStop(0, '#e11d48');
      grad.addColorStop(0.55, p.body);
      grad.addColorStop(1, p.bodyDark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-21, 0);
      ctx.quadraticCurveTo(-18, -15, 6, -14);
      ctx.quadraticCurveTo(28, -12, 28, 3);
      ctx.quadraticCurveTo(26, 13, 6, 13);
      ctx.lineTo(-14, 12);
      ctx.quadraticCurveTo(-22, 10, -21, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Pita lengkung emas & permata di lambung
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-17, 4);
      ctx.quadraticCurveTo(4, 9, 24, 4);
      ctx.stroke();

      // Kokpit emas terang
      ctx.fillStyle = p.cockpit;
      ctx.beginPath();
      ctx.moveTo(4, -11);
      ctx.quadraticCurveTo(20, -10, 23, 0);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Lambang bintang emas di samping
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-7, -2, 4.2, 0, TAU);
      ctx.fill();

      drawTailRotor(ctx, -42, -13, 7.2, p, time);
    } else {
      // DASAR: Heli Merah Penyelamat klasik merah-putih dengan palang penyelamat
      // Ekor
      ctx.fillStyle = p.body;
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-42, -9);
      ctx.lineTo(-45, -20);
      ctx.lineTo(-37, -20);
      ctx.lineTo(-34, -10);
      ctx.lineTo(-14, 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Bodi melengkung penyelamat
      const grad = ctx.createLinearGradient(0, -15, 0, 14);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(0.6, p.body);
      grad.addColorStop(1, p.bodyDark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.quadraticCurveTo(-18, -14, 4, -14);
      ctx.quadraticCurveTo(26, -12, 26, 2);
      ctx.quadraticCurveTo(25, 13, 4, 13);
      ctx.lineTo(-13, 12);
      ctx.quadraticCurveTo(-20, 10, -20, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Garis putih penyelamat
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-17, 3, 39, 4);

      // Lambang palang penyelamat di pintu kabin
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-6, -3, 5.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-7.4, -6.5, 2.8, 7);
      ctx.fillRect(-9.5, -4.4, 7, 2.8);

      // Kokpit kaca biru cerah dengan kilap putih
      const glass = ctx.createLinearGradient(4, -12, 22, 2);
      glass.addColorStop(0, '#bae6fd');
      glass.addColorStop(1, p.cockpitDark);
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.moveTo(4, -11);
      ctx.quadraticCurveTo(19, -10, 22, 0);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(8, -8);
      ctx.lineTo(15, -5);
      ctx.stroke();

      drawTailRotor(ctx, -41, -13, 7, p, time);
    }

    // Indikator penumpang di kaca/bawah badan bila sedang membawa warga
    const onboard = o.onboard || 0;
    for (let i = 0; i < onboard; i++) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(-2 + i * 6, 8, 2.4, 0, TAU);
      ctx.fill();
    }

    drawRotor(ctx, id, p, time, o);
    ctx.restore();
  }

  function spawnFx(particles, id, x, y, rand) {
    const p = PALETTES[id] || PALETTES.dasar;
    const rng = rand || Math.random;
    const count = Supis.reducedMotion ? 5 : 14;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU + rng() * 0.4;
      const spd = 60 + rng() * 120;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        r: 2.4 + rng() * 2.6,
        life: 0.4 + rng() * 0.35,
        maxLife: 0.75,
        color: p.sparks[i % p.sparks.length],
        kind: id === 'perak' ? 'leaf' : 'spark',
      });
    }
  }

  function preview(ctx, w, h, id, time) {
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.9 : time;
    ctx.save();

    // Latar langit sesuai karakter skin
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (id === 'safir') {
      sky.addColorStop(0, '#09112b');
      sky.addColorStop(0.65, '#1e3a8a');
      sky.addColorStop(1, '#312e81');
    } else if (id === 'perak') {
      sky.addColorStop(0, '#14532d');
      sky.addColorStop(0.55, '#3b8c6e');
      sky.addColorStop(1, '#fde68a');
    } else if (id === 'mahkota') {
      sky.addColorStop(0, '#3b0724');
      sky.addColorStop(0.55, '#9d174d');
      sky.addColorStop(1, '#fbbf24');
    } else {
      sky.addColorStop(0, '#1d4e73');
      sky.addColorStop(0.55, '#60a5c8');
      sky.addColorStop(1, '#fed7aa');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Awan / siluet gunung di kejauhan
    ctx.fillStyle = id === 'safir' ? 'rgba(15, 23, 42, 0.72)' : 'rgba(20, 34, 52, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.76);
    ctx.lineTo(w * 0.24, h * 0.62);
    ctx.lineTo(w * 0.48, h * 0.78);
    ctx.lineTo(w * 0.76, h * 0.58);
    ctx.lineTo(w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Landasan H kecil di kanan bawah
    ctx.fillStyle = '#334155';
    ctx.fillRect(w * 0.64, h * 0.84, w * 0.3, h * 0.16);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(w * 0.66, h * 0.84, w * 0.26, 3);

    // Awan bergerak lembut
    const drift = calm ? 0 : (t * 14) % (w + 60);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    const cx = ((w * 0.25 + drift) % (w + 60)) - 30;
    ctx.beginPath();
    ctx.arc(cx, h * 0.22, 11, 0, TAU);
    ctx.arc(cx + 12, h * 0.19, 14, 0, TAU);
    ctx.arc(cx + 25, h * 0.22, 10, 0, TAU);
    ctx.fill();

    // Helikopter melayang
    const bob = calm ? 0 : Math.sin(t * 3.1) * 4.5;
    const tilt = calm ? 0.06 : Math.sin(t * 1.9) * 0.09 + 0.05;
    const sc = Math.min(w / 145, h / 108);
    drawHeli(ctx, id, w * 0.52, h * 0.48 + bob, tilt, 1, sc, t, { thrust: true, onboard: 1 });

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    data[id] = {
      id,
      palette: p,
      drawHeli: (ctx, x, y, tilt, facing, scale, time, opts) =>
        drawHeli(ctx, id, x, y, tilt, facing, scale, time, opts),
      spawnFx: (particles, x, y, rand) => spawnFx(particles, id, x, y, rand),
    };
  }

  skins.define('heli-penolong', data, preview);
})();
