/* Serbu Bintang • 4 skin Mecha Kosmik animatif.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    perintis: {
      bgTop: '#150a20',
      bgMid: '#241033',
      bgBot: '#12081b',
      primary: '#ff426b',
      secondary: '#ffd257',
      accent: '#78f3ff',
      dark: '#2a0d25',
      glow: '#ff4f79',
      bulletColor: '#ffd96b',
      dashColor: '#ff6e94',
      spark: ['#ffd86b', '#ff547d', '#fff4cc'],
    },
    samurai: {
      bgTop: '#1c0713',
      bgMid: '#360d20',
      bgBot: '#16060f',
      primary: '#e81c45',
      secondary: '#ffb347',
      accent: '#fff0d6',
      dark: '#1b0711',
      glow: '#ff2b55',
      bulletColor: '#ff3b5c',
      dashColor: '#ff526b',
      spark: ['#ff3b5c', '#ff9b42', '#ffe0b5'],
    },
    listrik: {
      bgTop: '#081129',
      bgMid: '#122452',
      bgBot: '#091124',
      primary: '#35c6ff',
      secondary: '#ffe64d',
      accent: '#e0faff',
      dark: '#0c1c3f',
      glow: '#38d0ff',
      bulletColor: '#78ecff',
      dashColor: '#ffe64d',
      spark: ['#7cf0ff', '#ffe64d', '#ffffff'],
    },
    kaisar: {
      bgTop: '#1c0c18',
      bgMid: '#3b1826',
      bgBot: '#180914',
      primary: '#ffd24c',
      secondary: '#ff3864',
      accent: '#fff8d6',
      dark: '#3b151a',
      glow: '#ffca3a',
      bulletColor: '#ffe680',
      dashColor: '#ffd24c',
      spark: ['#fff5bd', '#ffd24c', '#ff4770'],
    },
  };

  function drawStar(ctx, x, y, outerR, innerR, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const rr = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawHex(ctx, cx, cy, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (rot || 0) + (i * TAU) / 6;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawPetal(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.78, -size * 0.2, 0, size);
    ctx.quadraticCurveTo(-size * 0.78, -size * 0.2, 0, -size);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawLightning(ctx, x1, y1, x2, y2, seed, amp, color, width) {
    const segs = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const jx = Math.sin(seed * 19.3 + i * 7.7) * amp;
      const jy = Math.cos(seed * 23.1 - i * 5.9) * amp;
      ctx.lineTo(x1 + (x2 - x1) * f + jx, y1 + (y2 - y1) * f + jy);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawHero(ctx, id, x, y, r, aimAngle, moveAngle, time, opts) {
    const th = THEMES[id] || THEMES.perintis;
    const o = opts || {};
    const moving = Boolean(o.moving);
    const invuln = Boolean(o.invuln);
    const dashing = Boolean(o.dashing);
    const hitFlash = o.hitFlash || 0;
    const recoil = o.recoil || 0;

    ctx.save();
    ctx.translate(x, y);

    // Aura dasar mecha
    const auraR = r * (dashing ? 2.5 : 1.9);
    const aura = ctx.createRadialGradient(0, 0, r * 0.25, 0, 0, auraR);
    aura.addColorStop(0, th.glow + (dashing ? '99' : '55'));
    aura.addColorStop(1, th.glow + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, TAU);
    ctx.fill();

    // Perisai kebal (saat dash / invulnerable)
    if (invuln || dashing) {
      ctx.save();
      ctx.strokeStyle = dashing ? th.secondary : '#ffffff';
      ctx.lineWidth = dashing ? 3 : 2;
      ctx.globalAlpha = 0.6 + Math.sin(time * 24) * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.42, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Semburan thruster belakang saat bergerak
    if (moving || dashing) {
      ctx.save();
      ctx.rotate((moveAngle || 0) + Math.PI);
      const flameLen = r * (dashing ? 1.55 : 0.85) + Math.sin(time * 42) * 3;
      const flameGrad = ctx.createLinearGradient(r * 0.5, 0, r * 0.5 + flameLen, 0);
      flameGrad.addColorStop(0, '#ffffff');
      flameGrad.addColorStop(0.45, th.secondary);
      flameGrad.addColorStop(1, th.primary + '00');
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(r * 0.65, -r * 0.34);
      ctx.lineTo(r * 0.65 + flameLen, 0);
      ctx.lineTo(r * 0.65, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Efek belakang unik tiap skin sebelum badan utama
    if (id === 'kaisar') {
      // Sayap cahaya emas mengepak lembut
      ctx.save();
      ctx.rotate(aimAngle);
      const flap = Math.sin(time * 5.2) * 0.16;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(1, side);
        ctx.rotate(flap);
        for (let f = 0; f < 3; f++) {
          const len = r * (1.85 - f * 0.28);
          const ang = -0.35 - f * 0.32;
          ctx.save();
          ctx.rotate(ang);
          const wg = ctx.createLinearGradient(0, 0, -len, r * 0.5);
          wg.addColorStop(0, '#fff7cc');
          wg.addColorStop(0.55, '#ffd24c');
          wg.addColorStop(1, 'rgba(255, 64, 108, 0.15)');
          ctx.fillStyle = wg;
          ctx.beginPath();
          ctx.moveTo(-r * 0.2, r * 0.12);
          ctx.quadraticCurveTo(-len * 0.6, r * 0.55, -len, r * 0.15);
          ctx.quadraticCurveTo(-len * 0.5, -r * 0.1, -r * 0.2, r * 0.12);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (id === 'samurai') {
      // Kelopak api & syal crimson berkibar di belakang
      ctx.save();
      ctx.rotate((moving ? moveAngle : aimAngle) + Math.PI);
      const wave = Math.sin(time * 10) * 4;
      ctx.fillStyle = 'rgba(232, 28, 69, 0.72)';
      ctx.beginPath();
      ctx.moveTo(r * 0.4, -r * 0.3);
      ctx.quadraticCurveTo(r * 1.15, -r * 0.5 + wave, r * 1.65, -r * 0.1 + wave);
      ctx.quadraticCurveTo(r * 1.1, r * 0.35 + wave * 0.5, r * 0.4, r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (id === 'listrik') {
      // Aura petir statis berderak mengelilingi mecha
      const tick = Math.floor(time * 20);
      for (let i = 0; i < 3; i++) {
        const a1 = time * 3.5 + (i * TAU) / 3;
        const a2 = a1 + 1.15;
        drawLightning(
          ctx,
          Math.cos(a1) * r * 1.24,
          Math.sin(a1) * r * 1.24,
          Math.cos(a2) * r * 1.24,
          Math.sin(a2) * r * 1.24,
          tick + i * 5,
          3.4,
          i % 2 ? '#ffe64d' : '#6beeff',
          1.6
        );
      }
    }

    // Meriam kembar yang otomatis membidik ke arah musuh terdekat
    ctx.save();
    ctx.rotate(aimAngle);
    const kick = recoil * 4.5;
    for (const side of [-1, 1]) {
      const cy = side * r * 0.62;
      const cx = r * 0.35 - kick;
      ctx.fillStyle = th.dark;
      ctx.strokeStyle = th.secondary;
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, cx, cy - 3.6, r * 0.82, 7.2, 2.5);
      ctx.fill();
      ctx.stroke();

      // Ujung laras menyala
      ctx.fillStyle = th.accent;
      ctx.beginPath();
      ctx.arc(cx + r * 0.82, cy, 2.6, 0, TAU);
      ctx.fill();
    }

    // Badan mecha bundar berpelindung lapis
    const bodyGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    if (hitFlash > 0) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.6, '#ffd4de');
      bodyGrad.addColorStop(1, '#ff4d6d');
    } else if (id === 'samurai') {
      bodyGrad.addColorStop(0, '#ff6b85');
      bodyGrad.addColorStop(0.55, '#c91439');
      bodyGrad.addColorStop(1, '#47091a');
    } else if (id === 'listrik') {
      bodyGrad.addColorStop(0, '#b5f6ff');
      bodyGrad.addColorStop(0.5, '#1e8fff');
      bodyGrad.addColorStop(1, '#0b2566');
    } else if (id === 'kaisar') {
      bodyGrad.addColorStop(0, '#fffce0');
      bodyGrad.addColorStop(0.5, '#ffd24c');
      bodyGrad.addColorStop(1, '#b85c0a');
    } else {
      bodyGrad.addColorStop(0, '#ff8aa3');
      bodyGrad.addColorStop(0.55, '#d92350');
      bodyGrad.addColorStop(1, '#590d28');
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = th.secondary;
    ctx.stroke();

    // Pelat bahu mecha kiri-kanan
    ctx.fillStyle = th.dark;
    ctx.strokeStyle = th.secondary;
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(0, side * r * 0.72, r * 0.34, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    // Visor kokpit menghadap arah bidik
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.moveTo(r * 0.15, -r * 0.44);
    ctx.quadraticCurveTo(r * 0.85, 0, r * 0.15, r * 0.44);
    ctx.quadraticCurveTo(r * 0.42, 0, r * 0.15, -r * 0.44);
    ctx.closePath();
    ctx.fill();

    // Ornamen kepala khas tiap skin
    if (id === 'samurai') {
      // Tanduk Kuwagata bulan sabit emas samurai
      ctx.strokeStyle = '#ffd86b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -r * 0.18);
      ctx.quadraticCurveTo(r * 0.75, -r * 0.95, -r * 0.25, -r * 1.12);
      ctx.moveTo(r * 0.1, r * 0.18);
      ctx.quadraticCurveTo(r * 0.75, r * 0.95, -r * 0.25, r * 1.12);
      ctx.stroke();
    } else if (id === 'listrik') {
      // Inti volt kuning berkedip
      drawStar(ctx, -r * 0.15, 0, r * 0.36, r * 0.15, 4, time * 6, '#ffe64d');
    } else if (id === 'kaisar') {
      // Mahkota surya & inti ruby
      ctx.fillStyle = '#ff2a55';
      ctx.strokeStyle = '#fff5bd';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, 0);
      ctx.lineTo(-r * 0.12, -r * 0.28);
      ctx.lineTo(r * 0.18, 0);
      ctx.lineTo(-r * 0.12, r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Lambang bintang emas perintis
      drawStar(ctx, -r * 0.18, 0, r * 0.34, r * 0.15, 4, time * 1.8, '#ffd86b');
    }

    ctx.restore();
    ctx.restore();
  }

  function drawBullet(ctx, id, x, y, angle, r, time) {
    const th = THEMES[id] || THEMES.perintis;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Glow lembut
    ctx.fillStyle = th.bulletColor + '44';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, TAU);
    ctx.fill();

    if (id === 'samurai') {
      // Tebasan sabit merah tajam
      ctx.fillStyle = '#ff2e55';
      ctx.beginPath();
      ctx.moveTo(r * 1.8, 0);
      ctx.quadraticCurveTo(0, -r * 1.45, -r * 1.2, -r * 0.55);
      ctx.quadraticCurveTo(r * 0.2, 0, -r * 1.2, r * 0.55);
      ctx.quadraticCurveTo(0, r * 1.45, r * 1.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff0d6';
      ctx.beginPath();
      ctx.arc(r * 0.35, 0, r * 0.45, 0, TAU);
      ctx.fill();
    } else if (id === 'listrik') {
      // Bola plasma biru-kuning berdenyut
      drawStar(ctx, 0, 0, r * 1.45, r * 0.72, 6, time * 14, '#38d0ff');
      ctx.fillStyle = '#ffe64d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.62, 0, TAU);
      ctx.fill();
    } else if (id === 'kaisar') {
      // Tombak cahaya supernova emas
      ctx.fillStyle = '#ffd24c';
      ctx.beginPath();
      ctx.moveTo(r * 2.1, 0);
      ctx.lineTo(0, -r * 0.85);
      ctx.lineTo(-r * 1.5, 0);
      ctx.lineTo(0, r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(r * 0.25, 0, r * 0.85, r * 0.32, 0, 0, TAU);
      ctx.fill();
    } else {
      // Peluru plasma emas-merah perintis
      ctx.fillStyle = '#ff4f79';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.6, r * 0.78, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff4c2';
      ctx.beginPath();
      ctx.ellipse(r * 0.25, 0, r * 0.95, r * 0.42, 0, 0, TAU);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBlade(ctx, id, x, y, orbitAngle, r, time) {
    const th = THEMES[id] || THEMES.perintis;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(orbitAngle + Math.PI / 2);

    // Aura bilah
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.7);
    aura.addColorStop(0, th.glow + '88');
    aura.addColorStop(1, th.glow + '00');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, TAU);
    ctx.fill();

    if (id === 'samurai') {
      // Katana crimson melengkung
      ctx.fillStyle = '#ff2b55';
      ctx.beginPath();
      ctx.moveTo(-r * 1.35, -r * 0.22);
      ctx.quadraticCurveTo(0, -r * 0.72, r * 1.55, 0);
      ctx.quadraticCurveTo(0, r * 0.38, -r * 1.35, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffe5b8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (id === 'listrik') {
      // Bilah petir kembar
      drawLightning(ctx, -r * 1.3, 0, r * 1.4, 0, Math.floor(time * 24), 3.6, '#7cf0ff', 3.4);
      drawLightning(ctx, -r * 1.2, 0, r * 1.3, 0, Math.floor(time * 24) + 3, 2.2, '#ffe64d', 1.6);
    } else if (id === 'kaisar') {
      // Cakram pedang surya emas
      drawStar(ctx, 0, 0, r * 1.35, r * 0.58, 4, time * 8, '#ffd24c');
      ctx.fillStyle = '#ff3864';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#fff8d6';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      // Bilah energi perintis merah-emas
      ctx.fillStyle = '#ffd86b';
      ctx.beginPath();
      ctx.moveTo(r * 1.5, 0);
      ctx.lineTo(0, -r * 0.52);
      ctx.lineTo(-r * 1.3, 0);
      ctx.lineTo(0, r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff426b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawDashGhost(ctx, id, x, y, r, aimAngle, alpha) {
    const th = THEMES[id] || THEMES.perintis;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(aimAngle);
    ctx.globalAlpha = Math.max(0, Math.min(0.65, alpha));
    ctx.fillStyle = th.dashColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = th.accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'samurai') {
      drawPetal(ctx, p.x, p.y, p.size * 1.35, p.rot || 0, p.color);
    } else if (id === 'listrik') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size, p.y - p.size * 0.5);
      ctx.lineTo(p.x, p.y + p.size * 0.4);
      ctx.lineTo(p.x + p.size, p.y - p.size * 0.6);
      ctx.stroke();
    } else if (id === 'kaisar') {
      drawStar(ctx, p.x, p.y, p.size * 1.45, p.size * 0.45, 4, p.rot || 0, p.color);
    } else {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.72, 0);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.72, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.perintis;
    const t = time || 0;
    ctx.save();

    // Latar dek luar angkasa kosmik
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Pola heksagonal tipis
    ctx.strokeStyle = th.secondary + '26';
    ctx.lineWidth = 1;
    const hexR = 22;
    for (let gx = hexR; gx < w + hexR; gx += hexR * 1.75) {
      for (let gy = hexR; gy < h + hexR; gy += hexR * 1.55) {
        drawHex(ctx, gx, gy, hexR * 0.85, Math.PI / 6);
        ctx.stroke();
      }
    }

    // Cincin sektor tengah
    const cx = w * 0.44;
    const cy = h * 0.54;
    ctx.strokeStyle = th.primary + '44';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.34, 0, TAU);
    ctx.stroke();

    // Drone target mini & kristal XP emas
    const targetX = w * 0.8;
    const targetY = h * 0.36 + Math.sin(t * 2.4) * 10;
    ctx.fillStyle = '#ff5978';
    ctx.strokeStyle = '#ffd257';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(targetX, targetY - 10);
    ctx.lineTo(targetX + 10, targetY);
    ctx.lineTo(targetX, targetY + 10);
    ctx.lineTo(targetX - 10, targetY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kristal XP emas tersedot
    const xpX = w * 0.2 + Math.sin(t * 2.5) * 6;
    const xpY = h * 0.72 + Math.cos(t * 2.5) * 4;
    drawStar(ctx, xpX, xpY, 6, 3, 4, t * 2, '#ffd86b');

    // Tembakan ke drone
    const aimAngle = Math.atan2(targetY - cy, targetX - cx);
    const prog = (t * 1.8) % 1;
    const bx = cx + Math.cos(aimAngle) * (20 + prog * (w * 0.28));
    const by = cy + Math.sin(aimAngle) * (20 + prog * (w * 0.28));
    drawBullet(ctx, id, bx, by, aimAngle, 4.5, t);

    // Bilah pedang mengorbit
    const orbitR = Math.min(w, h) * 0.29;
    for (let i = 0; i < 2; i++) {
      const oa = t * 3.1 + i * Math.PI;
      drawBlade(ctx, id, cx + Math.cos(oa) * orbitR, cy + Math.sin(oa) * orbitR, oa, 9, t);
    }

    // Partikel khas tiap skin di preview
    if (id === 'samurai') {
      for (let i = 0; i < 6; i++) {
        const px = ((i * 0.21 + t * 0.08) % 1) * w;
        const py = ((i * 0.34 + t * 0.13) % 1) * h;
        drawPetal(ctx, px, py, 4.2, t * 2.8 + i, i % 2 ? '#ff426b' : '#ffb347');
      }
    } else if (id === 'listrik') {
      drawLightning(ctx, w * 0.15, h * 0.22, w * 0.62, h * 0.26, Math.floor(t * 16), 5, '#7cf0ff88', 1.6);
    } else if (id === 'kaisar') {
      for (let i = 0; i < 5; i++) {
        const sx = ((i * 0.24 + 0.1) % 1) * w;
        const sy = ((i * 0.31 + 0.15) % 1) * h;
        drawStar(ctx, sx, sy, 4 + Math.sin(t * 5 + i), 1.5, 4, t * 2, i % 2 ? '#ffd24c' : '#ff4770');
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const sx = ((i * 0.27 + 0.1) % 1) * w;
        const sy = ((i * 0.35 + 0.15) % 1) * h;
        ctx.fillStyle = i % 2 ? '#ffd86b' : '#78f3ff';
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, TAU);
        ctx.fill();
      }
    }

    // Mecha pahlawan di tengah
    drawHero(ctx, id, cx, cy, Math.min(w, h) * 0.135, aimAngle, aimAngle, t, { moving: true, recoil: Math.max(0, 1 - prog * 4) });

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      color: th.primary,
      secondary: th.secondary,
      accent: th.accent,
      sparkColors: th.spark,
      bulletColor: th.bulletColor,
      dashColor: th.dashColor,
      drawHero: (ctx, x, y, r, aimAngle, moveAngle, time, opts) => drawHero(ctx, id, x, y, r, aimAngle, moveAngle, time, opts),
      drawBullet: (ctx, x, y, angle, r, time, opts) => drawBullet(ctx, id, x, y, angle, r, time, opts),
      drawBlade: (ctx, x, y, orbitAngle, r, time) => drawBlade(ctx, id, x, y, orbitAngle, r, time),
      drawDashGhost: (ctx, x, y, r, aimAngle, alpha) => drawDashGhost(ctx, id, x, y, r, aimAngle, alpha),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('serbu-bintang', data, preview);
})();
