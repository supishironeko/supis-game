/* Labirin Cahaya • 4 skin animatif pahlawan Roh Lentera.
   Tanpa Path2D agar kompatibel di semua konteks canvas dan tes Node. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    lentera: {
      bgTop: '#071222',
      bgBot: '#0e243d',
      wallStroke: '#38f2be',
      wallAccent: '#ffd666',
      primary: '#4bf7c8',
      secondary: '#ffd666',
      core: '#fffdf0',
      glow: '#3cf2be',
      trail: ['#4bf7c8', '#78ffe0', '#ffd666'],
      spark: ['#78ffe0', '#ffd666', '#ffffff'],
    },
    api: {
      bgTop: '#050f26',
      bgBot: '#0c234d',
      wallStroke: '#38c8ff',
      wallAccent: '#78f5ff',
      primary: '#35c6ff',
      secondary: '#7df9ff',
      core: '#f0fdff',
      glow: '#2ab8ff',
      trail: ['#1e7bff', '#35c6ff', '#a8fbff'],
      spark: ['#7df9ff', '#35c6ff', '#ffffff'],
    },
    prisma: {
      bgTop: '#0c1029',
      bgBot: '#1d1842',
      wallStroke: '#66f2d5',
      wallAccent: '#ff7ae2',
      primary: '#74f7ff',
      secondary: '#ff7ae2',
      core: '#ffffff',
      glow: '#b47cff',
      trail: ['#ff6b9d', '#ffd666', '#4bf7c8', '#4dc3ff', '#c07aff'],
      spark: ['#ff7ae2', '#ffd666', '#66f2d5', '#74f7ff'],
    },
    naga: {
      bgTop: '#0a0b1a',
      bgBot: '#1d1633',
      wallStroke: '#f2be49',
      wallAccent: '#b07aff',
      primary: '#ffd15c',
      secondary: '#a86eff',
      core: '#fff5cc',
      glow: '#f2b830',
      trail: ['#4b247a', '#8c52ff', '#ffd15c'],
      spark: ['#ffd15c', '#c394ff', '#fff4b8'],
    },
  };

  function roundedRect(ctx, x, y, w, h, r) {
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

  function drawBolt(ctx, x1, y1, x2, y2, seed, amp, color, width) {
    const segs = 5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const jx = Math.sin(seed * 19.1 + i * 7.3) * amp;
      const jy = Math.cos(seed * 23.7 - i * 5.9) * amp;
      ctx.lineTo(x1 + (x2 - x1) * f + jx, y1 + (y2 - y1) * f + jy);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function drawEyes(ctx, r, dx, dy, time, eyeColor, pupilColor, fierce) {
    const lookX = dx * r * 0.22;
    const lookY = dy * r * 0.22;
    const sep = r * 0.34;
    const ey = -r * 0.1 + lookY * 0.65;
    const blink = Math.sin(time * 2.1) > 0.985 ? 0.18 : 1;

    for (const side of [-1, 1]) {
      const ex = side * sep + lookX * 0.65;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(1, blink);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.22, r * 0.26, 0, 0, TAU);
      ctx.fillStyle = eyeColor;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(dx * r * 0.08, dy * r * 0.08, r * 0.11, 0, TAU);
      ctx.fillStyle = pupilColor;
      ctx.fill();

      // Kilatan mata mungil
      ctx.beginPath();
      ctx.arc(-r * 0.06, -r * 0.08, r * 0.05, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      if (fierce) {
        ctx.strokeStyle = pupilColor;
        ctx.lineWidth = Math.max(1.2, r * 0.11);
        ctx.beginPath();
        ctx.moveTo(-side * r * 0.24, -r * 0.24);
        ctx.lineTo(side * r * 0.18, -r * 0.14);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawTrail(ctx, id, trail, r, time, opts) {
    if (!trail || trail.length < 2) return;
    const th = THEMES[id] || THEMES.lentera;
    const dashing = opts && opts.dash;
    ctx.save();
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const f = (i + 1) / trail.length;
      const rad = Math.max(1.5, r * (0.24 + f * (dashing ? 0.85 : 0.6)));
      ctx.globalAlpha = f * (dashing ? 0.72 : 0.48);

      if (id === 'api') {
        // Lidah api biru bergelombang
        const sway = Math.sin(time * 16 + i * 1.1) * r * 0.18;
        ctx.fillStyle = i % 2 === 0 ? '#27a4ff' : '#8ef9ff';
        ctx.beginPath();
        ctx.arc(p.x + sway, p.y - (1 - f) * 2, rad * 0.95, 0, TAU);
        ctx.fill();
      } else if (id === 'prisma') {
        // Jejak pita pelangi kristal
        const col = th.trail[i % th.trail.length];
        drawStar(ctx, p.x, p.y, rad * 1.05, rad * 0.45, 4, time * 4 + i * 0.6, col);
      } else if (id === 'naga') {
        // Aura bayangan ungu-emas + petir mini
        ctx.fillStyle = i % 3 === 0 ? '#ffd15c' : '#582b99';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.95, 0, TAU);
        ctx.fill();
        if (i > 0 && i % 2 === 0) {
          const prev = trail[i - 1];
          drawBolt(ctx, prev.x, prev.y, p.x, p.y, Math.floor(time * 18) + i, 2.6, '#ffd86b', 1.3);
        }
      } else {
        // Roh Lentera: bintik kunang-kunang hangat
        ctx.fillStyle = i % 2 === 0 ? '#4bf7c8' : '#ffd666';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.72, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPlayer(ctx, id, x, y, r, dirX, dirY, time, opts) {
    const th = THEMES[id] || THEMES.lentera;
    const o = opts || {};
    const dashing = Boolean(o.dash);
    const superOn = Boolean(o.super);
    const invuln = Boolean(o.invuln);
    const dx = dirX || 0;
    const dy = dirY || 0;
    const bob = Math.sin(time * 7.5) * r * 0.08;

    ctx.save();
    ctx.translate(x, y + bob);

    if (invuln && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Cincin aura Lentera Super / Lompat Kilat
    const auraR = r * (dashing ? 2.55 : superOn ? 2.3 : 1.85);
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, auraR);
    if (dashing) {
      aura.addColorStop(0, 'rgba(120, 255, 224, 0.95)');
      aura.addColorStop(0.5, 'rgba(56, 224, 255, 0.42)');
      aura.addColorStop(1, 'rgba(56, 224, 255, 0)');
    } else if (superOn) {
      aura.addColorStop(0, 'rgba(255, 226, 117, 0.92)');
      aura.addColorStop(0.55, 'rgba(75, 247, 200, 0.35)');
      aura.addColorStop(1, 'rgba(75, 247, 200, 0)');
    } else {
      aura.addColorStop(0, th.glow + '88');
      aura.addColorStop(1, th.glow + '00');
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, TAU);
    ctx.fill();

    // Cincin putar saat Super atau Dash
    if (dashing || superOn) {
      ctx.strokeStyle = dashing ? '#8efeff' : '#ffe07a';
      ctx.lineWidth = dashing ? 2.2 : 1.7;
      ctx.beginPath();
      ctx.arc(0, 0, r * (dashing ? 1.48 : 1.34), time * 6, time * 6 + Math.PI * 1.45);
      ctx.stroke();
    }

    if (id === 'api') {
      // Ekor kobaran api biru beranimasi di belakang arah gerak
      const tx = -dx * r * 0.72;
      const ty = -dy * r * 0.72;
      for (let i = 0; i < 3; i++) {
        const flick = Math.sin(time * 18 + i * 2.1) * r * 0.24;
        ctx.fillStyle = i === 0 ? '#1877ff' : i === 1 ? '#38c8ff' : '#a8fbff';
        ctx.beginPath();
        ctx.moveTo(tx * (1.1 + i * 0.25) + flick * 0.6, ty * (1.1 + i * 0.25) - r * 0.45 - i * 1.2);
        ctx.quadraticCurveTo(r * 0.85, -r * 0.2, 0, r * 0.95);
        ctx.quadraticCurveTo(-r * 0.85, -r * 0.2, tx * (1.1 + i * 0.25) + flick * 0.6, ty * (1.1 + i * 0.25) - r * 0.45 - i * 1.2);
        ctx.closePath();
        ctx.fill();
      }
      // Tubuh bola api biru terang
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#7df9ff');
      grad.addColorStop(0.85, '#259dff');
      grad.addColorStop(1, '#1049c9');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#c8fcff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawEyes(ctx, r, dx, dy, time, '#ffffff', '#0b2259', true);
    } else if (id === 'prisma') {
      // Denyut kristal poligonal berputar + kilau pelangi
      const pulse = 1 + Math.sin(time * 8) * 0.06;
      ctx.save();
      ctx.scale(pulse, pulse);
      drawStar(ctx, 0, 0, r * 1.28, r * 0.72, 6, time * 1.8, 'rgba(255, 122, 226, 0.45)');
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, '#ff7ae2');
      grad.addColorStop(0.35, '#ffd666');
      grad.addColorStop(0.68, '#4bf7c8');
      grad.addColorStop(1, '#58c4ff');
      drawStar(ctx, 0, 0, r * 1.12, r * 0.68, 6, -time * 1.2, grad);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Faset tengah berkilau
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.66, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fill();
      ctx.restore();
      drawEyes(ctx, r * 0.96, dx, dy, time, '#ffffff', '#2d145c', false);
    } else if (id === 'naga') {
      // Sambaran petir emas-ungu mengelilingi Naga Bayangan
      const tick = Math.floor(time * 15);
      for (let i = 0; i < 2; i++) {
        const a1 = time * 3 + i * Math.PI;
        const a2 = a1 + 1.3;
        drawBolt(
          ctx,
          Math.cos(a1) * r * 1.25,
          Math.sin(a1) * r * 1.25,
          Math.cos(a2) * r * 1.25,
          Math.sin(a2) * r * 1.25,
          tick + i * 5,
          2.6,
          i === 0 ? '#ffd15c' : '#c084ff',
          1.4
        );
      }

      // Tanduk naga emas melengkung
      ctx.fillStyle = '#ffd15c';
      ctx.strokeStyle = '#6e4300';
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.35, -r * 0.62);
        ctx.quadraticCurveTo(side * r * 0.92, -r * 1.28, side * r * 0.72, -r * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Badan bayangan gelap berpinggir emas
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#4f2c85');
      grad.addColorStop(0.65, '#1d1238');
      grad.addColorStop(1, '#0d091c');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ffd15c';
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Kumis naga berkibar
      ctx.strokeStyle = '#ffe082';
      ctx.lineWidth = 1.3;
      const wv = Math.sin(time * 10) * r * 0.16;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * r * 0.6, r * 0.2);
        ctx.quadraticCurveTo(side * r * 1.05, r * 0.1 + wv, side * r * 1.32, r * 0.38 - wv);
        ctx.stroke();
      }

      drawEyes(ctx, r, dx, dy, time, '#ffe47a', '#30104a', true);
    } else {
      // Roh Lentera (default gratis): lentera roh taman neon lembut & ekspresif
      // Kelopak mahkota lentera di atas
      ctx.fillStyle = '#ffd666';
      roundedRect(ctx, -r * 0.34, -r * 1.16, r * 0.68, r * 0.28, 3);
      ctx.fill();
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Tangkai cahaya atas
      ctx.beginPath();
      ctx.arc(0, -r * 1.26, r * 0.16, 0, TAU);
      ctx.fillStyle = '#fff5c2';
      ctx.fill();

      // Badan lentera bulat bercahaya hijau-mint ke emas
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.12, 0, 0, r * 1.02);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.42, '#80ffe0');
      grad.addColorStop(0.85, '#24d6a8');
      grad.addColorStop(1, '#0f8c74');
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#d4fff3';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rumbai cahaya kecil di bawah lentera
      const sway = Math.sin(time * 9) * r * 0.14;
      ctx.strokeStyle = '#ffd666';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.92);
      ctx.quadraticCurveTo(sway, r * 1.16, -sway * 0.6, r * 1.32);
      ctx.stroke();

      drawEyes(ctx, r, dx, dy, time, '#ffffff', '#08333a', false);
    }

    // Senyum / mulut kecil saat makan
    if (o.chomp && o.chomp > 0) {
      ctx.beginPath();
      ctx.arc(dx * r * 0.12, r * 0.34 + dy * r * 0.08, r * 0.16 * o.chomp, 0, Math.PI);
      ctx.fillStyle = id === 'naga' ? '#ffd15c' : '#063038';
      ctx.fill();
    }

    ctx.restore();
  }

  function drawSpark(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (id === 'api') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size * 1.4);
      ctx.quadraticCurveTo(p.x + p.size, p.y, p.x, p.y + p.size);
      ctx.quadraticCurveTo(p.x - p.size, p.y, p.x, p.y - p.size * 1.4);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'prisma') {
      drawStar(ctx, p.x, p.y, p.size * 1.35, p.size * 0.45, 4, p.rot || 0, p.color);
    } else if (id === 'naga') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - p.size, p.y - p.size * 0.5);
      ctx.lineTo(p.x, p.y + p.size * 0.35);
      ctx.lineTo(p.x + p.size, p.y - p.size * 0.55);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.85, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const th = THEMES[id] || THEMES.lentera;
    const t = time || 0;
    ctx.save();

    // Latar taman labirin tengah malam
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.bgTop);
    bg.addColorStop(1, th.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Dinding labirin neon membulat di atas & bawah lorong
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(13, 35, 62, 0.9)';
    ctx.strokeStyle = th.wallStroke;
    roundedRect(ctx, w * 0.08, h * 0.1, w * 0.34, h * 0.18, 8);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, w * 0.58, h * 0.1, w * 0.34, h * 0.18, 8);
    ctx.fill();
    ctx.stroke();
    roundedRect(ctx, w * 0.14, h * 0.74, w * 0.72, h * 0.16, 8);
    ctx.fill();
    ctx.stroke();

    // Pipa cahaya aksen dalam dinding
    ctx.strokeStyle = th.wallAccent + '88';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h * 0.82);
    ctx.lineTo(w * 0.82, h * 0.82);
    ctx.stroke();

    // Butir cahaya & Lentera Super di lorong
    const laneY = h * 0.5;
    for (let i = 0; i < 6; i++) {
      const dx = w * (0.14 + i * 0.14);
      const isSuper = i === 5;
      const rad = isSuper ? 6 + Math.sin(t * 6) * 1.2 : 2.6;
      ctx.beginPath();
      ctx.arc(dx, laneY, rad, 0, TAU);
      ctx.fillStyle = isSuper ? '#ffd666' : '#a8ffea';
      ctx.fill();
    }

    // Animasi pahlawan meluncur di lorong
    const px = w * 0.45 + Math.sin(t * 2.1) * (w * 0.22);
    const dirX = Math.cos(t * 2.1) >= 0 ? 1 : -1;
    const trail = [];
    for (let i = 6; i >= 1; i--) {
      const tt = t - i * 0.055;
      trail.push({
        x: w * 0.45 + Math.sin(tt * 2.1) * (w * 0.22),
        y: laneY + Math.sin(tt * 5) * 2.5,
      });
    }
    const r = Math.max(11, Math.min(w, h) * 0.115);
    drawTrail(ctx, id, trail, r, t, { dash: false });
    drawPlayer(ctx, id, px, laneY, r, dirX, 0, t, { chomp: (Math.sin(t * 9) + 1) * 0.5 });

    // Penjaga hantu geometris mini mengintip di kanan atas
    const gx = w * 0.82;
    const gy = h * 0.48 + Math.sin(t * 3.4) * 4;
    ctx.beginPath();
    ctx.arc(gx, gy - 2, r * 0.72, Math.PI, 0);
    ctx.lineTo(gx + r * 0.72, gy + r * 0.65);
    ctx.lineTo(gx + r * 0.24, gy + r * 0.42);
    ctx.lineTo(gx - r * 0.24, gy + r * 0.65);
    ctx.lineTo(gx - r * 0.72, gy + r * 0.42);
    ctx.closePath();
    ctx.fillStyle = id === 'api' ? '#ff5d8f' : id === 'naga' ? '#ff9f1c' : '#ff4d6d';
    ctx.fill();
    drawEyes(ctx, r * 0.68, -1, 0, t, '#ffffff', '#121830', false);

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      color: th.primary,
      secondary: th.secondary,
      sparkColors: th.spark,
      drawPlayer: (ctx, x, y, r, dirX, dirY, time, opts) => drawPlayer(ctx, id, x, y, r, dirX, dirY, time, opts),
      drawTrail: (ctx, trail, r, time, opts) => drawTrail(ctx, id, trail, r, time, opts),
      drawSpark: (ctx, p) => drawSpark(ctx, id, p),
    };
  }

  skins.define('labirin-cahaya', data, preview);
})();
