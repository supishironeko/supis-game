/* Ikan pemain dan pratinjau toko. Wujud dan aksesori tidak mengubah area tabrakan. */
(function () {
  'use strict';

  const { skins, reducedMotion } = window.Supis;
  const ink = '#0b2242';
  const TAU = Math.PI * 2;
  const P = (d) => new Path2D(d);
  const BODY = [
    P('M-36 -6 C-14 -31 22 -36 36 -12 C47 8 32 27 9 28 Q-13 30 -36 6Z'),
    P('M-38 -5 C-10 -28 20 -39 38 -11 Q44 0 37 13 Q17 39 -38 6Z'),
    P('M-40 -5 C-22 -19 14 -40 38 -10 Q42 -5 40 12 Q10 38 -40 6Z'),
    P('M-42 -6 C-23 -15 16 -41 39 -9 L42 10 Q29 34 -19 18 L-42 6Z'),
    P('M-48 -6 C-16 -14 14 -45 39 -12 L42 5 Q37 32 8 28 Q-13 27 -48 7Z'),
  ];
  const tails = {
    karang: P('M6 0 Q-27 -30 -31 -15 Q-36 10 -30 19 Q-23 24 6 0Z'),
    bara: P('M5 0 Q-7 -5 -29 -26 Q-31 -12 -22 0 Q-33 15 -27 20 Q-9 10 5 0Z'),
    ubur: P('M5 0 C-13 -23 -23 -5 -43 -25 Q-41 -5 -24 1 Q-42 14 -44 22 C-23 9 -10 23 5 0Z'),
    naga: P('M5 0 Q-19 -26 -36 -23 L-26 -12 L-41 -11 L-26 1 L-42 7 L-23 10 L-32 23 Q-12 17 5 0Z'),
  };
  const crests = [
    P('M-18 -13 Q-13 -37 6 -31 L12 -16Z'),
    P('M-25 -10 Q-25 -32 -21 -39 Q-3 -37 10 -15Z'),
    P('M-31 -10 L-35 -27 L-22 -24 Q-22 -36 -25 -41 Q-2 -35 10 -13Z'),
    P('M-39 -4 L-53 -25 L-32 -18 L-36 -36 L-14 -27 L-16 -43 Q2 -37 11 -17Z'),
    P('M-43 -4 L-67 -23 L-39 -17 L-54 -37 L-25 -25 L-34 -46 L-9 -32 L-15 -51 Q10 -35 14 -13Z'),
  ];
  const belly = P('M-38 7 Q-19 14 1 8 Q20 1 43 4 L50 36 L-38 36Z');
  const fins = [
    P('M0 0 Q-23 1 -18 12 Q-15 21 0 5Z'),
    P('M0 0 Q-14 -4 -30 12 Q-27 26 0 6Z'),
    P('M0 0 Q-25 -1 -43 24 Q-12 23 0 6Z'),
    P('M1 -2 Q-23 0 -47 27 L-26 22 L-29 28 Q-8 25 1 3Z'),
    P('M0 -2 Q-27 -1 -61 34 L-39 27 L-46 37 L-25 29 L-28 35 Q-9 28 2 6Z'),
  ];
  const wing = P('M0 0 C-14 -6 -37 18 -53 11 C-46 35 -20 30 0 6Z');
  const horn = P('M7 -18 Q-5 -24 -9 -44 Q-1 -35 8 -34 L4 -44 Q10 -38 17 -32 L21 -24 L19 -17Z');
  const stripe = P('M-19 -29 Q-7 -15 -15 19 L-26 17 Q-16 -6 -31 -21Z M-2 -36 Q13 -25 7 7 L0 12 Q4 -12 -12 -26Z');
  const flame = P('M-45 0 L-9 -13 L-17 -6 L9 -15 L-4 0 L-1 -6 L-21 2 L-17 -3Z');
  const glint = P('M-5 0 Q0 -1 0 -6 Q1 0 5 0 Q0 1 0 6 Q-1 0 -5 0');
  const brow = P('M9 -16 L29 -11 L26 -8 L12 -10Z');
  const mouth = P('M17 5 Q27 8 41 0 Q33 14 24 14Z');
  const teeth = P('M22 6 L26 10 L27 6 L31 10 L33 4 L36 7 L38 2Z M28 13 L30 10 L32 12Z');
  const smile = P('M26 8 Q30 12 35 7');
  const wave = P('M-29 -4 Q-15 -8 -6 -6 Q-17 -4 -29 -4');
  const whisker = P('M35 12 C18 13 9 31 -6 32 S-30 30 -41 42');

  function paint(ctx, shape, color, edge = ink, width = 2.5) {
    if (color) {
      ctx.fillStyle = color;
      ctx.fill(shape);
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.stroke(shape);
    }
  }

  function dot(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function ramp(ctx, start, end, a, b, c) {
    const gradient = ctx.createLinearGradient(0, start, 0, end);
    gradient.addColorStop(0, a);
    gradient.addColorStop(0.53, b);
    gradient.addColorStop(1, c);
    return gradient;
  }

  function drawTrail(ctx, skin, t) {
    if (skin.id === 'bara') {
      const halo = ctx.createRadialGradient(-54, 0, 0, -54, 0, 48);
      halo.addColorStop(0, '#ffe35ccd');
      halo.addColorStop(1, '#ff5b0200');
      dot(ctx, -54, 0, 48, halo);
      for (let i = 0; i < 12; i++) {
        const a = (t * 0.85 + i / 12) % 1;
        const y = 11 * Math.sin(i * 7.7 + a * 2) - a * a * 23;
        dot(ctx, -52 - a * 58, y, 3 * (1 - a), i % 2 ? '#ffff76' : '#ff8332');
      }
    }
    if (skin.id === 'ubur') {
      for (let i = 0; i < 3; i++) {
        const dy = Math.sin(t * 4 + i) * 16;
        ctx.beginPath();
        ctx.moveTo(-44, 0);
        ctx.bezierCurveTo(-69, dy * 2, -93, -dy * 1.6, -109 + i * 5, dy * 0.6);
        ctx.strokeStyle = ['#65fffd', '#cc94ff', '#fd7cea'][i];
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    if (skin.id === 'naga') {
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.translate(-61 + 13 * i, (i % 2 ? -1 : 1) * (22 + 5 * Math.cos(i * 5)));
        const size = 0.7 + 0.65 * Math.sin(i * 2 + t * 5);
        ctx.scale(size, size);
        paint(ctx, glint, '#ffec84', null);
        ctx.restore();
      }
    }
  }

  /* Ujung mulut ada di (40, 0), pangkal ekor di (-36, 0). */
  function draw(ctx, skin, level, time, bite = 0, fast = false) {
    const t = reducedMotion ? 0 : time;
    const flex = Math.sin(t * (fast ? 16 : 8));
    const big = level >= 3;
    const dragon = skin.id === 'naga';
    const ray = skin.id === 'ubur';
    const white = '#fffde4';
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    drawTrail(ctx, skin, t);
    ctx.save();
    ctx.translate(-35 - level * 2, 0);
    ctx.rotate(flex * 0.25);
    ctx.scale(0.8 + 0.08 * level, 0.87 + 0.1 * level);
    paint(ctx, tails[skin.id], ramp(ctx, -22, 22, skin.light, skin.main, skin.shade));
    paint(ctx, wave, skin.glow, null);
    ctx.restore();

    const finPaint = ramp(ctx, -46, -9, skin.glow, skin.accent, skin.shade);
    paint(ctx, crests[level], finPaint);
    if (level === 4) {
      ctx.save();
      ctx.scale(1, -0.85);
      paint(ctx, crests[3], finPaint);
      ctx.restore();
    }
    if (dragon || level === 4) paint(ctx, horn, ramp(ctx, -44, -22, white, '#ffd75a', '#ed7834'));
    // Masing-masing pola dilukis di dalam siluet saja.
    const body = BODY[level];
    ctx.save();
    ctx.clip(body);
    paint(ctx, body, ramp(ctx, -28, 22, skin.light, skin.main, skin.shade), null);
    if (skin.id === 'karang') paint(ctx, stripe, white, ink, 2);
    if (skin.id === 'bara') paint(ctx, flame, '#ffdc4c', '#ff690b', 2);
    if (ray || dragon) {
      for (let i = 0; i < 12; i++) {
        const x = -27 + (i % 5) * 7 + Math.sin(i) * 2;
        const y = Math.floor(i / 5) * 7 - 15;
        const r = 1.85 + 0.65 * Math.sin(i + t * 5);
        if (ray) dot(ctx, x, y, r, i % 2 ? skin.glow : '#f2a5ff');
        else {
          ctx.beginPath();
          ctx.arc(x, y, r + 1.5, -1.2, 1.2);
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = '#fff095';
          ctx.stroke();
        }
      }
    }
    paint(ctx, belly, ramp(ctx, 0, 28, white, '#fff5dc', skin.light), null);
    ctx.restore();
    paint(ctx, body, null);

    ctx.save();
    ctx.translate(1, 6);
    ctx.rotate(0.13 * flex);
    if (ray) {
      ctx.globalAlpha *= 0.8;
      paint(ctx, wing, ramp(ctx, 0, 26, skin.main, skin.accent, skin.glow), skin.glow, 2);
    } else paint(ctx, fins[level], ramp(ctx, -2, 23, skin.accent, skin.glow, skin.shade));
    ctx.restore();

    const eye = level === 0 ? 13 : big ? 8 : 10.5;
    const x = level === 0 ? 15 : 20;
    dot(ctx, x, -6, eye + 1.8, ink);
    dot(ctx, x, -6, eye, big ? skin.glow : '#ffffff');
    dot(ctx, x + 2, -5.5, eye * 0.7, ink);
    dot(ctx, x + 4, -8.8, eye * 0.27, '#ffffff');
    if (level > 1) paint(ctx, brow, ink, null);
    if (level < 2) dot(ctx, x - 6, 9, 3.7, '#ff9593');

    if (level >= 2 || bite) {
      ctx.save();
      ctx.translate(0, 3);
      ctx.scale(1, 0.8 + bite * 0.67);
      paint(ctx, mouth, '#a03248', ink, 2);
      if (level >= 2) paint(ctx, teeth, white, null);
      ctx.restore();
    } else paint(ctx, smile, null, ink, 2.9);
    if (dragon) {
      ctx.translate(1, 1);
      ctx.rotate(0.05 * flex);
      paint(ctx, whisker, null, ink, 3.2);
      paint(ctx, whisker, null, skin.glow, 1.8);
      dot(ctx, -41, 42, 2, '#fff89d');
    }
    ctx.restore();
  }

  function palette(id, light, main, shade, accent, glow) {
    return { id, light, main, shade, accent, glow, draw(ctx, ...args) { draw(ctx, this, ...args); } };
  }
  const fish = {
    karang: palette('karang', '#fff194', '#ff8b31', '#e74232', '#ff683b', '#ffe060'),
    bara: palette('bara', '#ffb131', '#dc3331', '#641943', '#ff561e', '#fff782'),
    ubur: palette('ubur', '#7af9ff', '#695ef2', '#4b248f', '#e086ff', '#67faff'),
    naga: palette('naga', '#92ffb1', '#10b2a3', '#105777', '#fc8d3a', '#ffe88a'),
  };

  skins.define('raja-palung', fish, (ctx, w, h, id, time) => {
    const t = reducedMotion ? 0 : time;
    ctx.save();
    ctx.scale(w / 200, h / 150);
    ctx.fillStyle = ramp(ctx, 0, 150, '#2dbea9', '#116fa3', '#122640');
    ctx.fillRect(0, 0, 200, 150);
    paint(ctx, rays, '#e5ffff21', null);
    for (let i = 0; i < 15; i++) {
      const x = (i * 73 + 13) % 202;
      const y = 155 - ((i * 37.7 + t * (11 + i % 9)) % 166);
      dot(ctx, x, y, 1 + i % 4, '#b7fffa44');
      dot(ctx, x - 0.8, y - 0.8, 0.8, '#b7fffa');
    }
    ctx.translate(123 + Math.sin(t * 1.5) * 4, 75 + Math.sin(t * 2.5) * 4);
    ctx.rotate(-0.07 + Math.sin(t * 2.3) * 0.045);
    ctx.scale(1.14, 1.14);
    fish[id].draw(ctx, 3, t);
    ctx.restore();
  });
  const rays = P('M51 0 H97 L-5 142 H-63Z M108 0 H128 L37 150 H-7Z M142 0 H169 L72 130 H31Z');
})();
