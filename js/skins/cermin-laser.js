/* Cermin Laser - empat laser. Yang berbeda: bentuk sumber sinar, dudukan cermin, warna sinar putih, dan efeknya. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  function ring(ctx, count, outer, inner, turn) {
    ctx.beginPath();
    for (let i = 0; i < count * 2; i++) {
      const a = turn + (i * Math.PI) / count;
      const r = i % 2 ? inner : outer;
      if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }

  function metal(ctx, r, top, low) {
    const g = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, r);
    g.addColorStop(0, top);
    g.addColorStop(1, low);
    return g;
  }

  function disc(ctx, r, color) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  /* Dudukan cermin, berpusat di 0,0 dengan jari-jari r. */
  const bases = {
    dasar(ctx, r) {
      disc(ctx, r, metal(ctx, r, '#7a6b86', '#2f2638'));
      disc(ctx, r * 0.8, '#1d1726');
      ctx.fillStyle = '#ff6b78';
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, r * 0.07, 0, TAU); ctx.fill(); }
    },
    perak(ctx, r) {
      ring(ctx, 6, r * 1.03, r * 0.9, 0);
      ctx.fillStyle = metal(ctx, r, '#8fe8b4', '#125b3a');
      ctx.fill();
      ring(ctx, 6, r * 0.8, r * 0.7, 0);
      ctx.fillStyle = '#0a2a1d';
      ctx.fill();
      ctx.fillStyle = '#58e698';
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate((i * TAU) / 3 + 0.5); ctx.beginPath(); ctx.ellipse(r * 0.84, 0, r * 0.17, r * 0.07, 0.6, 0, TAU); ctx.fill(); ctx.restore(); }
    },
    safir(ctx, r) {
      ring(ctx, 4, r * 1.08, r * 0.86, 0);
      ctx.fillStyle = metal(ctx, r, '#a9d6ff', '#1b3f8f');
      ctx.fill();
      ring(ctx, 4, r * 0.84, r * 0.67, 0);
      ctx.fillStyle = '#0c1b42';
      ctx.fill();
      ctx.strokeStyle = '#6fbcff';
      ctx.lineWidth = 1.4;
      ring(ctx, 4, r * 0.7, r * 0.55, 0);
      ctx.stroke();
    },
    mahkota(ctx, r) {
      ring(ctx, 12, r * 1.06, r * 0.88, 0);
      ctx.fillStyle = metal(ctx, r, '#fff0ad', '#9a6106');
      ctx.fill();
      disc(ctx, r * 0.8, '#2a1534');
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.71, 0, TAU);
      ctx.stroke();
    },
  };

  /* Sumber sinar menghadap ke kanan. */
  const guns = {
    dasar(ctx, r, color) {
      ctx.beginPath();
      ctx.arc(-r * 0.12, 0, r * 0.72, 0, TAU);
      ctx.fillStyle = metal(ctx, r, '#a08fae', '#33293e');
      ctx.fill();
      ctx.fillStyle = metal(ctx, r, '#d8cde0', '#584a66');
      ctx.fillRect(r * 0.2, -r * 0.36, r * 0.72, r * 0.72);
      ctx.fillStyle = '#241c2d';
      ctx.fillRect(r * 0.42, -r * 0.36, r * 0.09, r * 0.72);
      eye(ctx, r, color);
    },
    perak(ctx, r, color) {
      ctx.beginPath();
      ctx.moveTo(r * 0.95, -r * 0.24);
      ctx.quadraticCurveTo(r * 0.1, -r * 1.15, -r * 0.9, -r * 0.2);
      ctx.quadraticCurveTo(-r * 0.66, 0, -r * 0.9, r * 0.2);
      ctx.quadraticCurveTo(r * 0.1, r * 1.15, r * 0.95, r * 0.24);
      ctx.closePath();
      ctx.fillStyle = metal(ctx, r, '#9df2bf', '#0f5a38');
      ctx.fill();
      ctx.strokeStyle = 'rgba(8, 50, 30, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, 0);
      ctx.lineTo(r * 0.8, 0);
      ctx.stroke();
      eye(ctx, r, color);
    },
    safir(ctx, r, color) {
      ctx.beginPath();
      ctx.moveTo(r * 0.98, 0);
      ctx.lineTo(r * 0.1, -r * 0.82);
      ctx.lineTo(-r * 0.86, -r * 0.42);
      ctx.lineTo(-r * 0.86, r * 0.42);
      ctx.lineTo(r * 0.1, r * 0.82);
      ctx.closePath();
      ctx.fillStyle = metal(ctx, r, '#c4e4ff', '#214aa6');
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -r * 0.82);
      ctx.lineTo(-r * 0.12, 0);
      ctx.lineTo(r * 0.1, r * 0.82);
      ctx.stroke();
      eye(ctx, r, color);
    },
    mahkota(ctx, r, color) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, -r * 0.7);
      ctx.lineTo(r * 0.9, -r * 0.74);
      ctx.lineTo(r * 0.4, -r * 0.36);
      ctx.lineTo(r * 0.98, 0);
      ctx.lineTo(r * 0.4, r * 0.36);
      ctx.lineTo(r * 0.9, r * 0.74);
      ctx.lineTo(-r * 0.62, r * 0.7);
      ctx.closePath();
      ctx.fillStyle = metal(ctx, r, '#fff3b5', '#a96c08');
      ctx.fill();
      ctx.fillStyle = '#c4324f';
      ctx.fillRect(-r * 0.62, -r * 0.7, r * 0.2, r * 1.4);
      eye(ctx, r, color);
    },
  };

  function eye(ctx, r, color) {
    disc(ctx, r * 0.34, '#120c1c');
    disc(ctx, r * 0.25, color);
    disc(ctx, r * 0.12, '#ffffff');
  }

  const RAINBOW = ['#ff5a5f', '#ff9f43', '#ffe34d', '#4dff91', '#45d9ff', '#6f8bff', '#e06bff'];

  const data = {
    dasar: { id: 'dasar', beam: '#ff3d57', fx: '', spark: ['#ff8a96', '#ffffff', '#ffb3a0'] },
    perak: { id: 'perak', beam: '#2dff8c', fx: 'serbuk', spark: ['#8dffc0', '#ffffff', '#d6ff8a'] },
    safir: { id: 'safir', beam: '#3f9bff', fx: 'kilat', spark: ['#9ad2ff', '#ffffff', '#6fa8ff'] },
    mahkota: { id: 'mahkota', beam: '#ffb84d', fx: 'pelangi', spark: RAINBOW, rainbow: RAINBOW },
  };
  for (const id of Object.keys(data)) { data[id].base = bases[id]; data[id].gun = guns[id]; }

  function glowLine(ctx, points, color, grow) {
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    for (const [w, a] of [[15, 0.18], [7, 0.5]]) { ctx.globalAlpha = a; ctx.lineWidth = w * grow; ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2 * grow;
    ctx.stroke();
  }

  function preview(ctx, w, h, id, time) {
    const skin = data[id];
    const t = time || 0;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2b1540');
    g.addColorStop(1, '#0c0818');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { ctx.strokeRect((w * i) / 5, -2, w, h + 4); }
    const r = Math.min(w, h) * 0.15;
    const a = [w * 0.17, h * 0.74];
    const b = [w * 0.62, h * 0.74];
    const c = [w * 0.62, h * 0.24];
    const color = skin.rainbow ? skin.rainbow[Math.floor(t * 3) % 7] : skin.beam;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (skin.rainbow) skin.rainbow.forEach((tone, i) => { ctx.save(); ctx.translate((i - 3) * 1.1, (i - 3) * 1.1); glowLine(ctx, [a, b, c], tone, 0.42); ctx.restore(); });
    else glowLine(ctx, [a, b, c], color, 1);
    ctx.restore();
    for (const p of [b]) {
      ctx.save();
      ctx.translate(p[0], p[1]);
      skin.base(ctx, r);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#eaf6ff';
      ctx.fillRect(-r * 0.95, -r * 0.12, r * 1.9, r * 0.24);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(a[0], a[1]);
    skin.gun(ctx, r * 1.05, color);
    ctx.restore();
    ctx.save();
    ctx.translate(c[0], c[1]);
    const pulse = 1 + Math.sin(t * 3) * 0.06;
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.4);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-r * 2.4, -r * 2.4, r * 4.8, r * 4.8);
    ctx.scale(pulse, pulse);
    ring(ctx, 6, r * 0.95, r * 0.82, 0.26);
    ctx.fillStyle = color;
    ctx.fill();
    ring(ctx, 6, r * 0.5, r * 0.44, 0.26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fill();
    ctx.restore();
    if (skin.fx === 'serbuk') for (let i = 0; i < 12; i++) { const p = (i / 12 + t * 0.12) % 1; const x = p < 0.5 ? a[0] + (b[0] - a[0]) * p * 2 : b[0]; const y = p < 0.5 ? a[1] : b[1] + (c[1] - b[1]) * (p - 0.5) * 2; ctx.fillStyle = i % 2 ? '#d6ff8a' : '#8dffc0'; ctx.beginPath(); ctx.arc(x + Math.sin(i * 5 + t) * 7, y + Math.cos(i * 3 + t) * 7, 1.8, 0, TAU); ctx.fill(); }
    if (skin.fx === 'kilat') { ctx.strokeStyle = '#d5edff'; ctx.lineWidth = 1.8; for (let i = 0; i < 4; i++) { const q = i * 1.57 + Math.floor(t * 6) * 0.7; ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] + Math.cos(q) * r * 0.8 + 4, b[1] + Math.sin(q) * r * 0.8 - 3); ctx.lineTo(b[0] + Math.cos(q) * r * 1.5, b[1] + Math.sin(q) * r * 1.5); ctx.stroke(); } }
  }

  skins.define('cermin-laser', data, preview);
})();
