/* Irama Kilat: 4 skin panggung musik untuk arena permainan dan etalase toko. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { skins } = Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    dasar: {
      name: 'Panggung Kayu',
      bgTop: '#24140e',
      bgMid: '#3b2014',
      bgBot: '#1b0f0a',
      trackTop: '#2a1811',
      trackBot: '#1c0f0a',
      border: '#d9984a',
      borderGlow: '#ffcf70',
      spotA: 'rgba(255, 196, 92, 0.24)',
      spotB: 'rgba(255, 136, 72, 0.2)',
      hitLine: '#ffd26b',
      eqA: '#ff9d3b',
      eqB: '#ffe07d',
      lanes: ['#ff5c7c', '#38d9f5', '#ffc947', '#6be88b'],
      sparks: ['#ffe8a3', '#ffb347', '#ff6e54'],
    },
    perak: {
      name: 'Panggung Laser',
      bgTop: '#0b0a1f',
      bgMid: '#18103c',
      bgBot: '#090717',
      trackTop: '#130e2e',
      trackBot: '#0a071d',
      border: '#38e8ff',
      borderGlow: '#ff4fd8',
      spotA: 'rgba(56, 232, 255, 0.28)',
      spotB: 'rgba(255, 79, 216, 0.26)',
      hitLine: '#5cf4ff',
      eqA: '#ff4fd8',
      eqB: '#38e8ff',
      lanes: ['#ff3d9a', '#26e8ff', '#ffe14d', '#a66bff'],
      sparks: ['#5cf4ff', '#ff66d9', '#fff4a3'],
    },
    safir: {
      name: 'Panggung Hujan',
      bgTop: '#07142b',
      bgMid: '#0e2854',
      bgBot: '#061124',
      trackTop: '#0c2044',
      trackBot: '#07132a',
      border: '#60b8ff',
      borderGlow: '#a8e6ff',
      spotA: 'rgba(84, 186, 255, 0.25)',
      spotB: 'rgba(128, 226, 255, 0.2)',
      hitLine: '#8ce6ff',
      eqA: '#3b82f6',
      eqB: '#7ef3ff',
      lanes: ['#5ca8ff', '#38f0e8', '#a3c9ff', '#7d7aff'],
      sparks: ['#b8f3ff', '#60c8ff', '#e0f7ff'],
    },
    mahkota: {
      name: 'Panggung Raja',
      bgTop: '#240819',
      bgMid: '#45102d',
      bgBot: '#1b0612',
      trackTop: '#2e0b1f',
      trackBot: '#1a0611',
      border: '#f6c445',
      borderGlow: '#fff1a8',
      spotA: 'rgba(255, 212, 92, 0.28)',
      spotB: 'rgba(235, 72, 118, 0.24)',
      hitLine: '#ffe073',
      eqA: '#ff5277',
      eqB: '#ffd859',
      lanes: ['#ff4f73', '#ffd24c', '#ff8c42', '#d48cff'],
      sparks: ['#fff4b3', '#ffd24c', '#ff7597'],
    },
  };

  function drawWoodBackdrop(ctx, w, h, p, time, beatPulse, calm) {
    // Papan kayu panggung dengan lampu sorot hangat kuning-oranye
    ctx.fillStyle = 'rgba(130, 74, 34, 0.16)';
    for (let y = 76; y < h; y += 26) {
      ctx.fillRect(0, y, w, 2);
    }
    const sway = calm ? 0 : Math.sin(time * 1.4) * (w * 0.08);
    const pulse = calm ? 0.18 : 0.16 + beatPulse * 0.18;
    const spots = [
      { ox: w * 0.18, tx: w * 0.36 + sway, col: 'rgba(255, 206, 102,' + pulse.toFixed(3) + ')' },
      { ox: w * 0.82, tx: w * 0.64 - sway, col: 'rgba(255, 146, 76,' + (pulse * 0.9).toFixed(3) + ')' },
    ];
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      ctx.fillStyle = s.col;
      ctx.beginPath();
      ctx.moveTo(s.ox, 54);
      ctx.lineTo(s.tx - w * 0.16, h * 0.82);
      ctx.lineTo(s.tx + w * 0.16, h * 0.82);
      ctx.closePath();
      ctx.fill();
    }
    // Untaian lampu panggung hangat di bagian atas
    for (let i = 0; i < 9; i++) {
      const lx = w * (0.08 + i * 0.105);
      const ly = 72 + Math.sin((i / 8) * Math.PI) * 10;
      const glow = 0.65 + (calm ? 0.15 : 0.35 * Math.sin(time * 5 + i));
      ctx.fillStyle = 'rgba(255, 224, 128,' + glow.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.6 + (calm ? 0 : beatPulse * 1.4), 0, TAU);
      ctx.fill();
    }
  }

  function drawLaserBackdrop(ctx, w, h, p, time, beatPulse, overdrive, calm) {
    // Sinar laser menyapu mengikuti ketukan BPM
    const count = overdrive ? 6 : 4;
    const baseAlpha = calm ? 0.18 : 0.18 + beatPulse * 0.26 + (overdrive ? 0.1 : 0);
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0;
      const ox = left ? w * (0.08 + (i * 0.06)) : w * (0.92 - (i * 0.06));
      const oy = 62;
      const phase = calm ? i * 0.85 : time * (1.7 + i * 0.35) + i * 1.3;
      const targetX = w * 0.5 + Math.sin(phase) * (w * 0.44);
      const color = i % 2 === 0
        ? 'rgba(56, 232, 255,' + baseAlpha.toFixed(3) + ')'
        : 'rgba(255, 79, 216,' + baseAlpha.toFixed(3) + ')';

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(targetX - 18, h * 0.88);
      ctx.lineTo(targetX + 18, h * 0.88);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = i % 2 === 0 ? 'rgba(160, 250, 255, 0.72)' : 'rgba(255, 170, 238, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(targetX, h * 0.88);
      ctx.stroke();
    }
  }

  function drawRainBackdrop(ctx, w, h, p, time, beatPulse, calm) {
    // Tetes cahaya biru turun halus di latar panggung malam safir
    const drops = calm ? 12 : 24;
    ctx.strokeStyle = 'rgba(130, 224, 255, 0.42)';
    ctx.lineCap = 'round';
    for (let i = 0; i < drops; i++) {
      const seed = (i * 97 + 19) % 100;
      const rx = ((seed / 100) * w + (calm ? 0 : Math.sin(i + time * 0.4) * 6)) % w;
      const speed = 135 + (i % 5) * 34;
      const ry = calm ? ((i * 53) % (h - 90)) + 70 : ((i * 53 + time * speed) % (h - 70)) + 60;
      const len = 12 + (i % 4) * 5 + (calm ? 0 : beatPulse * 6);
      ctx.lineWidth = i % 3 === 0 ? 2.1 : 1.3;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 2, ry + len);
      ctx.stroke();
    }
    // Riak cahaya di bagian atas panggung
    const ringR = 14 + (calm ? 10 : ((time * 38) % 44));
    ctx.strokeStyle = 'rgba(140, 230, 255,' + (calm ? 0.18 : Math.max(0.05, 0.32 - ringR / 160)).toFixed(2) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, 134, ringR * 1.9, ringR * 0.45, 0, 0, TAU);
    ctx.stroke();
  }

  function drawRoyalBackdrop(ctx, w, h, p, time, beatPulse, combo, overdrive, calm) {
    // Tirai beludru & sinar emas megah + kembang api emas saat kombo tinggi
    const rayCount = 8;
    const cx = w * 0.5;
    const cy = 132;
    const spin = calm ? 0.2 : time * 0.25;
    const alpha = calm ? 0.1 : 0.1 + beatPulse * 0.14 + (overdrive ? 0.08 : 0);
    ctx.fillStyle = 'rgba(255, 212, 92,' + alpha.toFixed(3) + ')';
    for (let i = 0; i < rayCount; i++) {
      const a0 = spin + (i / rayCount) * TAU;
      const a1 = a0 + 0.15;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * w, cy + Math.sin(a0) * h);
      ctx.lineTo(cx + Math.cos(a1) * w, cy + Math.sin(a1) * h);
      ctx.closePath();
      ctx.fill();
    }
    // Mahkota emas kecil di puncak panggung
    const mx = w * 0.5;
    const my = 84;
    ctx.fillStyle = '#ffd859';
    ctx.strokeStyle = '#6e3200';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mx - 16, my + 8);
    ctx.lineTo(mx - 19, my - 4);
    ctx.lineTo(mx - 8, my + 2);
    ctx.lineTo(mx, my - 9);
    ctx.lineTo(mx + 8, my + 2);
    ctx.lineTo(mx + 19, my - 4);
    ctx.lineTo(mx + 16, my + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mekar kembang api emas di latar saat kombo >= 8 atau overdrive (atau di preview)
    if ((combo >= 8 || overdrive) && !calm) {
      for (let b = 0; b < 2; b++) {
        const phase = (time * 0.9 + b * 0.5) % 1;
        const fx = b === 0 ? w * 0.2 : w * 0.8;
        const fy = 112 + b * 24;
        const rad = 10 + phase * 34;
        const fade = Math.max(0, 1 - phase);
        ctx.strokeStyle = 'rgba(255, 224, 112,' + (fade * 0.85).toFixed(2) + ')';
        ctx.lineWidth = 2;
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * TAU + b * 0.3;
          ctx.beginPath();
          ctx.moveTo(fx + Math.cos(ang) * rad * 0.45, fy + Math.sin(ang) * rad * 0.45);
          ctx.lineTo(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad);
          ctx.stroke();
        }
      }
    }
  }

  function drawStage(ctx, id, w, h, time, opts) {
    const o = opts || {};
    const p = PALETTES[id] || PALETTES.dasar;
    const calm = Boolean(Supis.reducedMotion);
    const beatPulse = o.beatPulse || 0;
    const combo = o.combo || 0;
    const overdrive = Boolean(o.overdrive);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, p.bgTop);
    bg.addColorStop(0.48, p.bgMid);
    bg.addColorStop(1, p.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (id === 'perak') drawLaserBackdrop(ctx, w, h, p, time, beatPulse, overdrive, calm);
    else if (id === 'safir') drawRainBackdrop(ctx, w, h, p, time, beatPulse, calm);
    else if (id === 'mahkota') drawRoyalBackdrop(ctx, w, h, p, time, beatPulse, combo, overdrive, calm);
    else drawWoodBackdrop(ctx, w, h, p, time, beatPulse, calm);

    // Cahaya lembut saat Gelombang Kilat (Overdrive) aktif
    if (overdrive) {
      const ovAlpha = calm ? 0.14 : 0.14 + beatPulse * 0.14;
      const aura = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, w * 0.72);
      aura.addColorStop(0, 'rgba(255, 224, 102,' + ovAlpha.toFixed(3) + ')');
      aura.addColorStop(0.6, 'rgba(255, 79, 170,' + (ovAlpha * 0.65).toFixed(3) + ')');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function spawnHitFx(particles, id, x, y, laneColor, combo, perfect, rand) {
    const p = PALETTES[id] || PALETTES.dasar;
    const rng = rand || Math.random;
    const calm = Boolean(Supis.reducedMotion);
    const baseCount = calm ? 4 : (perfect ? 12 : 7);

    for (let i = 0; i < baseCount; i++) {
      const ang = -Math.PI * 0.15 - rng() * Math.PI * 0.7;
      const spd = 80 + rng() * (perfect ? 175 : 110);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: (perfect ? 3.2 : 2.3) + rng() * 2.4,
        life: 0.32 + rng() * 0.25,
        maxLife: 0.57,
        color: i % 2 === 0 ? laneColor : p.sparks[i % p.sparks.length],
        shape: id === 'safir' ? 'drop' : id === 'mahkota' ? 'star' : id === 'perak' ? 'beam' : 'dot',
      });
    }

    // Efek khusus skin safir: tetes cahaya biru memercik
    if (id === 'safir' && !calm) {
      for (let i = 0; i < 4; i++) {
        particles.push({
          x: x + (rng() - 0.5) * 34,
          y: y - 8,
          vx: (rng() - 0.5) * 65,
          vy: -130 - rng() * 90,
          r: 3 + rng() * 2,
          life: 0.42,
          maxLife: 0.42,
          color: '#9cf0ff',
          shape: 'drop',
        });
      }
    }

    // Efek khusus skin mahkota: kembang api emas saat kombo tinggi
    if (id === 'mahkota' && combo >= 8 && !calm) {
      const fxX = x;
      const fxY = y - 46 - rng() * 24;
      for (let k = 0; k < 10; k++) {
        const ang = (k / 10) * TAU + rng() * 0.2;
        const spd = 70 + rng() * 75;
        particles.push({
          x: fxX,
          y: fxY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 3.1,
          life: 0.48,
          maxLife: 0.48,
          color: k % 2 === 0 ? '#fff3a8' : '#ffc940',
          shape: 'star',
        });
      }
    }
  }

  function preview(ctx, w, h, id, time) {
    const p = PALETTES[id] || PALETTES.dasar;
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.65 : time;
    const beatPulse = calm ? 0.2 : Math.pow(Math.max(0, Math.sin(t * 6.2)), 4);

    ctx.save();
    drawStage(ctx, id, w, h, t, { beatPulse, combo: 16, overdrive: id === 'mahkota' });

    // Equalizer mini di panggung atas
    const bars = 10;
    const eqW = w * 0.56;
    const eqX = (w - eqW) * 0.5;
    const eqBase = h * 0.3;
    for (let i = 0; i < bars; i++) {
      const bw = eqW / bars - 2;
      const bh = 6 + (calm ? 10 : Math.abs(Math.sin(t * 5.2 + i * 0.7)) * (h * 0.14) + beatPulse * 8);
      ctx.fillStyle = i % 2 === 0 ? p.eqA : p.eqB;
      ctx.fillRect(eqX + i * (bw + 2), eqBase - bh, bw, bh);
    }

    // Jalur nada perspektif 4 lajur
    const topY = h * 0.32;
    const hitY = h * 0.82;
    const topL = w * 0.34;
    const topR = w * 0.66;
    const botL = w * 0.1;
    const botR = w * 0.9;

    const trGrad = ctx.createLinearGradient(0, topY, 0, h);
    trGrad.addColorStop(0, p.trackTop);
    trGrad.addColorStop(1, p.trackBot);
    ctx.fillStyle = trGrad;
    ctx.beginPath();
    ctx.moveTo(topL, topY);
    ctx.lineTo(topR, topY);
    ctx.lineTo(botR, h);
    ctx.lineTo(botL, h);
    ctx.closePath();
    ctx.fill();

    // Tepi jalur menyala
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(topL, topY);
    ctx.lineTo(botL, h);
    ctx.moveTo(topR, topY);
    ctx.lineTo(botR, h);
    ctx.stroke();

    // Garis pembagi 4 jalur
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const f = i / 4;
      ctx.beginPath();
      ctx.moveTo(topL + (topR - topL) * f, topY);
      ctx.lineTo(botL + (botR - botL) * f, h);
      ctx.stroke();
    }

    // Garis pukul berkilau
    const hitF = (hitY - topY) / (h - topY);
    const hl = topL + (botL - topL) * hitF;
    const hr = topR + (botR - topR) * hitF;
    ctx.strokeStyle = p.hitLine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hl, hitY);
    ctx.lineTo(hr, hitY);
    ctx.stroke();

    // 4 nada meluncur turun di jalur
    for (let i = 0; i < 4; i++) {
      const prog = calm ? 0.25 + i * 0.2 : ((t * 0.55 + i * 0.27) % 1);
      const ease = Math.pow(prog, 1.35);
      const ny = topY + (hitY - topY) * ease;
      const fracY = (ny - topY) / (h - topY);
      const lx = topL + (botL - topL) * fracY;
      const rx = topR + (botR - topR) * fracY;
      const laneW = (rx - lx) / 4;
      const cx = lx + laneW * (i + 0.5);
      const nw = laneW * 0.72;
      const nh = 5 + ease * 7;

      ctx.fillStyle = p.lanes[i];
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx - nw * 0.5, ny - nh * 0.5, nw, nh, nh * 0.45) : ctx.rect(cx - nw * 0.5, ny - nh * 0.5, nw, nh);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(cx - nw * 0.34, ny - nh * 0.16, nw * 0.68, nh * 0.26);
    }

    // Pad pukul di bawah garis pukul
    for (let i = 0; i < 4; i++) {
      const padW = (hr - hl) / 4;
      const px = hl + i * padW + 2;
      ctx.fillStyle = p.lanes[i];
      ctx.globalAlpha = 0.78;
      ctx.fillRect(px, hitY + 4, padW - 4, h - hitY - 7);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    data[id] = {
      id,
      palette: p,
      drawStage: (ctx, w, h, time, opts) => drawStage(ctx, id, w, h, time, opts),
      spawnHitFx: (particles, x, y, laneColor, combo, perfect, rand) =>
        spawnHitFx(particles, id, x, y, laneColor, combo, perfect, rand),
    };
  }

  skins.define('irama-kilat', data, preview);
})();
