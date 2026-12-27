/* Parkir Kilat - empat mobil pemain. Bentuknya berbeda, ukuran petaknya sama. Mobil digambar dari atas, menghadap ke kanan, berpusat di 0,0. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  function box(ctx, x, y, w, h, r) {
    const q = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + q, y);
    ctx.lineTo(x + w - q, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + q);
    ctx.lineTo(x + w, y + h - q);
    ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
    ctx.lineTo(x + q, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - q);
    ctx.lineTo(x, y + q);
    ctx.quadraticCurveTo(x, y, x + q, y);
    ctx.closePath();
  }

  function fill(ctx, color) {
    ctx.fillStyle = color;
    ctx.fill();
  }

  function paint(ctx, W, top, mid, low) {
    const g = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
    g.addColorStop(0, top);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, low);
    return g;
  }

  function dot(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    fill(ctx, color);
  }

  function glass(ctx, points, color) {
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    fill(ctx, color || '#17283a');
  }

  /* Mobil Kuning: gempal dan membulat, dengan rak di atap. */
  function kuning(ctx, L, W) {
    const x = -L / 2;
    const y = -W / 2;
    for (const wx of [-0.29, 0.29]) for (const s of [-1, 1]) { box(ctx, wx * L - L * 0.09, s * W * 0.46 - W * 0.08, L * 0.18, W * 0.16, 3); fill(ctx, '#15171c'); }
    box(ctx, x, y, L, W, W * 0.38);
    fill(ctx, paint(ctx, W, '#ffe979', '#ffc61a', '#d98a00'));
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#8a5600';
    ctx.stroke();
    glass(ctx, [[L * 0.13, -W * 0.33], [L * 0.27, -W * 0.36], [L * 0.31, 0], [L * 0.27, W * 0.36], [L * 0.13, W * 0.33]]);
    glass(ctx, [[-L * 0.29, -W * 0.33], [-L * 0.36, -W * 0.3], [-L * 0.36, W * 0.3], [-L * 0.29, W * 0.33]]);
    box(ctx, -L * 0.27, -W * 0.35, L * 0.39, W * 0.7, W * 0.18);
    fill(ctx, paint(ctx, W, '#fff3a8', '#ffd23f', '#eca30c'));
    ctx.strokeStyle = 'rgba(120, 70, 0, 0.55)';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-L * 0.22, s * W * 0.22); ctx.lineTo(L * 0.07, s * W * 0.22); ctx.stroke(); }
    for (const s of [-1, 1]) { dot(ctx, L * 0.43, s * W * 0.27, W * 0.085, '#fffbe0'); dot(ctx, -L * 0.46, s * W * 0.28, W * 0.06, '#ff3b30'); }
  }

  /* Mobil Klasik: kap panjang, empat spatbor menonjol, lampu bulat terpisah. */
  function klasik(ctx, L, W) {
    for (const [wx, len] of [[-0.29, 0.34], [0.29, 0.3]]) {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(wx * L, s * W * 0.36, (len * L) / 2, W * 0.15, 0, 0, TAU);
        fill(ctx, '#5a1020');
        ctx.beginPath();
        ctx.ellipse(wx * L, s * W * 0.37, len * L * 0.34, W * 0.07, 0, 0, TAU);
        fill(ctx, 'rgba(255, 190, 190, 0.38)');
      }
    }
    box(ctx, -L * 0.25, -W * 0.44, L * 0.38, W * 0.88, 3);
    fill(ctx, '#caa75c');
    ctx.beginPath();
    ctx.moveTo(L * 0.49, -W * 0.13);
    ctx.lineTo(L * 0.1, -W * 0.3);
    ctx.lineTo(-L * 0.36, -W * 0.32);
    ctx.quadraticCurveTo(-L * 0.52, 0, -L * 0.36, W * 0.32);
    ctx.lineTo(L * 0.1, W * 0.3);
    ctx.lineTo(L * 0.49, W * 0.13);
    ctx.closePath();
    fill(ctx, paint(ctx, W, '#d94a5b', '#a81f36', '#640f20'));
    ctx.strokeStyle = '#f3d58c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(L * 0.12, 0);
    ctx.lineTo(L * 0.47, 0);
    ctx.stroke();
    glass(ctx, [[L * 0.06, -W * 0.27], [L * 0.12, -W * 0.27], [L * 0.12, W * 0.27], [L * 0.06, W * 0.27]]);
    box(ctx, -L * 0.33, -W * 0.27, L * 0.39, W * 0.54, W * 0.12);
    fill(ctx, paint(ctx, W * 0.6, '#fff6dd', '#ecd9ae', '#bfa36a'));
    box(ctx, L * 0.46, -W * 0.13, L * 0.035, W * 0.26, 2);
    fill(ctx, '#f7e2a5');
    for (const s of [-1, 1]) { dot(ctx, L * 0.43, s * W * 0.25, W * 0.1, '#caa75c'); dot(ctx, L * 0.44, s * W * 0.25, W * 0.07, '#fffbe2'); dot(ctx, -L * 0.45, s * W * 0.3, W * 0.05, '#ff4a3a'); }
    dot(ctx, -L * 0.42, 0, W * 0.12, '#24262d');
    dot(ctx, -L * 0.42, 0, W * 0.06, '#caa75c');
  }

  /* Mobil Balap: roda terbuka, moncong runcing, sayap depan dan belakang. */
  function balap(ctx, L, W) {
    for (const [wx, w] of [[-0.29, 0.24], [0.27, 0.2]]) {
      for (const s of [-1, 1]) {
        box(ctx, wx * L - (w * L) / 2, s * W * 0.37 - W * 0.12, w * L, W * 0.24, 4);
        fill(ctx, '#101319');
        ctx.fillStyle = '#3c88ff';
        ctx.fillRect(wx * L - (w * L) / 2 + 3, s * W * 0.37 - 1, w * L - 6, 2);
      }
    }
    box(ctx, L * 0.4, -W * 0.46, L * 0.08, W * 0.92, 2);
    fill(ctx, '#0b2f86');
    box(ctx, -L * 0.5, -W * 0.42, L * 0.11, W * 0.84, 3);
    fill(ctx, '#0b2f86');
    ctx.beginPath();
    ctx.moveTo(L * 0.49, 0);
    ctx.quadraticCurveTo(L * 0.44, -W * 0.09, L * 0.16, -W * 0.13);
    ctx.lineTo(L * 0.02, -W * 0.3);
    ctx.lineTo(-L * 0.26, -W * 0.27);
    ctx.lineTo(-L * 0.42, -W * 0.13);
    ctx.lineTo(-L * 0.42, W * 0.13);
    ctx.lineTo(-L * 0.26, W * 0.27);
    ctx.lineTo(L * 0.02, W * 0.3);
    ctx.lineTo(L * 0.16, W * 0.13);
    ctx.quadraticCurveTo(L * 0.44, W * 0.09, L * 0.49, 0);
    ctx.closePath();
    fill(ctx, paint(ctx, W * 0.6, '#8fd0ff', '#1f7bff', '#0a3ec0'));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-L * 0.4, -W * 0.025, L * 0.84, W * 0.05);
    ctx.beginPath();
    ctx.ellipse(-L * 0.02, 0, L * 0.1, W * 0.13, 0, 0, TAU);
    fill(ctx, '#0a1524');
    dot(ctx, -L * 0.035, 0, W * 0.09, '#ffd23f');
    dot(ctx, -L * 0.23, 0, W * 0.12, '#ffffff');
    ctx.fillStyle = '#0a3ec0';
    ctx.fillRect(-L * 0.24, -W * 0.08, L * 0.02, W * 0.16);
    for (const s of [-1, 1]) dot(ctx, -L * 0.47, s * W * 0.3, W * 0.05, '#ff3b30');
  }

  /* Limusin Emas: badan persegi panjang ramping dengan jendela berderet dan atap kaca. */
  function limusin(ctx, L, W) {
    for (const wx of [-0.34, 0.34]) for (const s of [-1, 1]) { box(ctx, wx * L - L * 0.08, s * W * 0.4 - W * 0.07, L * 0.16, W * 0.14, 3); fill(ctx, '#17130a'); }
    box(ctx, -L * 0.5, -W * 0.41, L, W * 0.82, W * 0.14);
    fill(ctx, paint(ctx, W, '#fff3b8', '#f0b91f', '#9c6500'));
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#6d4300';
    ctx.stroke();
    box(ctx, -L * 0.36, -W * 0.33, L * 0.64, W * 0.66, W * 0.09);
    fill(ctx, '#1d1626');
    for (let i = 0; i < 4; i++) {
      box(ctx, -L * 0.33 + i * L * 0.148, -W * 0.22, L * 0.125, W * 0.44, 3);
      fill(ctx, paint(ctx, W * 0.5, '#fff0b0', '#e7ab17', '#a86d00'));
    }
    glass(ctx, [[L * 0.27, -W * 0.3], [L * 0.33, -W * 0.33], [L * 0.33, W * 0.33], [L * 0.27, W * 0.3]], '#5fc3ef');
    ctx.fillStyle = '#fff7cf';
    for (let i = -2; i <= 2; i++) ctx.fillRect(L * 0.455, i * W * 0.07 - 1, L * 0.035, 2);
    dot(ctx, L * 0.4, 0, W * 0.07, '#ffffff');
    for (const s of [-1, 1]) {
      box(ctx, L * 0.45, s * W * 0.29 - W * 0.06, L * 0.04, W * 0.12, 2);
      fill(ctx, '#fffef0');
      box(ctx, -L * 0.49, s * W * 0.27 - W * 0.07, L * 0.03, W * 0.14, 1);
      fill(ctx, '#ff3426');
      ctx.fillStyle = '#c4152c';
      ctx.fillRect(L * 0.36, s * W * 0.37 - 2, L * 0.09, 4);
    }
  }

  const data = {
    dasar: { id: 'dasar', draw: kuning, fx: '', spark: ['#ffe979', '#ffffff', '#ffb000'], glow: '#ffd84a' },
    perak: { id: 'perak', draw: klasik, fx: 'asap', spark: ['#ffd0c4', '#f3d58c', '#ffffff'], glow: '#ff8b98' },
    safir: { id: 'safir', draw: balap, fx: 'garis', spark: ['#8fd0ff', '#ffffff', '#3c88ff'], glow: '#58aaff' },
    mahkota: { id: 'mahkota', draw: limusin, fx: 'karpet', spark: ['#fff0a0', '#ffc928', '#ff5c6c'], glow: '#ffd75a' },
  };

  /** Karpet merah dari x sepanjang w, dibuka sampai p (0..1). */
  function carpet(ctx, x, y, w, h, p) {
    if (p <= 0) return;
    const len = w * p;
    ctx.fillStyle = '#8e0f22';
    ctx.fillRect(x, y - h / 2, len, h);
    ctx.fillStyle = '#d11f38';
    ctx.fillRect(x, y - h / 2 + 3, len, h - 6);
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(x, y - h / 2 + 3, len, 2);
    ctx.fillRect(x, y + h / 2 - 5, len, 2);
    if (p < 1) { box(ctx, x + len - 3, y - h / 2 - 1, 7, h + 2, 3); fill(ctx, '#b0162c'); }
  }
  data.mahkota.carpet = carpet;

  function preview(ctx, w, h, id, time) {
    const skin = data[id];
    const t = time || 0;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#2c3a58');
    g.addColorStop(1, '#141b2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(w * (0.02 + i * 0.24), 0);
      ctx.lineTo(w * (0.02 + i * 0.24), h * 0.2);
      ctx.moveTo(w * (0.02 + i * 0.24), h * 0.8);
      ctx.lineTo(w * (0.02 + i * 0.24), h);
      ctx.stroke();
    }
    const L = Math.min(w * 0.58, h * 1.05);
    const W = L * 0.46;
    const cx = w * 0.47 + Math.sin(t * 1.4) * w * 0.05;
    const cy = h * 0.5;
    if (skin.fx === 'karpet') carpet(ctx, 0, cy, w, W * 0.9, 1);
    if (skin.fx === 'garis') {
      for (let i = -1; i <= 1; i++) {
        const line = ctx.createLinearGradient(0, 0, cx, 0);
        line.addColorStop(0, 'rgba(88, 170, 255, 0)');
        line.addColorStop(1, 'rgba(160, 220, 255, 0.9)');
        ctx.fillStyle = line;
        ctx.fillRect(0, cy + i * W * 0.3 - 1.5, cx - L * 0.45, 3);
      }
    }
    if (skin.fx === 'asap') {
      for (let i = 0; i < 5; i++) {
        const p = (t * 0.5 + i / 5) % 1;
        ctx.globalAlpha = 0.45 * (1 - p);
        dot(ctx, cx - L * 0.52 - p * w * 0.2, cy + W * 0.2 + Math.sin(i * 2 + t) * 4, 3 + p * 9, '#dfe5ee');
      }
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.translate(cx + L * 0.45, cy);
    const beam = ctx.createLinearGradient(0, 0, w * 0.4, 0);
    beam.addColorStop(0, 'rgba(255, 246, 196, 0.55)');
    beam.addColorStop(1, 'rgba(255, 246, 196, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -W * 0.3);
    ctx.lineTo(w * 0.4, -W * 0.8);
    ctx.lineTo(w * 0.4, W * 0.8);
    ctx.lineTo(0, W * 0.3);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(cx + 3, cy + 5);
    box(ctx, -L * 0.5, -W * 0.48, L, W * 0.96, W * 0.3);
    fill(ctx, 'rgba(0, 0, 0, 0.4)');
    ctx.translate(-3, -5);
    skin.draw(ctx, L, W);
    ctx.restore();
  }

  skins.define('parkir-kilat', data, preview);
})();
