/* Tambang Kilau • 4 skin mesin derek, rantai, & capit tambang steampunk.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    perunggu: {
      bgTop: '#1c120a',
      bgMid: '#301f13',
      bgBot: '#140c07',
      primary: '#e09b44',
      secondary: '#ffdf8c',
      dark: '#573317',
      chain: '#8f6840',
      chainHi: '#d4a36a',
      glow: '#ffba49',
      spark: ['#ffe596', '#ffae3b', '#ffffff'],
    },
    magma: {
      bgTop: '#1e0b08',
      bgMid: '#3d150c',
      bgBot: '#140705',
      primary: '#ff5e24',
      secondary: '#ffd257',
      dark: '#3b1510',
      chain: '#c93c14',
      chainHi: '#ffab3d',
      glow: '#ff6024',
      spark: ['#fff099', '#ff7b29', '#ff3419'],
    },
    berlian: {
      bgTop: '#0b1829',
      bgMid: '#153457',
      bgBot: '#091321',
      primary: '#4ce8ff',
      secondary: '#d6fcff',
      dark: '#143c61',
      chain: '#33b5e5',
      chainHi: '#c8f8ff',
      glow: '#4ce8ff',
      spark: ['#ffffff', '#8af3ff', '#38b6ff'],
    },
    naga: {
      bgTop: '#241406',
      bgMid: '#47280b',
      bgBot: '#180d04',
      primary: '#ffd147',
      secondary: '#ff3b4e',
      dark: '#613408',
      chain: '#d9981e',
      chainHi: '#fff0a6',
      glow: '#ffd147',
      spark: ['#fff5ad', '#ffd147', '#ff5940'],
    },
  };

  function roundedRectPath(ctx, x, y, w, h, r) {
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

  function drawStar(ctx, x, y, outerR, innerR, points, rot, fill) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawGear(ctx, cx, cy, outerR, innerR, teeth, rot, fill, stroke) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    const step = TAU / teeth;
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCoin(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    const sx = Math.max(0.25, Math.abs(Math.cos(rot)));
    ctx.scale(sx, 1);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#9e5d06';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52, 0, TAU);
    ctx.strokeStyle = '#fff8cc';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  function drawWinch(ctx, id, cx, cy, gearAngle, time, opts) {
    const th = THEMES[id] || THEMES.perunggu;
    const o = opts || {};
    const strong = Boolean(o.strong);

    ctx.save();

    // Aura Ramuan Kuat atau pendar khas skin
    const auraR = strong ? 44 + Math.sin(time * 8) * 4 : 34;
    const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, auraR);
    aura.addColorStop(0, strong ? 'rgba(255, 224, 77, 0.55)' : th.glow + '40');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, auraR, 0, TAU);
    ctx.fill();

    // Roda gigi samping kiri & kanan berputar berlawanan
    drawGear(ctx, cx - 22, cy - 3, 14, 10, 8, -gearAngle * 1.4, th.dark, th.primary);
    drawGear(ctx, cx + 22, cy - 3, 14, 10, 8, gearAngle * 1.4 + 0.4, th.dark, th.primary);

    // Rangka dudukan derek
    const frameGrad = ctx.createLinearGradient(cx - 28, cy - 18, cx + 28, cy + 12);
    if (id === 'magma') {
      frameGrad.addColorStop(0, '#4f1e15');
      frameGrad.addColorStop(0.5, '#2b0f0a');
      frameGrad.addColorStop(1, '#5e2214');
    } else if (id === 'berlian') {
      frameGrad.addColorStop(0, '#1d5685');
      frameGrad.addColorStop(0.5, '#42c4f5');
      frameGrad.addColorStop(1, '#123659');
    } else if (id === 'naga') {
      frameGrad.addColorStop(0, '#ffe378');
      frameGrad.addColorStop(0.5, '#d98a16');
      frameGrad.addColorStop(1, '#854607');
    } else {
      frameGrad.addColorStop(0, '#b57435');
      frameGrad.addColorStop(0.5, '#73441d');
      frameGrad.addColorStop(1, '#472810');
    }
    roundedRectPath(ctx, cx - 26, cy - 16, 52, 22, 7);
    ctx.fillStyle = frameGrad;
    ctx.fill();
    ctx.strokeStyle = th.secondary;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Roda gigi utama tengah
    drawGear(ctx, cx, cy, 19, 14.5, 10, gearAngle, th.primary, th.dark);

    // Inti poros sesuai skin
    if (id === 'magma') {
      const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 10);
      core.addColorStop(0, '#fff7b2');
      core.addColorStop(0.55, '#ff6d1f');
      core.addColorStop(1, '#5e1508');
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, TAU);
      ctx.fillStyle = core;
      ctx.fill();
      ctx.strokeStyle = '#ffbc54';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (id === 'berlian') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 11);
      ctx.lineTo(cx + 10, cy);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx - 10, cy);
      ctx.closePath();
      ctx.fillStyle = '#a8f6ff';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawStar(ctx, cx, cy, 5.5, 2.2, 4, time * 2, '#ffffff');
    } else if (id === 'naga') {
      // Tanduk mahkota naga kecil di atas derek + permata ruby
      ctx.fillStyle = '#ffe378';
      ctx.strokeStyle = '#753f06';
      ctx.lineWidth = 1.2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + side * 8, cy - 15);
        ctx.quadraticCurveTo(cx + side * 19, cy - 26, cx + side * 24, cy - 17);
        ctx.lineTo(cx + side * 14, cy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 9.5, 0, TAU);
      ctx.fillStyle = '#ff2e4c';
      ctx.fill();
      ctx.strokeStyle = '#fff2a6';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx - 2.5, cy - 2.5, 2.6, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, TAU);
      ctx.fillStyle = '#523015';
      ctx.fill();
      ctx.strokeStyle = '#ffdf8c';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, TAU);
      ctx.fillStyle = '#ffdf8c';
      ctx.fill();
    }

    // Paku keling tembaga di kiri & kanan rangka
    for (const rx of [cx - 20, cx + 20]) {
      ctx.beginPath();
      ctx.arc(rx, cy - 10, 2.1, 0, TAU);
      ctx.fillStyle = th.secondary;
      ctx.fill();
    }

    ctx.restore();
  }

  function drawChain(ctx, id, x1, y1, x2, y2, time, opts) {
    const th = THEMES[id] || THEMES.perunggu;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const ang = Math.atan2(dy, dx);
    const strong = opts && opts.strong;

    ctx.save();

    // Pendar energi khusus Magma, Berlian, atau saat Ramuan Kuat aktif
    if (id === 'magma' || id === 'berlian' || strong) {
      ctx.strokeStyle = strong ? 'rgba(255, 224, 92, 0.5)' : (id === 'magma' ? 'rgba(255, 96, 36, 0.45)' : 'rgba(76, 232, 255, 0.45)');
      ctx.lineWidth = strong ? 9 : 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Garis inti kabel
    ctx.strokeStyle = th.chain;
    ctx.lineWidth = id === 'berlian' ? 3.2 : 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Mata rantai berartikulasi sepanjang kabel
    const step = 10;
    const count = Math.max(1, Math.floor(dist / step));
    for (let i = 1; i < count; i++) {
      const f = i / count;
      const px = x1 + dx * f;
      const py = y1 + dy * f;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      if (id === 'berlian') {
        // Sinar berlian berdenyut sepanjang rantai
        const pulse = 0.65 + 0.35 * Math.sin(time * 9 - i * 0.7);
        ctx.fillStyle = i % 2 === 0 ? '#d6fcff' : '#4ce8ff';
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(0, -3.2);
        ctx.lineTo(4, 0);
        ctx.lineTo(0, 3.2);
        ctx.closePath();
        ctx.fill();
      } else if (id === 'magma') {
        const pulse = 0.75 + 0.25 * Math.sin(time * 12 - i * 0.9);
        ctx.strokeStyle = i % 2 === 0 ? '#ffcf54' : '#ff551c';
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, i % 2 === 0 ? 2.6 : 1.6, 0, 0, TAU);
        ctx.stroke();
      } else if (id === 'naga') {
        // Sisik rantai naga emas
        ctx.fillStyle = i % 2 === 0 ? '#ffe478' : '#d98f1a';
        ctx.strokeStyle = '#6e3a06';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(4.2, 0);
        ctx.lineTo(-2.5, -3.2);
        ctx.lineTo(-4.2, 0);
        ctx.lineTo(-2.5, 3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = i % 2 === 0 ? th.chainHi : th.dark;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, i % 2 === 0 ? 2.5 : 1.5, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawClaw(ctx, id, x, y, angle, openAmt, time, opts) {
    const th = THEMES[id] || THEMES.perunggu;
    const o = opts || {};
    const spread = 0.22 + Math.max(0, Math.min(1, openAmt)) * 0.56;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-angle); // angle > 0 mengayun ke kanan (+x), jadi rotasi kanvas = -angle

    // Pendar halus di kepala capit
    if (id !== 'perunggu' || o.strong) {
      const glowR = o.strong ? 26 : 20;
      const g = ctx.createRadialGradient(0, 8, 2, 0, 8, glowR);
      g.addColorStop(0, o.strong ? 'rgba(255, 224, 92, 0.55)' : th.glow + '55');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 8, glowR, 0, TAU);
      ctx.fill();
    }

    // Dua rahang capit kiri & kanan
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 5, 4);
      ctx.rotate(side * -spread);

      ctx.beginPath();
      if (id === 'naga') {
        // Cakar naga emas bergerigi & tajam
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * 15, 7, side * 14, 19);
        ctx.lineTo(side * 4, 27);
        ctx.quadraticCurveTo(side * 9, 17, side * 7, 11);
        ctx.lineTo(side * 10, 12);
        ctx.quadraticCurveTo(side * 6, 7, 0, 5);
        ctx.closePath();
      } else if (id === 'berlian') {
        // Bilah kristal berlian berfaset tajam
        ctx.moveTo(0, 0);
        ctx.lineTo(side * 13, 9);
        ctx.lineTo(side * 12, 20);
        ctx.lineTo(side * 3, 27);
        ctx.lineTo(side * 7, 17);
        ctx.lineTo(side * 6, 10);
        ctx.lineTo(0, 5);
        ctx.closePath();
      } else {
        // Rahang capit lengkung kokoh (perunggu & magma)
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * 15, 6, side * 13, 19);
        ctx.lineTo(side * 4, 25);
        ctx.quadraticCurveTo(side * 8, 16, side * 6, 9);
        ctx.lineTo(0, 5);
        ctx.closePath();
      }

      const jawGrad = ctx.createLinearGradient(0, 0, side * 14, 26);
      if (id === 'magma') {
        jawGrad.addColorStop(0, '#36130d');
        jawGrad.addColorStop(0.55, '#d93814');
        jawGrad.addColorStop(1, '#ffe066');
      } else if (id === 'berlian') {
        jawGrad.addColorStop(0, '#1e69a8');
        jawGrad.addColorStop(0.55, '#59ecff');
        jawGrad.addColorStop(1, '#ffffff');
      } else if (id === 'naga') {
        jawGrad.addColorStop(0, '#9e5708');
        jawGrad.addColorStop(0.5, '#ffd447');
        jawGrad.addColorStop(1, '#fff8c2');
      } else {
        jawGrad.addColorStop(0, '#784a21');
        jawGrad.addColorStop(0.55, '#e09b44');
        jawGrad.addColorStop(1, '#ffebb3');
      }
      ctx.fillStyle = jawGrad;
      ctx.fill();
      ctx.strokeStyle = id === 'berlian' ? '#e8fdff' : th.dark;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Kepala sendi atas capit
    ctx.beginPath();
    ctx.arc(0, 1, 7.5, 0, TAU);
    ctx.fillStyle = th.primary;
    ctx.fill();
    ctx.strokeStyle = th.secondary;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Permata / inti dekorasi di sendi capit
    if (id === 'magma') {
      ctx.beginPath();
      ctx.arc(0, 1, 3.6 + Math.sin(time * 10) * 0.5, 0, TAU);
      ctx.fillStyle = '#fff08a';
      ctx.fill();
    } else if (id === 'berlian') {
      drawStar(ctx, 0, 1, 4.8, 2, 4, time * 3, '#ffffff');
    } else if (id === 'naga') {
      ctx.beginPath();
      ctx.arc(0, 1, 3.5, 0, TAU);
      ctx.fillStyle = '#ff2e4c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-1, 0, 1.2, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 1, 3, 0, TAU);
      ctx.fillStyle = '#472810';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'magma') {
      // Percikan bara panas berkilau
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.15, 0, TAU);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.45, 0, TAU);
      ctx.fillStyle = '#fff9cc';
      ctx.fill();
    } else if (id === 'berlian') {
      // Kilau kristal 4-sudut tajam
      drawStar(ctx, p.x, p.y, p.size * 1.6, p.size * 0.45, 4, p.rot || 0, p.color);
    } else if (id === 'naga') {
      // Koin emas berputar + kilau bintang
      if (p.coin) {
        drawCoin(ctx, p.x, p.y, p.size * 1.35, (p.rot || 0) * 2.5, p.color);
      } else {
        drawStar(ctx, p.x, p.y, p.size * 1.45, p.size * 0.5, 5, p.rot || 0, p.color);
      }
    } else {
      // Kilau logam perunggu berbentuk belah ketupat
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.2);
      ctx.lineTo(p.size * 0.75, 0);
      ctx.lineTo(0, p.size * 1.2);
      ctx.lineTo(-p.size * 0.75, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.perunggu;
    const t = time || 0;
    ctx.save();

    // Latar gua tambang mini dengan pendar lentera
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(0.55, th.bgMid);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Pendar cahaya lentera hangat dari atas
    const light = ctx.createRadialGradient(w * 0.5, h * 0.18, 4, w * 0.5, h * 0.48, w * 0.65);
    light.addColorStop(0, th.glow + '44');
    light.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);

    // Balok kayu penyangga & rel atas
    ctx.fillStyle = '#4a2b14';
    ctx.fillRect(0, h * 0.17, w, 9);
    ctx.fillStyle = '#2d190b';
    ctx.fillRect(0, h * 0.17 + 7, w, 3);

    // Bongkahan emas & kristal di dasar preview
    ctx.beginPath();
    ctx.arc(w * 0.24, h * 0.82, 14, 0, TAU);
    ctx.fillStyle = '#f5b82e';
    ctx.fill();
    ctx.strokeStyle = '#9e5d06';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawStar(ctx, w * 0.21, h * 0.77, 4, 1.5, 4, t * 2, '#fff9cc');

    // Kristal kanan bawah
    ctx.beginPath();
    ctx.moveTo(w * 0.78, h * 0.7);
    ctx.lineTo(w * 0.85, h * 0.8);
    ctx.lineTo(w * 0.78, h * 0.91);
    ctx.lineTo(w * 0.71, h * 0.8);
    ctx.closePath();
    ctx.fillStyle = id === 'berlian' ? '#59ecff' : '#c06bff';
    ctx.fill();
    ctx.strokeStyle = '#ffffffaa';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Mesin derek & capit mengayun mulus
    const cx = w * 0.5;
    const cy = h * 0.21;
    const swing = Math.sin(t * 2.1) * 0.55;
    const len = h * 0.36 + Math.sin(t * 1.4) * 8;
    const tipX = cx + Math.sin(swing) * len;
    const tipY = cy + Math.cos(swing) * len;

    drawChain(ctx, id, cx, cy, tipX, tipY, t, {});
    drawWinch(ctx, id, cx, cy, t * 1.8, t, {});
    drawClaw(ctx, id, tipX, tipY, swing, 0.55 + Math.sin(t * 3) * 0.25, t, {});

    // Efek partikel khas tiap skin di preview
    for (let i = 0; i < 6; i++) {
      const phase = (t * 0.55 + i * 0.17) % 1;
      if (id === 'magma') {
        const px = tipX + Math.sin(t * 4 + i * 1.9) * 28;
        const py = tipY + 12 - phase * 42;
        drawSpark(ctx, id, { x: px, y: py, size: 3.2 * (1 - phase * 0.4), alpha: 1 - phase, color: th.spark[i % 3] });
      } else if (id === 'berlian') {
        const px = tipX + Math.cos(t * 2.4 + i * 1.1) * 32;
        const py = tipY + Math.sin(t * 2.4 + i * 1.1) * 18;
        drawSpark(ctx, id, { x: px, y: py, size: 3.6, rot: t * 2 + i, alpha: 0.75, color: th.spark[i % 3] });
      } else if (id === 'naga') {
        const a = i * (TAU / 6) + t * 1.4;
        const px = tipX + Math.cos(a) * (16 + phase * 22);
        const py = tipY + Math.sin(a) * (12 + phase * 16);
        drawSpark(ctx, id, { x: px, y: py, size: 3.6, rot: t * 3 + i, alpha: 1 - phase * 0.7, color: '#ffd447', coin: i % 2 === 0 });
      } else {
        const px = w * (0.15 + ((i * 0.17) % 0.7));
        const py = h * (0.4 + Math.sin(t * 1.8 + i) * 0.16);
        drawSpark(ctx, id, { x: px, y: py, size: 2.6, rot: t + i, alpha: 0.55, color: th.spark[i % 3] });
      }
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      color: th.primary,
      secondary: th.secondary,
      chainColor: th.chain,
      sparkColors: th.spark,
      drawWinch: (ctx, cx, cy, gearAngle, time, opts) => drawWinch(ctx, id, cx, cy, gearAngle, time, opts),
      drawChain: (ctx, x1, y1, x2, y2, time, opts) => drawChain(ctx, id, x1, y1, x2, y2, time, opts),
      drawClaw: (ctx, x, y, angle, openAmt, time, opts) => drawClaw(ctx, id, x, y, angle, openAmt, time, opts),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('tambang-kilau', data, preview);
})();
