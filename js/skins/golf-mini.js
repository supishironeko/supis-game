/* Golf Mini • 4 skin bola tropis animatif (tanpa Path2D).
   putih (Bola Klasik), api (Bola Meteor), pantai (Bola Pantai), emas (Bola Emas Juara). */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const THEMES = {
    putih: {
      accent: '#ffffff',
      rim: '#cbd8e6',
      trail: ['#ffffff', '#e6f9ff', '#c8f0ff'],
      particles: ['#ffffff', '#e4f7ff', '#a8e6ff'],
    },
    api: {
      accent: '#ff6a2b',
      rim: '#ffd152',
      trail: ['#fff08a', '#ff8a2b', '#ff3b24', '#3b2824'],
      particles: ['#fff08a', '#ff7a24', '#ff3b24', '#5c4743'],
    },
    pantai: {
      accent: '#ff5268',
      rim: '#38d9ff',
      trail: ['#7ef4ff', '#ffffff', '#ffd94a', '#ff6478'],
      particles: ['#5be9ff', '#ffffff', '#ffe052', '#ff5c74', '#4ee06a'],
    },
    emas: {
      accent: '#ffd447',
      rim: '#fff5b8',
      trail: ['#fff7bf', '#ffd447', '#ff9b24', '#ff5e8a', '#4be8ff'],
      particles: ['#fff6b8', '#ffd447', '#ff6688', '#52e8ff', '#78f56c'],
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

  function drawDroplet(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -size * 1.25);
    ctx.quadraticCurveTo(size * 0.9, size * 0.15, 0, size);
    ctx.quadraticCurveTo(-size * 0.9, size * 0.15, 0, -size * 1.25);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawTrail(ctx, id, trail, r, time, speed) {
    if (!trail || trail.length < 2) return;
    const sp = speed || 0;
    ctx.save();

    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const f = (i + 1) / trail.length;
      const rad = Math.max(1.5, r * (0.24 + f * 0.68));

      if (id === 'api') {
        const fastBoost = Math.min(1, sp / 240);
        // Kepulan asap gelap di belakang saat meluncur kencang
        if (i < trail.length * 0.65) {
          ctx.globalAlpha = f * (0.28 + fastBoost * 0.28);
          ctx.fillStyle = '#382a2a';
          ctx.beginPath();
          ctx.arc(p.x + Math.sin(time * 9 + i) * 2.4, p.y + Math.cos(time * 8 + i) * 2.2, rad * 1.22, 0, TAU);
          ctx.fill();
        }
        // Lidah api menyala di depan jejak
        ctx.globalAlpha = f * (0.55 + fastBoost * 0.35);
        ctx.fillStyle = f > 0.72 ? '#fff08a' : f > 0.42 ? '#ff8426' : '#e6331e';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * (0.75 + fastBoost * 0.38), 0, TAU);
        ctx.fill();
      } else if (id === 'pantai') {
        // Cipratan air & gelembung pantai berkilau
        ctx.globalAlpha = f * 0.62;
        const side = i % 2 === 0 ? 1 : -1;
        const spread = (1 - f) * 7;
        const ox = Math.cos(time * 5 + i * 1.3) * spread * side;
        const oy = Math.sin(time * 5 + i * 1.3) * spread;
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#6ef2ff';
        ctx.beginPath();
        ctx.arc(p.x + ox, p.y + oy, rad * 0.62, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#ffffffaa';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (id === 'emas') {
        // Kilau emas dan pita konfeti meriah
        ctx.globalAlpha = f * 0.7;
        ctx.fillStyle = f > 0.6 ? '#ffe878' : '#ffb82e';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.78, 0, TAU);
        ctx.fill();
        if (i % 2 === 0) {
          const cols = THEMES.emas.particles;
          ctx.save();
          ctx.translate(p.x + Math.sin(i * 2.1 + time * 6) * 5, p.y + Math.cos(i * 1.7 + time * 5) * 5);
          ctx.rotate(time * 4 + i);
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(-2.5, -1.4, 5, 2.8);
          ctx.restore();
        }
      } else {
        // Bola klasik: jejak angin putih bersih
        ctx.globalAlpha = f * 0.34;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.68, 0, TAU);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawBall(ctx, id, x, y, r, time, opts) {
    const o = opts || {};
    const spin = o.spin || 0;
    const speed = o.speed || 0;
    const scale = o.scale !== undefined ? o.scale : 1;
    const rr = Math.max(1.5, r * scale);

    ctx.save();
    ctx.translate(x, y);

    // Bayangan halus di atas rumput
    if (scale > 0.45) {
      ctx.fillStyle = 'rgba(8, 42, 22, 0.32)';
      ctx.beginPath();
      ctx.ellipse(2.2 * scale, 3.2 * scale, rr * 1.02, rr * 0.86, 0, 0, TAU);
      ctx.fill();
    }

    // Aura luar khusus skin berbayar
    if (id === 'api') {
      const glowR = rr * (1.75 + Math.min(0.65, speed / 420));
      const aura = ctx.createRadialGradient(0, 0, rr * 0.4, 0, 0, glowR);
      aura.addColorStop(0, 'rgba(255, 200, 72, 0.72)');
      aura.addColorStop(0.55, 'rgba(255, 82, 28, 0.36)');
      aura.addColorStop(1, 'rgba(255, 50, 16, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, TAU);
      ctx.fill();
    } else if (id === 'emas') {
      const glowR = rr * 1.95;
      const aura = ctx.createRadialGradient(0, 0, rr * 0.35, 0, 0, glowR);
      aura.addColorStop(0, 'rgba(255, 240, 140, 0.75)');
      aura.addColorStop(0.55, 'rgba(255, 198, 46, 0.32)');
      aura.addColorStop(1, 'rgba(255, 190, 36, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, TAU);
      ctx.fill();
    } else if (id === 'pantai') {
      const aura = ctx.createRadialGradient(0, 0, rr * 0.5, 0, 0, rr * 1.55);
      aura.addColorStop(0, 'rgba(110, 242, 255, 0.38)');
      aura.addColorStop(1, 'rgba(110, 242, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, rr * 1.55, 0, TAU);
      ctx.fill();
    }

    if (id === 'putih') {
      // Bola golf klasik putih berlesung
      const grad = ctx.createRadialGradient(-rr * 0.32, -rr * 0.32, rr * 0.12, 0, 0, rr);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.68, '#f1f6fa');
      grad.addColorStop(1, '#c3d2e0');
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#99adc0';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Lesung halus yang ikut berputar saat bola menggelinding
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, rr - 1, 0, TAU);
      ctx.clip();
      ctx.fillStyle = 'rgba(130, 152, 174, 0.36)';
      for (let i = 0; i < 6; i++) {
        const a = spin + (i * TAU) / 6;
        const dx = Math.cos(a) * rr * 0.5;
        const dy = Math.sin(a) * rr * 0.5;
        ctx.beginPath();
        ctx.arc(dx, dy, rr * 0.14, 0, TAU);
        ctx.fill();
      }
      ctx.restore();

      // Kilau spekular
      ctx.beginPath();
      ctx.arc(-rr * 0.3, -rr * 0.32, rr * 0.25, 0, TAU);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fill();
    } else if (id === 'api') {
      // Bola Meteor magma retak menyala
      const grad = ctx.createRadialGradient(-rr * 0.25, -rr * 0.25, rr * 0.1, 0, 0, rr);
      grad.addColorStop(0, '#fff49c');
      grad.addColorStop(0.38, '#ff7d24');
      grad.addColorStop(0.78, '#b82114');
      grad.addColorStop(1, '#4a1210');
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#ffcf5c';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Retakan lava berpijar berputar
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, rr - 0.8, 0, TAU);
      ctx.clip();
      ctx.rotate(spin * 0.85 + time * 0.6);
      ctx.strokeStyle = '#fff08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-rr * 0.75, -rr * 0.15);
      ctx.lineTo(-rr * 0.15, rr * 0.12);
      ctx.lineTo(rr * 0.65, -rr * 0.3);
      ctx.moveTo(-rr * 0.15, rr * 0.12);
      ctx.lineTo(rr * 0.28, rr * 0.72);
      ctx.stroke();
      ctx.restore();

      // Lidah api kecil di sisi belakang saat melaju
      drawStar(ctx, -rr * 0.22, -rr * 0.22, rr * 0.36, rr * 0.16, 4, time * 5, '#ffffff');
    } else if (id === 'pantai') {
      // Bola Pantai 6 panel warna tropis berputar
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.clip();

      const panelColors = ['#ff4f66', '#ffffff', '#ffd83d', '#ffffff', '#22b8f0', '#ffffff'];
      const rot = spin + time * 1.1;
      for (let i = 0; i < 6; i++) {
        const a0 = rot + (i * TAU) / 6;
        const a1 = a0 + TAU / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rr + 1, a0, a1);
        ctx.closePath();
        ctx.fillStyle = panelColors[i];
        ctx.fill();
      }

      // Kancing tengah kuning-putih bola pantai
      ctx.beginPath();
      ctx.arc(0, 0, rr * 0.28, 0, TAU);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 80, 110, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Bayangan bola 3D di pinggir bawah
      const shade = ctx.createRadialGradient(-rr * 0.3, -rr * 0.3, rr * 0.1, 0, 0, rr);
      shade.addColorStop(0, 'rgba(255,255,255,0.45)');
      shade.addColorStop(0.6, 'rgba(255,255,255,0)');
      shade.addColorStop(1, 'rgba(12, 48, 72, 0.34)');
      ctx.fillStyle = shade;
      ctx.fillRect(-rr, -rr, rr * 2, rr * 2);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    } else {
      // Bola Emas Juara 24K berkilau
      const grad = ctx.createRadialGradient(-rr * 0.32, -rr * 0.32, rr * 0.08, 0, 0, rr);
      grad.addColorStop(0, '#fffce0');
      grad.addColorStop(0.35, '#ffe36e');
      grad.addColorStop(0.72, '#eba51a');
      grad.addColorStop(1, '#995806');
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#fff5b8';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Cincin kilau berputar
      ctx.strokeStyle = 'rgba(255, 250, 196, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, rr * 1.28, time * 2.8, time * 2.8 + Math.PI * 0.9);
      ctx.stroke();

      // Bintang juara di tengah
      drawStar(ctx, 0, 0, rr * 0.56, rr * 0.24, 5, spin * 0.4 + time * 0.9, '#fffce0');
      // Kilau bintang sudut atas
      const twinkle = 0.7 + 0.3 * Math.sin(time * 7);
      drawStar(ctx, -rr * 0.45, -rr * 0.45, rr * 0.36 * twinkle, rr * 0.12 * twinkle, 4, time * 2, '#ffffff');
    }

    ctx.restore();
  }

  function drawParticle(ctx, id, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (p.kind === 'water' || (id === 'pantai' && p.kind === 'skin')) {
      drawDroplet(ctx, p.x, p.y, p.size * 1.1, p.rot || 0, p.color);
    } else if (p.kind === 'confetti' || (id === 'emas' && p.kind === 'skin')) {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.9, -p.size * 0.45, p.size * 1.8, p.size * 0.9);
    } else if (p.kind === 'star') {
      drawStar(ctx, p.x, p.y, p.size * 1.3, p.size * 0.48, 4, p.rot || 0, p.color);
    } else if (id === 'api' && p.kind === 'skin') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.15, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const t = time || 0;
    ctx.save();

    // Latar laut pirus tropis berkilau
    const sea = ctx.createLinearGradient(0, 0, 0, h);
    sea.addColorStop(0, '#1eb4d4');
    sea.addColorStop(1, '#1284a8');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);

    // Riak ombak halus di laut
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const wy = h * (0.14 + i * 0.24);
      const wx = ((i * 55 + t * 18) % (w + 40)) - 20;
      ctx.beginPath();
      ctx.moveTo(wx - 16, wy);
      ctx.quadraticCurveTo(wx, wy - 4, wx + 16, wy);
      ctx.stroke();
    }

    // Pulau pasir & rumput bergaris
    const ix = w * 0.1;
    const iy = h * 0.16;
    const iw = w * 0.8;
    const ih = h * 0.68;

    // Buih pantai & pasir luar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(ix - 5, iy - 5, iw + 10, ih + 10);
    ctx.fillStyle = '#f2d98c';
    ctx.fillRect(ix - 2, iy - 2, iw + 4, ih + 4);

    // Rumput bergaris dua warna
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
    const stripeW = Math.max(12, iw / 7);
    for (let s = 0; s < 8; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#4fc244' : '#43b339';
      ctx.fillRect(ix + s * stripeW, iy, stripeW + 1, ih);
    }
    ctx.restore();

    // Pembatas kayu-putih pulau
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(ix, iy, iw, ih);
    ctx.strokeStyle = '#c88c4a';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(ix, iy, iw, ih);

    // Lubang & bendera merah berkibar di sisi kanan
    const cupX = ix + iw * 0.82;
    const cupY = iy + ih * 0.5;
    ctx.beginPath();
    ctx.arc(cupX, cupY, 8.5, 0, TAU);
    ctx.fillStyle = '#18361c';
    ctx.fill();
    ctx.strokeStyle = '#f0f7f2';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Tiang & bendera berkibar
    const wave = Math.sin(t * 5) * 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cupX, cupY);
    ctx.lineTo(cupX, cupY - 28);
    ctx.stroke();
    ctx.fillStyle = '#f03e3e';
    ctx.beginPath();
    ctx.moveTo(cupX, cupY - 28);
    ctx.quadraticCurveTo(cupX + 9, cupY - 25 + wave, cupX + 18, cupY - 22);
    ctx.lineTo(cupX, cupY - 16);
    ctx.closePath();
    ctx.fill();

    // Gerak bola meluncur berulang ke arah lubang dengan jejak khas skin
    const cycle = (t * 0.65) % 1;
    const ease = 1 - Math.pow(1 - cycle, 2.2);
    const startX = ix + iw * 0.16;
    const endX = cupX - 18;
    const bx = startX + (endX - startX) * ease;
    const by = iy + ih * 0.5 + Math.sin(cycle * Math.PI * 2) * (ih * 0.14);
    const ballR = Math.max(7.5, Math.min(w, h) * 0.068);

    const trail = [];
    for (let i = 7; i >= 1; i--) {
      const ct = Math.max(0, cycle - i * 0.036);
      const ce = 1 - Math.pow(1 - ct, 2.2);
      trail.push({
        x: startX + (endX - startX) * ce,
        y: iy + ih * 0.5 + Math.sin(ct * Math.PI * 2) * (ih * 0.14),
      });
    }

    drawTrail(ctx, id, trail, ballR, t, 320);
    drawBall(ctx, id, bx, by, ballR, t, { spin: t * 6.5, speed: 320, scale: 1 });

    // Hiasan khas tambahan di preview agar 4 skin tampak sangat kontras
    if (id === 'api') {
      for (let i = 0; i < 4; i++) {
        const px = bx - 10 - i * 8;
        const py = by + Math.sin(t * 7 + i * 2) * 7;
        ctx.fillStyle = i % 2 ? '#ff8826' : '#ffe86b';
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'pantai') {
      for (let i = 0; i < 4; i++) {
        const a = t * 2.5 + i * 1.5;
        drawDroplet(ctx, bx - 8 + Math.cos(a) * 14, by + Math.sin(a) * 12, 3.2, a, i % 2 ? '#7ef4ff' : '#ffffff');
      }
    } else if (id === 'emas') {
      const cols = THEMES.emas.particles;
      for (let i = 0; i < 6; i++) {
        const px = ix + iw * (0.2 + ((i * 0.19 + t * 0.12) % 0.68));
        const py = iy + ih * (0.18 + ((i * 0.29 + t * 0.18) % 0.64));
        drawStar(ctx, px, py, 3.8, 1.5, 4, t * 3 + i, cols[i % cols.length]);
      }
    }

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(THEMES)) {
    const th = THEMES[id];
    data[id] = {
      id,
      accent: th.accent,
      particleColors: th.particles,
      drawTrail: (ctx, trail, r, time, speed) => drawTrail(ctx, id, trail, r, time, speed),
      drawBall: (ctx, x, y, r, time, opts) => drawBall(ctx, id, x, y, r, time, opts),
      drawParticle: (ctx, p) => drawParticle(ctx, id, p),
    };
  }

  skins.define('golf-mini', data, preview);
})();
