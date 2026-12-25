/* Kilat Kartu • 4 skin kartu bergaya kolase kertas & stempel retro.
   Pure Canvas 2D path. Toko dan arena memakai fungsi gambar yang sama. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  function roundRectPath(c, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function starPath(c, x, y, outerR, innerR, points, rot) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + (i * Math.PI) / points;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function petalShape(c, x, y, size, angle, color, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -size);
    c.quadraticCurveTo(size * 0.85, -size * 0.2, 0, size);
    c.quadraticCurveTo(-size * 0.85, -size * 0.2, 0, -size);
    c.closePath();
    c.fill();
    c.restore();
  }

  /* ---------- Punggung kartu (pusat 0, 0, ukuran w x h) ---------- */

  function drawBackKertas(c, w, h, t) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.min(w, h) * 0.12;
    const pad = Math.max(4, Math.min(w, h) * 0.08);

    // Kertas tebal tepi krem
    roundRectPath(c, -hw, -hh, w, h, r);
    c.fillStyle = '#fdf7e7';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#1b2d52';
    c.stroke();

    // Bidang indigo klasik
    c.save();
    roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
    const grad = c.createLinearGradient(-hw, -hh, hw, hh);
    grad.addColorStop(0, '#29487d');
    grad.addColorStop(1, '#1a2f57');
    c.fillStyle = grad;
    c.fill();
    c.clip();

    // Pola lipatan origami geometris (segitiga asanoha/diagonal)
    const step = Math.max(14, Math.min(w, h) * 0.26);
    c.strokeStyle = 'rgba(218, 234, 255, 0.22)';
    c.lineWidth = 1;
    for (let y = -hh - step; y <= hh + step; y += step) {
      for (let x = -hw - step; x <= hw + step; x += step) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + step, y + step);
        c.moveTo(x + step, y);
        c.lineTo(x, y + step);
        c.stroke();
      }
    }

    // Belah ketupat origami tengah
    const d = Math.min(w, h) * 0.27;
    c.fillStyle = '#3b64a6';
    c.beginPath();
    c.moveTo(0, -d);
    c.lineTo(d * 0.85, 0);
    c.lineTo(0, d);
    c.lineTo(-d * 0.85, 0);
    c.closePath();
    c.fill();

    // Faset kertas lipat dua nada
    c.fillStyle = '#dce9fc';
    c.beginPath();
    c.moveTo(0, -d * 0.62);
    c.lineTo(d * 0.52, 0);
    c.lineTo(0, 0);
    c.closePath();
    c.fill();

    c.fillStyle = '#f2c15a';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-d * 0.52, 0);
    c.lineTo(0, d * 0.62);
    c.closePath();
    c.fill();

    c.strokeStyle = '#f9f2df';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, -d);
    c.lineTo(d * 0.85, 0);
    c.lineTo(0, d);
    c.lineTo(-d * 0.85, 0);
    c.closePath();
    c.stroke();

    // Titik sudut kecil
    const cx = hw - pad - 5;
    const cy = hh - pad - 5;
    c.fillStyle = '#f2c15a';
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        c.beginPath();
        c.arc(sx * cx, sy * cy, 2.2, 0, TAU);
        c.fill();
      }
    }
    c.restore();

    // Garis kilap halus miring
    const sheen = Math.sin(t * 1.4) * 0.04;
    if (sheen > 0) {
      c.save();
      roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
      c.clip();
      c.fillStyle = 'rgba(255,255,255,' + sheen.toFixed(3) + ')';
      c.fillRect(-hw, -hh, w, h);
      c.restore();
    }
  }

  function drawBackStempel(c, w, h, t) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.min(w, h) * 0.12;
    const pad = Math.max(4, Math.min(w, h) * 0.08);

    // Kertas krem hangat berbingkai merah stempel
    roundRectPath(c, -hw, -hh, w, h, r);
    const paper = c.createLinearGradient(-hw, -hh, hw, hh);
    paper.addColorStop(0, '#fcf3df');
    paper.addColorStop(1, '#efdcb9');
    c.fillStyle = paper;
    c.fill();
    c.lineWidth = 2.2;
    c.strokeStyle = '#7e1f2b';
    c.stroke();

    // Bingkai ganda merah bata
    roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
    c.strokeStyle = '#b42c37';
    c.lineWidth = 2;
    c.stroke();

    roundRectPath(c, -hw + pad + 4, -hh + pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2, Math.max(2, r - 5));
    c.strokeStyle = 'rgba(180, 44, 55, 0.35)';
    c.lineWidth = 1;
    c.stroke();

    // Cap stempel kotak ukir merah di tengah
    const s = Math.min(w, h) * 0.25;
    c.save();
    c.rotate(Math.sin(t * 1.2) * 0.03);
    roundRectPath(c, -s, -s, s * 2, s * 2, s * 0.22);
    c.fillStyle = '#b82935';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = '#e6b245';
    c.stroke();

    // Ukiran geometris menyerupai aksara cap klasik
    c.strokeStyle = '#fdf4df';
    c.lineWidth = Math.max(1.5, s * 0.12);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-s * 0.55, -s * 0.42);
    c.lineTo(s * 0.55, -s * 0.42);
    c.moveTo(0, -s * 0.55);
    c.lineTo(0, s * 0.55);
    c.moveTo(-s * 0.45, 0);
    c.lineTo(s * 0.45, 0);
    c.moveTo(-s * 0.45, 0);
    c.lineTo(-s * 0.45, s * 0.48);
    c.moveTo(s * 0.45, 0);
    c.lineTo(s * 0.45, s * 0.48);
    c.stroke();
    c.restore();

    // Ornamen sudut emas kecil
    const ox = hw - pad - 6;
    const oy = hh - pad - 6;
    c.fillStyle = '#c88d24';
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        c.fillRect(sx * ox - 2, sy * oy - 2, 4, 4);
      }
    }
  }

  function drawBackLentera(c, w, h, t) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.min(w, h) * 0.12;
    const pad = Math.max(4, Math.min(w, h) * 0.08);

    // Dasar kartu malam gelap dengan bingkai emas
    roundRectPath(c, -hw, -hh, w, h, r);
    c.fillStyle = '#181a33';
    c.fill();
    c.lineWidth = 2.2;
    c.strokeStyle = '#e8b954';
    c.stroke();

    c.save();
    roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
    const night = c.createLinearGradient(0, -hh, 0, hh);
    night.addColorStop(0, '#141730');
    night.addColorStop(0.5, '#25214a');
    night.addColorStop(1, '#17132c');
    c.fillStyle = night;
    c.fill();
    c.clip();

    // Pendar hangat lampion
    const pulse = 0.78 + 0.22 * Math.sin(t * 3.1);
    const glowR = Math.min(w, h) * (0.36 + 0.04 * pulse);
    const glow = c.createRadialGradient(0, 0, 2, 0, 0, glowR);
    glow.addColorStop(0, 'rgba(255, 206, 98, 0.72)');
    glow.addColorStop(0.55, 'rgba(235, 114, 52, 0.28)');
    glow.addColorStop(1, 'rgba(235, 114, 52, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, glowR, 0, TAU);
    c.fill();

    // Tali & badan lampion
    const lw = Math.min(w, h) * 0.22;
    const lh = Math.min(w, h) * 0.27;
    c.strokeStyle = '#f5cb66';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, -hh + pad);
    c.lineTo(0, -lh);
    c.stroke();

    c.fillStyle = '#e35d35';
    c.beginPath();
    c.ellipse(0, 0, lw, lh, 0, 0, TAU);
    c.fill();

    // Inti terang lampion
    c.fillStyle = '#ffd978';
    c.beginPath();
    c.ellipse(0, 0, lw * 0.56, lh * 0.85, 0, 0, TAU);
    c.fill();

    // Rusuk emas
    c.strokeStyle = '#73211a';
    c.lineWidth = 1.1;
    c.beginPath();
    c.ellipse(0, 0, lw * 0.45, lh, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = '#f8d274';
    c.lineWidth = 1.3;
    c.beginPath();
    c.ellipse(0, 0, lw, lh, 0, 0, TAU);
    c.stroke();

    // Tutup atas-bawah & rumbai
    c.fillStyle = '#f4c75c';
    c.fillRect(-lw * 0.45, -lh - 3, lw * 0.9, 4);
    c.fillRect(-lw * 0.4, lh - 1, lw * 0.8, 4);
    c.strokeStyle = '#ffbf47';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, lh + 3);
    c.lineTo(Math.sin(t * 2.5) * 2.5, lh + 11);
    c.stroke();

    // Kunang-kunang kecil mengambang di punggung kartu
    for (let i = 0; i < 4; i++) {
      const a = t * (0.9 + i * 0.22) + i * 1.7;
      const fx = Math.cos(a) * (hw * 0.58);
      const fy = Math.sin(a * 1.3) * (hh * 0.56);
      const fr = 1.5 + 0.7 * Math.sin(t * 5 + i);
      c.fillStyle = '#ffe58c';
      c.beginPath();
      c.arc(fx, fy, fr, 0, TAU);
      c.fill();
    }
    c.restore();

    // Bingkai dalam berkilau
    roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
    c.strokeStyle = 'rgba(255, 220, 128, ' + (0.55 + 0.3 * Math.sin(t * 2.6)).toFixed(2) + ')';
    c.lineWidth = 1.4;
    c.stroke();
  }

  function drawBackSutera(c, w, h, t) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.min(w, h) * 0.12;
    const pad = Math.max(4, Math.min(w, h) * 0.08);

    // Dasar brokat ungu ningrat berbingkai emas
    roundRectPath(c, -hw, -hh, w, h, r);
    c.fillStyle = '#f7d881';
    c.fill();
    c.lineWidth = 2.2;
    c.strokeStyle = '#531a49';
    c.stroke();

    c.save();
    roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
    const silk = c.createLinearGradient(-hw, -hh, hw, hh);
    silk.addColorStop(0, '#5a1e59');
    silk.addColorStop(0.5, '#3b1342');
    silk.addColorStop(1, '#682159');
    c.fillStyle = silk;
    c.fill();
    c.clip();

    // Pola lengkung brokat songket emas
    const step = Math.max(14, Math.min(w, h) * 0.25);
    c.strokeStyle = 'rgba(246, 206, 108, 0.28)';
    c.lineWidth = 1.1;
    for (let row = -3; row <= 3; row++) {
      const cy = row * step * 0.65;
      const offset = (row % 2) * (step * 0.5);
      for (let col = -3; col <= 3; col++) {
        const cx = col * step + offset;
        c.beginPath();
        c.arc(cx, cy, step * 0.48, Math.PI, TAU);
        c.stroke();
      }
    }

    // Kilau sutera menyapu diagonal
    const sweep = ((t * 0.45) % 1.8) - 0.9;
    const sx = sweep * (w + h);
    const sheenGrad = c.createLinearGradient(sx - 24, -hh, sx + 24, hh);
    sheenGrad.addColorStop(0, 'rgba(255, 232, 158, 0)');
    sheenGrad.addColorStop(0.5, 'rgba(255, 232, 158, 0.26)');
    sheenGrad.addColorStop(1, 'rgba(255, 232, 158, 0)');
    c.fillStyle = sheenGrad;
    c.fillRect(-hw, -hh, w, h);

    // Lambang teratai mahkota emas di tengah
    const cr = Math.min(w, h) * 0.24;
    c.fillStyle = '#f2c154';
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 + t * 0.12;
      c.save();
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, -cr * 0.25);
      c.quadraticCurveTo(cr * 0.34, -cr * 0.65, 0, -cr * 1.1);
      c.quadraticCurveTo(-cr * 0.34, -cr * 0.65, 0, -cr * 0.25);
      c.closePath();
      c.fill();
      c.restore();
    }
    c.fillStyle = '#fff3c4';
    c.beginPath();
    c.arc(0, 0, cr * 0.34, 0, TAU);
    c.fill();
    c.strokeStyle = '#732158';
    c.lineWidth = 1.4;
    c.stroke();
    c.restore();

    roundRectPath(c, -hw + pad, -hh + pad, w - pad * 2, h - pad * 2, Math.max(3, r - 3));
    c.strokeStyle = '#f7d881';
    c.lineWidth = 1.6;
    c.stroke();
  }

  /* ---------- Aksen bingkai kartu saat terbuka ---------- */

  function drawFaceAccent(c, id, w, h, t, matched) {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.min(w, h) * 0.12;
    if (id === 'stempel') {
      // Cap kecil merah di sudut kanan bawah
      c.save();
      const s = Math.max(7, Math.min(w, h) * 0.12);
      c.fillStyle = matched ? '#d49622' : 'rgba(184, 41, 53, 0.72)';
      roundRectPath(c, hw - s - 5, hh - s - 5, s, s, 2);
      c.fill();
      c.restore();
    } else if (id === 'lentera') {
      c.save();
      roundRectPath(c, -hw + 2.5, -hh + 2.5, w - 5, h - 5, Math.max(3, r - 2));
      c.strokeStyle = 'rgba(245, 192, 74, ' + (matched ? 0.85 : 0.45 + 0.2 * Math.sin(t * 4)).toFixed(2) + ')';
      c.lineWidth = 2;
      c.stroke();
      c.restore();
    } else if (id === 'sutera') {
      c.save();
      roundRectPath(c, -hw + 2.5, -hh + 2.5, w - 5, h - 5, Math.max(3, r - 2));
      c.strokeStyle = matched ? '#f2c154' : '#b268b8';
      c.lineWidth = 2;
      c.stroke();
      starPath(c, -hw + 9, -hh + 9, 4, 1.8, 4, t * 1.2);
      c.fillStyle = '#e5b243';
      c.fill();
      starPath(c, hw - 9, hh - 9, 4, 1.8, 4, -t * 1.2);
      c.fill();
      c.restore();
    }
  }

  /* ---------- Efek khusus saat kartu cocok ---------- */

  function drawMatchEffect(c, id, x, y, p, seed) {
    // p: 0 -> 1
    const alpha = Math.max(0, 1 - p);
    c.save();
    c.translate(x, y);

    if (id === 'stempel') {
      // Cincin cap emas + percikan tinta merah bata
      const ringR = 16 + p * 36;
      c.strokeStyle = 'rgba(217, 154, 24, ' + alpha.toFixed(3) + ')';
      c.lineWidth = 3.5 * (1 - p * 0.5);
      c.beginPath();
      c.arc(0, 0, ringR, 0, TAU);
      c.stroke();

      // Cap kotak tipis memudar
      const bs = 14 + p * 12;
      c.save();
      c.rotate(0.2 + seed);
      c.strokeStyle = 'rgba(184, 41, 53, ' + (alpha * 0.85).toFixed(3) + ')';
      c.lineWidth = 2;
      roundRectPath(c, -bs, -bs, bs * 2, bs * 2, 4);
      c.stroke();
      c.restore();

      for (let i = 0; i < 10; i++) {
        const a = seed + (i * TAU) / 10 + (i % 2) * 0.14;
        const dist = 12 + p * (28 + (i % 3) * 14);
        c.fillStyle = i % 3 === 0 ? '#e5b038' : '#ba2935';
        c.globalAlpha = alpha;
        c.beginPath();
        c.arc(Math.cos(a) * dist, Math.sin(a) * dist, 3.6 * (1 - p * 0.6), 0, TAU);
        c.fill();
      }
    } else if (id === 'lentera') {
      // Cahaya hangat & kunang-kunang melayang naik
      const glow = c.createRadialGradient(0, 0, 4, 0, 0, 44 * (0.6 + p * 0.7));
      glow.addColorStop(0, 'rgba(255, 224, 128, ' + (alpha * 0.65).toFixed(3) + ')');
      glow.addColorStop(1, 'rgba(255, 160, 64, 0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(0, 0, 48, 0, TAU);
      c.fill();

      for (let i = 0; i < 9; i++) {
        const a = seed + (i * TAU) / 9;
        const dx = Math.cos(a) * (10 + p * 34) + Math.sin(p * 6 + i) * 5;
        const dy = Math.sin(a) * (10 + p * 26) - p * 24;
        c.globalAlpha = alpha;
        c.fillStyle = i % 2 === 0 ? '#ffe785' : '#ff9b42';
        c.beginPath();
        c.arc(dx, dy, 3.2 * (1 - p * 0.45), 0, TAU);
        c.fill();
      }
    } else if (id === 'sutera') {
      // Cincin emas + hujan kelopak sutera merah muda & emas
      c.strokeStyle = 'rgba(242, 193, 84, ' + alpha.toFixed(3) + ')';
      c.lineWidth = 3 * (1 - p * 0.5);
      c.beginPath();
      c.arc(0, 0, 14 + p * 40, 0, TAU);
      c.stroke();

      for (let i = 0; i < 10; i++) {
        const a = seed + (i * TAU) / 10;
        const dx = Math.cos(a) * (12 + p * 42);
        const dy = Math.sin(a) * (12 + p * 34) + p * p * 18;
        const col = i % 2 === 0 ? '#f4c55b' : '#e87ca6';
        petalShape(c, dx, dy, 5.5 * (1 - p * 0.35), a + p * 3.5, col, alpha);
      }
    } else {
      // Kertas Lipat: potongan kertas origami melesat
      for (let i = 0; i < 8; i++) {
        const a = seed + (i * TAU) / 8;
        const dist = 10 + p * 36;
        c.save();
        c.translate(Math.cos(a) * dist, Math.sin(a) * dist);
        c.rotate(a + p * 4);
        c.globalAlpha = alpha;
        c.fillStyle = i % 2 === 0 ? '#3a65ad' : '#e5b243';
        c.beginPath();
        c.moveTo(0, -5);
        c.lineTo(4.5, 4);
        c.lineTo(-4.5, 4);
        c.closePath();
        c.fill();
        c.restore();
      }
    }

    c.restore();
  }

  /* ---------- Efek latar meja halus ---------- */

  function drawAmbient(c, id, w, h, t) {
    if (id === 'lentera') {
      c.save();
      for (let i = 0; i < 10; i++) {
        const x = ((i * 97.3 + Math.sin(t * 0.7 + i) * 28) % w + w) % w;
        const y = ((h - ((t * (14 + (i % 4) * 5) + i * 71) % h)) + h) % h;
        const alpha = 0.25 + 0.35 * Math.sin(t * 3 + i * 1.9);
        c.fillStyle = 'rgba(247, 198, 72, ' + alpha.toFixed(3) + ')';
        c.beginPath();
        c.arc(x, y, 2.2 + (i % 2), 0, TAU);
        c.fill();
      }
      c.restore();
    } else if (id === 'sutera') {
      for (let i = 0; i < 8; i++) {
        const x = ((i * 113 + t * 14 + Math.sin(t + i) * 22) % (w + 30)) - 15;
        const y = ((t * (18 + (i % 3) * 6) + i * 89) % (h + 30)) - 15;
        petalShape(c, x, y, 5.2, t * 1.2 + i, i % 2 === 0 ? '#e77ca7' : '#e8bd58', 0.36);
      }
    } else if (id === 'stempel') {
      c.save();
      for (let i = 0; i < 6; i++) {
        const x = ((i * 129 + Math.cos(t * 0.5 + i) * 18) % w + w) % w;
        const y = ((i * 107 + Math.sin(t * 0.6 + i) * 14) % h + h) % h;
        const a = 0.14 + 0.14 * Math.sin(t * 2.2 + i);
        c.fillStyle = 'rgba(184, 41, 53, ' + a.toFixed(3) + ')';
        c.beginPath();
        c.arc(x, y, 2, 0, TAU);
        c.fill();
      }
      c.restore();
    }
  }

  /* ---------- Pratinjau toko ---------- */

  const PREVIEW_BG = {
    kertas:  ['#f7ebd4', '#e8d7b6'],
    stempel: ['#f9ecd2', '#ecd1b0'],
    lentera: ['#171934', '#2d2147'],
    sutera:  ['#33123a', '#591e52'],
  };

  const BACK_PAINTERS = {
    kertas: drawBackKertas,
    stempel: drawBackStempel,
    lentera: drawBackLentera,
    sutera: drawBackSutera,
  };

  function preview(c, w, h, id, t) {
    const time = t || 0;
    const [topCol, botCol] = PREVIEW_BG[id] || PREVIEW_BG.kertas;
    const drawBack = BACK_PAINTERS[id] || drawBackKertas;

    c.save();
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, topCol);
    bg.addColorStop(1, botCol);
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // Pola titik halus di latar
    c.fillStyle = (id === 'lentera' || id === 'sutera') ? 'rgba(255, 224, 150, 0.12)' : 'rgba(122, 38, 50, 0.08)';
    for (let y = 10; y < h; y += 16) {
      for (let x = 10; x < w; x += 16) {
        c.beginPath();
        c.arc(x, y, 1.1, 0, TAU);
        c.fill();
      }
    }

    drawAmbient(c, id, w, h, time);

    const cardH = h * 0.72;
    const cardW = cardH * 0.76;

    // Kartu kiri (terbuka dengan simbol bintang/stempel singkat)
    c.save();
    c.translate(w * 0.36, h * 0.53 + Math.sin(time * 2.1) * 2.5);
    c.rotate(-0.14);
    roundRectPath(c, -cardW * 0.5 + 3, -cardH * 0.5 + 5, cardW, cardH, cardW * 0.12);
    c.fillStyle = 'rgba(24, 10, 14, 0.24)';
    c.fill();
    roundRectPath(c, -cardW * 0.5, -cardH * 0.5, cardW, cardH, cardW * 0.12);
    c.fillStyle = '#fffaf0';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#7a2632';
    c.stroke();
    drawFaceAccent(c, id, cardW, cardH, time, true);
    // Simbol kipas/bintang sederhana di pratinjau
    starPath(c, 0, 0, cardW * 0.24, cardW * 0.11, 5, -Math.PI / 2 + Math.sin(time) * 0.1);
    c.fillStyle = id === 'sutera' ? '#9c3c94' : id === 'lentera' ? '#e36434' : '#c73446';
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = '#4a1820';
    c.stroke();
    c.restore();

    // Kartu kanan (punggung kartu utama sesuai skin)
    c.save();
    c.translate(w * 0.62, h * 0.5 + Math.cos(time * 2.1) * 2.5);
    c.rotate(0.11);
    roundRectPath(c, -cardW * 0.5 + 4, -cardH * 0.5 + 6, cardW, cardH, cardW * 0.12);
    c.fillStyle = 'rgba(24, 10, 14, 0.28)';
    c.fill();
    drawBack(c, cardW, cardH, time);
    c.restore();

    // Efek cocok berulang halus di pratinjau agar efek skin berbayar langsung terlihat
    const burstP = (time * 0.65) % 1;
    drawMatchEffect(c, id, w * 0.52, h * 0.48, burstP, 0.5);

    c.restore();
  }

  const data = {};
  for (const id of Object.keys(BACK_PAINTERS)) {
    data[id] = {
      id,
      drawBack: (c, w, h, t) => BACK_PAINTERS[id](c, w, h, t),
      drawFaceAccent: (c, w, h, t, matched) => drawFaceAccent(c, id, w, h, t, matched),
      drawMatchEffect: (c, x, y, p, seed) => drawMatchEffect(c, id, x, y, p, seed),
      drawAmbient: (c, w, h, t) => drawAmbient(c, id, w, h, t),
    };
  }

  skins.define('kilat-kartu', data, preview);
})();
