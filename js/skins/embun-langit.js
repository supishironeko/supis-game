/* Empat wujud embun. Toko dan permainan memakai penggambar yang sama. */
(function () {
  'use strict';
  const { Supis } = window;
  const { sin, cos } = Math;
  const TAU = Math.PI * 2;
  const outline = '#213256';
  const prism = ['#ff537b', '#ff994e', '#ffe957', '#86ed91', '#53e7fb', '#6998ff', '#de84ff'];
  const shell = new Path2D('M0 -27C5 -16 21 -12 21 1A21 20 0 0 1 -21 1C-21 -12 -5 -16 0 -27Z');
  const crescent = new Path2D('M9 -9A11 11 0 1 0 9 9A9 9 0 0 1 9 -9Z');
  const star = new Path2D('M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6Z');
  const diamond = new Path2D('M0 -9L7 0 0 9 -7 0Z');
  const leaf = new Path2D('M0 0Q-4 -13 -15 -10Q-13 1 0 0Z');
  const petal = new Path2D('M0 6C-10 -7 -1 -8 0 -5C2 -8 10 -7 0 6Z');
  const highlight = new Path2D('M-16 1Q-17 -8 -6 -14Q-2 -10 -11 -5Q-13 1 -16 1');
  const belly = new Path2D('M-18 4Q-6 15 7 9Q13 6 18 2Q16 18 0 18Q-14 18 -18 4');

  function fill(ctx, path, paint, edge = null, weight = 1) {
    ctx.fillStyle = paint;
    ctx.fill(path);
    if (edge) {
      ctx.lineWidth = weight;
      ctx.strokeStyle = edge;
      ctx.stroke(path);
    }
  }

  function oval(ctx, x, y, w, h, paint) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, TAU);
    ctx.fillStyle = paint;
    ctx.fill();
  }

  function stamp(ctx, path, x, y, rotation, size, color, line = null) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size, size);
    fill(ctx, path, color, line, 1.8);
    ctx.restore();
  }

  function trail(ctx, skin, trace, time) {
    if (trace.length < 2 || Supis.reducedMotion) return;
    ctx.save();
    ctx.lineCap = 'round';
    const colors = skin.id === 'pelangi' ? prism : [skin.light];
    colors.forEach((color, stripe) => {
      const offset = (stripe - (colors.length - 1) / 2) * 2.4;
      ctx.strokeStyle = color;
      for (let i = 1; i < trace.length; i++) {
        const a = trace[i - 1], b = trace[i];
        const p = i / trace.length;
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const x = -sin(angle) * offset, y = cos(angle) * offset;
        ctx.lineWidth = colors.length === 1 ? 15 * p : 2.8;
        ctx.globalAlpha = p * (colors.length === 1 ? 0.46 : 0.85);
        ctx.beginPath();
        ctx.moveTo(a.x + x, a.y + y);
        ctx.lineTo(b.x + x, b.y + y);
        ctx.stroke();
      }
    });
    if (skin.id !== 'pagi') {
      const glyph = skin.id === 'senja' ? petal : skin.id === 'bulan' ? star : diamond;
      for (let i = 0; i < trace.length; i += 3) {
        const p = trace[i];
        const side = i % 2 ? 1 : -1;
        ctx.globalAlpha = 0.25 + 0.75 * i / trace.length;
        stamp(ctx, glyph, p.x + side * 16, p.y + 10 * sin(i + time * 3),
          i + time * 2, 0.65, i % 2 ? skin.light : '#fff');
      }
    }
    ctx.restore();
  }

  function draw(ctx, skin, x, y, angle, time, trace) {
    trail(ctx, skin, trace, time);
    const t = Supis.reducedMotion ? 0 : time;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 43);
    glow.addColorStop(0, skin.light);
    glow.addColorStop(1, skin.light + '00');
    oval(ctx, 0, 0, 43, 43, glow);

    // Aksesori yang mengikuti ayunan.
    if (skin.id === 'pagi') {
      stamp(ctx, leaf, 1, -18, 0.22 + 0.16 * sin(t * 4), 0.9, '#81f485', outline);
      stamp(ctx, leaf, 1, -18, 1.92 + 0.13 * sin(t * 4), 0.72, '#d9ff7b', outline);
    } else if (skin.id === 'senja') {
      for (let i = 0; i < 8; i++) {
        const a = t * 0.65 + i * TAU / 8;
        stamp(ctx, petal, 21 * cos(a), 21 * sin(a), a + Math.PI / 2, 1.72,
          i % 2 ? '#ffcb42' : '#ff8272', '#8e3547');
      }
    } else if (skin.id === 'bulan') {
      stamp(ctx, crescent, -11, -9, -0.6, 1.95, '#ffef9b', outline);
      stamp(ctx, star, 21, -15, t, 1.15, '#fff6b3', outline);
    } else {
      for (let i = 0; i < 7; i++) {
        const a = t * 1.8 + TAU * i / 7;
        stamp(ctx, diamond, cos(a) * 26, sin(a) * 26, a + Math.PI / 2, 0.68, prism[i], outline);
      }
    }

    const glass = ctx.createLinearGradient(0, -17, 0, 18);
    glass.addColorStop(0, '#fff');
    glass.addColorStop(0.42, skin.light);
    glass.addColorStop(1, skin.deep);
    fill(ctx, shell, glass, outline, 3.2);
    fill(ctx, belly, '#ffffff50');
    fill(ctx, highlight, '#ffffffda');
    oval(ctx, 11, -9, 2.8, 2.4, '#ffffffd9');
    const blink = t % 4 > 3.87;
    for (const side of [-1, 1]) {
      oval(ctx, side * 13, 6, 4.2, 2.7, '#fc7194cd');
      oval(ctx, side * 8, 1, 2.45, blink ? 0.6 : 3.6, outline);
      if (!blink) oval(ctx, side * 8 - 0.4, -0.3, 0.88, 0.98, '#fff');
    }
    ctx.beginPath();
    ctx.arc(0, 4, 3.2, 0.2, Math.PI - 0.2);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  const data = {};
  for (const [id, light, deep, sky] of [
    ['pagi', '#8cfcff', '#1884ef', '#146594'],
    ['senja', '#fff590', '#ff772b', '#a63c62'],
    ['bulan', '#eccbff', '#9354ed', '#3d297d'],
    ['pelangi', '#fcfcff', '#49d7f6', '#384bb0'],
  ]) {
    data[id] = { id, light, deep, sky, draw };
  }

  function preview(ctx, w, h, id, time) {
    const skin = data[id];
    const t = Supis.reducedMotion ? 0 : time;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#141d45');
    sky.addColorStop(1, skin.sky);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    const scale = Math.min(w / 148, h / 110);
    ctx.scale(scale, scale);
    for (let i = 0; i < 21; i++) {
      stamp(ctx, star, (i * 73 % 150) - 75, (i * 41 % 110) - 55, 0, 0.45 + 0.24 * sin(t * 2 + i), '#ffffff9c');
    }
    for (const side of [1, -1]) {
      for (let i = 0; i < 5; i++) {
        const x = side * (44 + i * 10);
        oval(ctx, x, 58 + 9 * cos(i * 2), 21, 14, '#191e509a');
        stamp(ctx, leaf, x, 52 + 8 * sin(i), side * 0.3, 1.2, '#ffffff47');
      }
    }
    const trace = [];
    for (let i = 18; i >= 0; i--) {
      const a = 0.34 * sin(t * 1.7 - i * 0.07);
      trace.push({ x: 89 * sin(a), y: 90 * cos(a) - 86 });
    }
    const { x, y } = trace[trace.length - 1];
    ctx.beginPath();
    ctx.moveTo(0, -86);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#fff2be';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    draw(ctx, skin, x, y, -0.34 * sin(t * 1.7), t, trace);
    ctx.restore();
  }

  Supis.skins.define('embun-langit', data, preview);
})();
