/* Pancing Juara: 4 skin joran dan efek air untuk arena serta etalase toko. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { skins } = Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    dasar: {
      name: 'Joran Bambu',
      rodMain: '#c98a3b',
      rodShade: '#8a551c',
      rodAccent: '#f4d38c',
      grip: '#4a2b16',
      reel: '#d9d2c5',
      line: '#f5fbff',
      lineTaut: '#ffe082',
      bobberTop: '#ef4444',
      bobberBot: '#fffdf7',
      sparks: ['#e0f7ff', '#ffffff', '#93e5ff'],
    },
    perak: {
      name: 'Joran Koral',
      rodMain: '#ff7d95',
      rodShade: '#c43e63',
      rodAccent: '#fff1f5',
      grip: '#155e75',
      reel: '#a5f3fc',
      line: '#d8fbff',
      lineTaut: '#7efce8',
      bobberTop: '#ff6b8b',
      bobberBot: '#ecfeff',
      sparks: ['#7efce8', '#fda4af', '#fef08a'],
    },
    safir: {
      name: 'Joran Petir',
      rodMain: '#38bdf8',
      rodShade: '#1d4ed8',
      rodAccent: '#fef08a',
      grip: '#0f172a',
      reel: '#60a5fa',
      line: '#bae6fd',
      lineTaut: '#fef08a',
      bobberTop: '#2563eb',
      bobberBot: '#fef08a',
      sparks: ['#38bdf8', '#fef08a', '#e0f2fe'],
    },
    mahkota: {
      name: 'Joran Samudra',
      rodMain: '#f59e0b',
      rodShade: '#92400e',
      rodAccent: '#fef3c7',
      grip: '#1e3a8a',
      reel: '#fde047',
      line: '#fef08a',
      lineTaut: '#fbbf24',
      bobberTop: '#f59e0b',
      bobberBot: '#fef9c3',
      sparks: ['#fef08a', '#fbbf24', '#38bdf8'],
    },
  };

  function quadPt(ax, ay, cx, cy, bx, by, t) {
    const u = 1 - t;
    return {
      x: u * u * ax + 2 * u * t * cx + t * t * bx,
      y: u * u * ay + 2 * u * t * cy + t * t * by,
    };
  }

  function quadTan(ax, ay, cx, cy, bx, by, t) {
    const u = 1 - t;
    return {
      x: 2 * u * (cx - ax) + 2 * t * (bx - cx),
      y: 2 * u * (cy - ay) + 2 * t * (by - cy),
    };
  }

  /** Gambar joran melengkung dari pangkal (bx, by) ke ujung (tx, ty) lewat titik kontrol (cx, cy). */
  function drawRod(ctx, id, bx, by, cx, cy, tx, ty, time, opts) {
    const p = PALETTES[id] || PALETTES.dasar;
    const o = opts || {};
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.5 : time;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Bayangan halus joran
    ctx.strokeStyle = 'rgba(7, 22, 34, 0.32)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(bx + 3, by + 4);
    ctx.quadraticCurveTo(cx + 3, cy + 4, tx + 2, ty + 3);
    ctx.stroke();

    // Batang joran meruncing dalam beberapa segmen
    const segs = 10;
    for (let i = 0; i < segs; i++) {
      const f0 = i / segs;
      const f1 = (i + 1) / segs;
      const p0 = quadPt(bx, by, cx, cy, tx, ty, f0);
      const p1 = quadPt(bx, by, cx, cy, tx, ty, f1);
      const w = 9.5 * (1 - f0 * 0.72);

      // Lapisan gelap luar
      ctx.strokeStyle = p.rodShade;
      ctx.lineWidth = w + 2.2;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Lapisan isi utama
      ctx.strokeStyle = i < 2 ? p.grip : p.rodMain;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      // Sorotan atas batang
      if (i >= 2) {
        ctx.strokeStyle = p.rodAccent;
        ctx.lineWidth = Math.max(1.2, w * 0.24);
        ctx.beginPath();
        ctx.moveTo(p0.x - 1, p0.y - 1);
        ctx.lineTo(p1.x - 1, p1.y - 1);
        ctx.stroke();
      }
    }

    // Detail bentuk khas tiap skin
    if (id === 'dasar') {
      // Ruas bambu alami di beberapa titik
      for (const f of [0.32, 0.56, 0.78]) {
        const pt = quadPt(bx, by, cx, cy, tx, ty, f);
        const tan = quadTan(bx, by, cx, cy, tx, ty, f);
        const len = Math.hypot(tan.x, tan.y) || 1;
        const nx = -tan.y / len;
        const ny = tan.x / len;
        const r = 4.6 * (1 - f * 0.55);
        ctx.strokeStyle = '#5c3310';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pt.x - nx * r, pt.y - ny * r);
        ctx.lineTo(pt.x + nx * r, pt.y + ny * r);
        ctx.stroke();
      }
    } else if (id === 'perak') {
      // Cabang karang mutiara + bintik mutiara berkilau di batang joran
      for (const [f, side, len] of [[0.38, -1, 13], [0.58, 1, 11], [0.76, -1, 9]]) {
        const pt = quadPt(bx, by, cx, cy, tx, ty, f);
        const tan = quadTan(bx, by, cx, cy, tx, ty, f);
        const d = Math.hypot(tan.x, tan.y) || 1;
        const nx = (-tan.y / d) * side;
        const ny = (tan.x / d) * side;
        const tipX = pt.x + nx * len + (tan.x / d) * 5;
        const tipY = pt.y + ny * len + (tan.y / d) * 5;
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.quadraticCurveTo(pt.x + nx * (len * 0.7), pt.y + ny * (len * 0.7), tipX, tipY);
        ctx.stroke();
        ctx.fillStyle = '#fff5f7';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 2.7, 0, TAU);
        ctx.fill();
      }
      // Mutiara berkilau di pangkal gagang
      const mp = quadPt(bx, by, cx, cy, tx, ty, 0.25);
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, 4.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (id === 'safir') {
      // Duri kristal petir & ujung tombak listrik
      for (const [f, side] of [[0.36, -1], [0.54, 1], [0.72, -1]]) {
        const pt = quadPt(bx, by, cx, cy, tx, ty, f);
        const tan = quadTan(bx, by, cx, cy, tx, ty, f);
        const d = Math.hypot(tan.x, tan.y) || 1;
        const nx = (-tan.y / d) * side;
        const ny = (tan.x / d) * side;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(pt.x - (tan.x / d) * 4, pt.y - (tan.y / d) * 4);
        ctx.lineTo(pt.x + nx * 10 + (tan.x / d) * 6, pt.y + ny * 10 + (tan.y / d) * 6);
        ctx.lineTo(pt.x + (tan.x / d) * 5, pt.y + (tan.y / d) * 5);
        ctx.closePath();
        ctx.fill();
      }
      // Tombak petir di ujung joran
      const tan = quadTan(bx, by, cx, cy, tx, ty, 1);
      const ang = Math.atan2(tan.y, tan.x);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-2, -5.5);
      ctx.lineTo(1, 0);
      ctx.lineTo(-2, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (id === 'mahkota') {
      // Cincin emas & ujung trisula kerajaan Samudra
      for (const f of [0.3, 0.55, 0.78]) {
        const pt = quadPt(bx, by, cx, cy, tx, ty, f);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.2 * (1 - f * 0.4), 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      // Trisula emas di ujung joran
      const tan = quadTan(bx, by, cx, cy, tx, ty, 1);
      const ang = Math.atan2(tan.y, tan.x);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(4, -7, 10, -6);
      ctx.moveTo(2, 0);
      ctx.quadraticCurveTo(4, 7, 10, 6);
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(2, 0, 2.8, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Reel gulungan di bagian bawah joran
    const rp = quadPt(bx, by, cx, cy, tx, ty, 0.22);
    const spin = o.reeling && !calm ? t * 14 : 0;
    ctx.save();
    ctx.translate(rp.x + 8, rp.y + 4);
    ctx.fillStyle = p.reel;
    ctx.strokeStyle = p.rodShade;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.grip;
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, TAU);
    ctx.fill();
    // Engkol reel berputar saat menggulung
    ctx.strokeStyle = p.rodAccent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(spin) * 10, Math.sin(spin) * 10);
    ctx.stroke();
    ctx.fillStyle = p.bobberTop;
    ctx.beginPath();
    ctx.arc(Math.cos(spin) * 10, Math.sin(spin) * 10, 2.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  /** Gambar senar dari ujung joran (tx, ty) ke pelampung/ikan (fx, fy). */
  function drawLine(ctx, id, tx, ty, fx, fy, tension, time, opts) {
    const p = PALETTES[id] || PALETTES.dasar;
    const o = opts || {};
    const calm = Boolean(Supis.reducedMotion);
    const taut = Math.max(0, Math.min(1, tension / 100));
    const sag = (1 - taut) * (o.inFlight ? 14 : 36);
    const mx = (tx + fx) * 0.5;
    const my = (ty + fy) * 0.5 + sag;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(mx, my, fx, fy);

    if (tension >= 76) {
      ctx.strokeStyle = '#ff5252';
      ctx.lineWidth = 2.5;
    } else if (tension >= 44) {
      ctx.strokeStyle = p.lineTaut;
      ctx.lineWidth = 2.1;
    } else {
      ctx.strokeStyle = p.line;
      ctx.lineWidth = 1.6;
    }
    ctx.stroke();

    // Efek khusus skin: Joran Petir -> senar berkilat zigzag listrik saat menegang!
    if (id === 'safir' && (tension >= 26 || o.preview)) {
      const intensity = o.preview ? 0.85 : Math.min(1, (tension - 20) / 60);
      ctx.strokeStyle = tension >= 74 ? '#fef08a' : 'rgba(103, 232, 249, 0.95)';
      ctx.lineWidth = 1.7 + intensity * 1.1;
      ctx.beginPath();
      const steps = 11;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const pt = quadPt(tx, ty, mx, my, fx, fy, f);
        const amp = i === 0 || i === steps ? 0 : (calm ? 3.2 : 3.5 + intensity * 5.5) * Math.sin((calm ? 1.3 : time * 30) + i * 2.9);
        const px = pt.x + amp;
        const py = pt.y + amp * 0.35;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (id === 'mahkota' && (tension >= 22 || o.preview)) {
      // Manik kilau emas mengalir di senar Samudra
      for (let i = 0; i < 4; i++) {
        const f = ((i * 0.25 + (calm ? 0.1 : time * 0.6)) % 0.86) + 0.07;
        const pt = quadPt(tx, ty, mx, my, fx, fy, f);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.3, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /** Gambar pelampung + efek hiasan (Koral: gelembung & ikan-ikan hias mungil mengiringi!). */
  function drawBobber(ctx, id, x, y, time, opts) {
    const p = PALETTES[id] || PALETTES.dasar;
    const o = opts || {};
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.6 : time;
    const dip = o.dip || 0;

    ctx.save();
    ctx.translate(x, y + dip);

    // Efek skin Koral: gelembung & 2 ikan hias mungil mengiringi pelampung
    if (id === 'perak') {
      for (let i = 0; i < 3; i++) {
        const phase = (t * 1.2 + i * 0.34) % 1;
        const bx = Math.sin(t * 2.4 + i * 2.1) * 14 + (i - 1) * 8;
        const by = 10 - phase * 24;
        ctx.strokeStyle = 'rgba(186, 250, 255, ' + (0.85 - phase * 0.7).toFixed(2) + ')';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + (i % 2) * 1.1, 0, TAU);
        ctx.stroke();
      }
      // Dua ikan koral mungil berputar lembut di sekitar pelampung
      for (let k = 0; k < 2; k++) {
        const a = t * (k === 0 ? 1.8 : -1.5) + k * 3.1;
        const fx = Math.cos(a) * (20 + k * 5);
        const fy = 6 + Math.sin(a) * 6;
        const dir = Math.sin(a) > 0 ? -1 : 1;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(dir, 1);
        ctx.fillStyle = k === 0 ? '#fb7185' : '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-8, -3);
        ctx.lineTo(-8, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Batang antena atas pelampung
    ctx.strokeStyle = p.rodAccent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -4);
    ctx.stroke();

    // Badan pelampung sesuai skin
    if (id === 'mahkota') {
      // Permata emas bermahkota kecil
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, TAU);
      ctx.fill();
    } else if (id === 'safir') {
      // Kumparan listrik biru-kuning
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, -Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -14, 2.8, 0, TAU);
      ctx.fill();
    } else if (id === 'perak') {
      // Pelampung mutiara koral
      ctx.fillStyle = '#fff5f7';
      ctx.beginPath();
      ctx.arc(0, 0, 7.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(0, 0, 7.4, Math.PI, TAU);
      ctx.fill();
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 7.4, 0, TAU);
      ctx.stroke();
    } else {
      // Pelampung gabus merah-putih klasik
      ctx.fillStyle = p.bobberBot;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = p.bobberTop;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, Math.PI, TAU);
      ctx.fill();
      ctx.strokeStyle = '#3b1c0a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, TAU);
      ctx.stroke();
    }

    ctx.restore();
  }

  /** Percikan efek khusus saat ikan terangkat (terutama ombak emas megah pada skin mahkota!). */
  function spawnCatchFx(particles, id, x, y, rand) {
    const p = PALETTES[id] || PALETTES.dasar;
    const rng = rand || Math.random;
    const calm = Boolean(Supis.reducedMotion);
    const count = calm ? 6 : id === 'mahkota' ? 24 : 16;

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.92 + (i / Math.max(1, count - 1)) * Math.PI * 0.84 + (rng() - 0.5) * 0.2;
      const spd = (id === 'mahkota' ? 115 : 85) + rng() * 135;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        r: (id === 'mahkota' ? 3.2 : 2.5) + rng() * 2.8,
        life: 0.45 + rng() * 0.45,
        maxLife: 0.9,
        color: p.sparks[i % p.sparks.length],
        kind: id === 'mahkota' ? 'goldwave' : id === 'safir' ? 'spark' : id === 'perak' ? 'bubble' : 'drop',
      });
    }
  }

  /** Pratinjau skin untuk etalase toko (w x h, aman saat reducedMotion, tanpa state luar). */
  function preview(ctx, w, h, id, time) {
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.7 : time;
    const horizon = h * 0.46;

    ctx.save();

    // Langit gradasi sesuai tema skin
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    if (id === 'safir') {
      sky.addColorStop(0, '#0c1c3e');
      sky.addColorStop(0.65, '#1d4b82');
      sky.addColorStop(1, '#58b4e3');
    } else if (id === 'perak') {
      sky.addColorStop(0, '#135e70');
      sky.addColorStop(0.6, '#48b8b8');
      sky.addColorStop(1, '#ffd2a6');
    } else if (id === 'mahkota') {
      sky.addColorStop(0, '#1c1545');
      sky.addColorStop(0.55, '#6b2d6c');
      sky.addColorStop(1, '#f8b959');
    } else {
      sky.addColorStop(0, '#2a6f9e');
      sky.addColorStop(0.6, '#7bc5df');
      sky.addColorStop(1, '#ffe3a3');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizon);

    // Matahari/bulan lembut
    const sx = w * 0.72;
    const sy = horizon * 0.56;
    const sr = Math.min(w, h) * 0.14;
    const sunG = ctx.createRadialGradient(sx, sy, sr * 0.15, sx, sy, sr * 2.2);
    sunG.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
    sunG.addColorStop(0.5, 'rgba(255, 215, 130, 0.35)');
    sunG.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 2.2, 0, TAU);
    ctx.fill();

    // Siluet bukit kejauhan
    ctx.fillStyle = 'rgba(14, 42, 58, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.quadraticCurveTo(w * 0.22, horizon - h * 0.14, w * 0.48, horizon);
    ctx.quadraticCurveTo(w * 0.74, horizon - h * 0.12, w, horizon);
    ctx.closePath();
    ctx.fill();

    // Permukaan & kedalaman air
    const water = ctx.createLinearGradient(0, horizon, 0, h);
    if (id === 'mahkota') {
      water.addColorStop(0, '#264b7a');
      water.addColorStop(0.45, '#14335c');
      water.addColorStop(1, '#081b36');
    } else if (id === 'safir') {
      water.addColorStop(0, '#164570');
      water.addColorStop(1, '#071b36');
    } else if (id === 'perak') {
      water.addColorStop(0, '#1a7c8a');
      water.addColorStop(1, '#0a3a4a');
    } else {
      water.addColorStop(0, '#2480a0');
      water.addColorStop(1, '#0b3c54');
    }
    ctx.fillStyle = water;
    ctx.fillRect(0, horizon, w, h - horizon);

    // Pantulan cahaya di air bergoyang lembut
    for (let i = 0; i < 6; i++) {
      const ry = horizon + 6 + i * ((h - horizon) * 0.13);
      const rw = (28 - i * 2.5) + Math.sin(t * 3 + i) * 5;
      const rx = sx + Math.sin(t * 2.2 + i * 1.1) * 4;
      ctx.fillStyle = 'rgba(255, 238, 175, ' + (0.42 - i * 0.05).toFixed(2) + ')';
      ctx.fillRect(rx - rw * 0.5, ry, rw, 2.2);
    }

    // Riak melingkar di sekitar pelampung
    const bx = w * 0.67;
    const by = horizon + (h - horizon) * 0.44 + Math.sin(t * 3.1) * 2.5;
    for (let k = 0; k < 2; k++) {
      const prog = (t * 0.55 + k * 0.5) % 1;
      ctx.strokeStyle = id === 'mahkota'
        ? 'rgba(253, 224, 71, ' + (0.75 * (1 - prog)).toFixed(2) + ')'
        : 'rgba(224, 247, 255, ' + (0.65 * (1 - prog)).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(bx, by + 3, 8 + prog * 24, 3 + prog * 8, 0, 0, TAU);
      ctx.stroke();
    }

    // Ombak emas melengkung khusus preview mahkota
    if (id === 'mahkota') {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(bx, by + 2, 18 + Math.sin(t * 2.6) * 2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }

    // Joran melengkung + senar + pelampung
    const rodBaseX = w * 0.1;
    const rodBaseY = h * 1.02;
    const rodTipX = w * 0.46;
    const rodTipY = h * 0.24 + Math.sin(t * 2.4) * 3;
    const rodCtrlX = w * 0.22;
    const rodCtrlY = h * 0.44;

    drawLine(ctx, id, rodTipX, rodTipY, bx, by - 4, id === 'safir' ? 58 : 34, t, { preview: true });
    drawBobber(ctx, id, bx, by, t, {});
    drawRod(ctx, id, rodBaseX, rodBaseY, rodCtrlX, rodCtrlY, rodTipX, rodTipY, t, { reeling: true });

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    data[id] = {
      id,
      palette: p,
      drawRod: (ctx, bx, by, cx, cy, tx, ty, time, opts) => drawRod(ctx, id, bx, by, cx, cy, tx, ty, time, opts),
      drawLine: (ctx, tx, ty, fx, fy, tension, time, opts) => drawLine(ctx, id, tx, ty, fx, fy, tension, time, opts),
      drawBobber: (ctx, x, y, time, opts) => drawBobber(ctx, id, x, y, time, opts),
      spawnCatchFx: (particles, x, y, rand) => spawnCatchFx(particles, id, x, y, rand),
    };
  }

  skins.define('pancing-juara', data, preview);
})();
