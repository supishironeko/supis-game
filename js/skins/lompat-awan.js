/* Lompat Awan • 4 skin Piko untuk toko dan arena.
   Seluruh bentuk digambar langsung dengan kurva Canvas 2D murni. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    awan: {
      primary: '#ffffff',
      secondary: '#cdeeff',
      accent: '#38a8f5',
      ink: '#12395c',
      trailType: 'cloud',
      trailColors: ['#ffffff', '#cceeff', '#87d4ff'],
      bg: ['#57b6f6', '#a8e3ff', '#e8f9ff'],
    },
    rubah: {
      primary: '#ff8a3d',
      secondary: '#fff0d6',
      accent: '#ff4f42',
      ink: '#3a1a0d',
      trailType: 'leaf',
      trailColors: ['#ff9c3b', '#ff5e4d', '#ffd466'],
      bg: ['#5c3975', '#d96e59', '#ffcb77'],
    },
    bintang: {
      primary: '#6f65e8',
      secondary: '#d5ccff',
      accent: '#ffd85e',
      ink: '#1b1447',
      trailType: 'galaxy',
      trailColors: ['#ffe27a', '#9bf6ff', '#c9a6ff'],
      bg: ['#0d123b', '#282672', '#26617d'],
    },
    naga: {
      primary: '#29b879',
      secondary: '#fff0a8',
      accent: '#ffc42e',
      ink: '#0d3624',
      trailType: 'rainbow',
      trailColors: ['#ff6b6b', '#ffd93d', '#4ef2a1', '#5ce1ff', '#c07bff'],
      bg: ['#183c59', '#2b7a78', '#78d4b5'],
    },
  };

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
  }

  function star4(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      const rad = i % 2 ? r * 0.3 : r;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawLeaf(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.9, -size * 0.2, 0, size);
    ctx.quadraticCurveTo(-size * 0.9, -size * 0.2, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.65);
    ctx.lineTo(0, size * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  function drawBolt(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.26);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-size * 0.45, -size * 0.7);
    ctx.lineTo(size * 0.15, -size * 0.05);
    ctx.lineTo(-size * 0.2, size * 0.05);
    ctx.lineTo(size * 0.45, size * 0.75);
    ctx.stroke();
    ctx.restore();
  }

  function drawAirWings(ctx, time, power) {
    if (power === 'rocket' || power === 'propeller') return;
    const flap = Math.sin(time * 12) * 0.22;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.translate(18, -2);
      ctx.rotate(-0.22 + flap);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.strokeStyle = 'rgba(92, 206, 255, 0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(10, -11, 16, -6);
      ctx.quadraticCurveTo(12, 1, 13, 5);
      ctx.quadraticCurveTo(6, 8, 0, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawRocketBack(ctx, time) {
    ctx.save();
    ctx.translate(0, 2);
    // Api roket
    const flicker = 0.85 + Math.sin(time * 42) * 0.22;
    ctx.fillStyle = '#ff5733';
    ctx.beginPath();
    ctx.moveTo(-9, 14);
    ctx.quadraticCurveTo(0, 38 * flicker + 8, 9, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe156';
    ctx.beginPath();
    ctx.moveTo(-5, 14);
    ctx.quadraticCurveTo(0, 28 * flicker + 4, 5, 14);
    ctx.closePath();
    ctx.fill();
    // Tabung roket
    ctx.fillStyle = '#ff4d4d';
    ctx.strokeStyle = '#4a1212';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 14);
    ctx.lineTo(-11, -6);
    ctx.quadraticCurveTo(0, -16, 11, -6);
    ctx.lineTo(11, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Garis emas
    ctx.fillStyle = '#ffd644';
    ctx.fillRect(-10, 4, 20, 4);
    ctx.restore();
  }

  function drawPropellerHat(ctx, time) {
    ctx.save();
    ctx.translate(0, -22);
    // Topi kubah
    ctx.fillStyle = '#ff5c77';
    ctx.strokeStyle = '#381222';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 4, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(0, 4, 6, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    // Tiang & bilah berputar
    ctx.fillStyle = '#381222';
    ctx.fillRect(-1.5, -13, 3, 6);
    const spin = Math.cos(time * 34);
    const span = 18 * Math.max(0.22, Math.abs(spin));
    ctx.fillStyle = '#4ce0ff';
    ctx.strokeStyle = '#0e4c6e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-span * 0.55, -13, span * 0.55, 3.2, 0, 0, TAU);
    ctx.ellipse(span * 0.55, -13, span * 0.55, 3.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    circle(ctx, 0, -13, 3, '#ffe066');
    ctx.restore();
  }

  function drawShieldBubble(ctx, time) {
    ctx.save();
    const pulse = 1 + Math.sin(time * 6) * 0.04;
    const r = 30 * pulse;
    const grad = ctx.createRadialGradient(-8, -10, 4, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(0.65, 'rgba(110, 224, 255, 0.16)');
    grad.addColorStop(1, 'rgba(72, 198, 255, 0.52)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -1, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 248, 255, 0.92)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Kilau melengkung
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -1, r - 5, -2.35 + Math.sin(time * 2) * 0.12, -1.65 + Math.sin(time * 2) * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  function drawEyes(ctx, facing, vy, eyeColor, starEyes, happy) {
    const lookX = facing * 2.4;
    const lookY = vy > 120 ? -1.8 : vy < -180 ? 1.8 : 0;
    for (const side of [-1, 1]) {
      const ex = side * 6.5 + lookX;
      const ey = -3 + lookY;
      if (happy) {
        ctx.strokeStyle = eyeColor;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, ey + 1, 3.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        circle(ctx, ex, ey, 3.6, eyeColor);
        if (starEyes) {
          star4(ctx, ex - 0.5, ey - 0.6, 2.3, '#fff6b8');
        } else {
          circle(ctx, ex - 1.1, ey - 1.2, 1.35, '#ffffff');
        }
      }
    }
    // Mulut
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (vy < -320) {
      ctx.arc(lookX, 4.5, 2.5, 0, TAU);
    } else if (vy > 220 || happy) {
      ctx.arc(lookX, 2.6, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
    } else {
      ctx.arc(lookX, 3.2, 2.6, 0.2 * Math.PI, 0.8 * Math.PI);
    }
    ctx.stroke();
  }

  /* ---------- Gambar masing-masing skin ---------- */

  function drawAwan(ctx, facing, vy, time, happy) {
    const droop = Math.max(-0.35, Math.min(0.45, -vy * 0.00055));
    // Syal ekor berkibar
    ctx.save();
    ctx.translate(-facing * 12, 8);
    ctx.rotate(facing * (0.25 + droop * 1.2) + Math.sin(time * 9) * 0.18);
    ctx.fillStyle = '#47b8ff';
    ctx.strokeStyle = '#12395c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.quadraticCurveTo(-facing * 11, -5, -facing * 16, 4);
    ctx.quadraticCurveTo(-facing * 9, 9, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Telinga awan bergoyang
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -13);
      ctx.rotate(side * (0.28 + droop) + Math.sin(time * 6 + side) * 0.08);
      ctx.fillStyle = '#e7f7ff';
      ctx.strokeStyle = '#12395c';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, -5, 5.5, 8.5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Badan awan gembul multi-puff
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#12395c';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -4, 15.5, 0, TAU);
    ctx.arc(-11, 4, 10, 0, TAU);
    ctx.arc(11, 4, 10, 0, TAU);
    ctx.arc(0, 7, 12.5, 0, TAU);
    ctx.fill();
    // Garis luar halus
    ctx.beginPath();
    ctx.arc(0, 0, 18.5, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    // Bayangan biru langit di bawah perut
    ctx.fillStyle = '#cfefff';
    ctx.beginPath();
    ctx.arc(0, 3, 15.5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
    // Kontur luar berombak lembut
    ctx.strokeStyle = '#12395c';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -1, 18.5, 0, TAU);
    ctx.stroke();
    // Jambul awan kecil
    circle(ctx, -5, -16, 5.5, '#ffffff');
    circle(ctx, 4, -17, 6.2, '#ffffff');
    ctx.strokeStyle = '#12395c';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(-5, -16, 5.5, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, -17, 6.2, Math.PI * 1.05, Math.PI * 2.05);
    ctx.stroke();

    // Kaki mungil
    const kick = Math.sin(time * 10) * (vy > 0 ? 1.5 : 3);
    ctx.fillStyle = '#52bbff';
    ctx.strokeStyle = '#12395c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-7, 17 + kick * 0.3, 4.8, 3.4, 0, 0, TAU);
    ctx.ellipse(7, 17 - kick * 0.3, 4.8, 3.4, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Pipi merona
    circle(ctx, -10.5 + facing * 1.5, 2.5, 3.1, 'rgba(255, 130, 158, 0.72)');
    circle(ctx, 10.5 + facing * 1.5, 2.5, 3.1, 'rgba(255, 130, 158, 0.72)');
    drawEyes(ctx, facing, vy, '#12395c', false, happy);
  }

  function drawRubah(ctx, facing, vy, time, happy) {
    const droop = Math.max(-0.35, Math.min(0.45, -vy * 0.00055));
    // Ekor berapi lembut
    ctx.save();
    ctx.translate(-facing * 12, 9);
    ctx.rotate(facing * (0.2 + droop * 1.1) + Math.sin(time * 8) * 0.2);
    ctx.fillStyle = '#ff7b2e';
    ctx.strokeStyle = '#3a1a0d';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(-facing * 16, -14, -facing * 24, -1);
    ctx.quadraticCurveTo(-facing * 18, 13, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ujung ekor krem-api berkilau
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.moveTo(-facing * 14, -5);
    ctx.quadraticCurveTo(-facing * 23, -3, -facing * 24, -1);
    ctx.quadraticCurveTo(-facing * 20, 8, -facing * 12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Telinga rubah runcing
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 10, -13);
      ctx.rotate(side * (0.24 + droop * 0.85) + Math.sin(time * 7 + side) * 0.06);
      ctx.fillStyle = '#ff8a3d';
      ctx.strokeStyle = '#3a1a0d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.lineTo(0, -14);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Ujung telinga gelap
      ctx.fillStyle = '#472318';
      ctx.beginPath();
      ctx.moveTo(-2.8, -6);
      ctx.lineTo(0, -14);
      ctx.lineTo(2.8, -6);
      ctx.closePath();
      ctx.fill();
      // Bagian dalam krem
      ctx.fillStyle = '#fff0d6';
      ctx.beginPath();
      ctx.moveTo(-3, 2);
      ctx.lineTo(0, -5);
      ctx.lineTo(3, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Badan rubah oranye-krem
    ctx.fillStyle = '#ff8a3d';
    ctx.strokeStyle = '#3a1a0d';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17.5, 17, 0, 0, TAU);
    ctx.fill();
    // Pipi dan perut krem
    ctx.fillStyle = '#fff0d6';
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 13.5, 9.5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a1a0d';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17.5, 17, 0, 0, TAU);
    ctx.stroke();

    // Kaki gelap mungil
    ctx.fillStyle = '#4a2316';
    ctx.beginPath();
    ctx.ellipse(-7, 16.5, 4.4, 3.2, 0, 0, TAU);
    ctx.ellipse(7, 16.5, 4.4, 3.2, 0, 0, TAU);
    ctx.fill();

    // Hidung rubah & mata
    circle(ctx, facing * 2.4, 0.8, 2.2, '#3a1a0d');
    circle(ctx, -10 + facing * 1.5, 3, 2.8, 'rgba(255, 108, 82, 0.5)');
    circle(ctx, 10 + facing * 1.5, 3, 2.8, 'rgba(255, 108, 82, 0.5)');
    drawEyes(ctx, facing, vy, '#3a1a0d', false, happy);
  }

  function drawBintang(ctx, facing, vy, time, happy) {
    const wave = Math.sin(time * 7) * 3;
    // Aura nebula halus
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 27);
    halo.addColorStop(0, 'rgba(181, 152, 255, 0.5)');
    halo.addColorStop(1, 'rgba(111, 101, 232, 0)');
    circle(ctx, 0, 0, 27, halo);

    // Jubah roh melayang bergelombang
    const grad = ctx.createLinearGradient(0, -18, 0, 22);
    grad.addColorStop(0, '#8d84ff');
    grad.addColorStop(0.6, '#5a4ed4');
    grad.addColorStop(1, '#3b2c99');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#1b1447';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -2, 16.5, Math.PI, 0);
    ctx.lineTo(16.5, 12);
    ctx.quadraticCurveTo(10, 21 + wave * 0.4, 5, 14);
    ctx.quadraticCurveTo(0, 22 - wave * 0.5, -5, 14);
    ctx.quadraticCurveTo(-10, 21 + wave * 0.4, -16.5, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Syal galaksi terang
    ctx.fillStyle = '#b4f3ff';
    ctx.beginPath();
    ctx.ellipse(0, 6, 11, 3.2, 0, 0, TAU);
    ctx.fill();

    // Mahkota bulan sabit emas melayang di atas kepala
    ctx.save();
    ctx.translate(0, -22 + Math.sin(time * 5) * 1.6);
    ctx.rotate(Math.sin(time * 3) * 0.1);
    ctx.fillStyle = '#ffe066';
    ctx.strokeStyle = '#6b4700';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0.22 * Math.PI, 1.78 * Math.PI);
    ctx.arc(3.2, -1, 6.2, 1.65 * Math.PI, 0.35 * Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    star4(ctx, 8, -2, 3.6, '#fff8c7');
    ctx.restore();

    // Bintang kecil di pipi & mata berbintang
    star4(ctx, -10 + facing * 1.5, 2.2, 2.8, '#ffe27a');
    star4(ctx, 10 + facing * 1.5, 2.2, 2.8, '#ffe27a');
    drawEyes(ctx, facing, vy, '#150e3d', true, happy);
  }

  function drawNaga(ctx, facing, vy, time, happy) {
    const flap = Math.sin(time * 14) * 0.32;
    const droop = Math.max(-0.3, Math.min(0.4, -vy * 0.0005));

    // Sayap awan emas-putih mengepak
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.translate(14, -2);
      ctx.rotate(-0.18 + flap);
      ctx.fillStyle = '#f5fff8';
      ctx.strokeStyle = '#d99a00';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.quadraticCurveTo(9, -12, 19, -8);
      ctx.quadraticCurveTo(22, -1, 15, 3);
      ctx.quadraticCurveTo(18, 9, 9, 9);
      ctx.quadraticCurveTo(4, 11, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Ekor naga berayun
    ctx.save();
    ctx.translate(-facing * 12, 10);
    ctx.rotate(facing * (0.2 + droop) + Math.sin(time * 8) * 0.22);
    ctx.fillStyle = '#229e67';
    ctx.strokeStyle = '#0d3624';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.quadraticCurveTo(-facing * 14, -2, -facing * 20, -10);
    ctx.quadraticCurveTo(-facing * 17, 6, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    circle(ctx, -facing * 20, -10, 4.2, '#ffe066');
    ctx.restore();

    // Tanduk emas melengkung
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.fillStyle = '#ffd245';
      ctx.strokeStyle = '#5c3c00';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(5, -14);
      ctx.quadraticCurveTo(11, -24, 15, -21);
      ctx.quadraticCurveTo(12, -15, 9, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Badan naga zamrud
    ctx.fillStyle = '#29b879';
    ctx.strokeStyle = '#0d3624';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 16.5, 0, 0, TAU);
    ctx.fill();
    // Perut sisik emas krem
    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 11.5, 8.5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d49d1a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.lineTo(7, 5);
    ctx.moveTo(-8, 9.5);
    ctx.lineTo(8, 9.5);
    ctx.stroke();
    ctx.strokeStyle = '#0d3624';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 16.5, 0, 0, TAU);
    ctx.stroke();

    // Kumis emas mungil
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 11, 2);
      ctx.quadraticCurveTo(side * 18, 0 + Math.sin(time * 9 + side) * 2, side * 21, 5);
      ctx.stroke();
    }

    // Kaki mungil
    ctx.fillStyle = '#1d8a59';
    ctx.strokeStyle = '#0d3624';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(-7, 16.5, 4.6, 3.2, 0, 0, TAU);
    ctx.ellipse(7, 16.5, 4.6, 3.2, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    drawEyes(ctx, facing, vy, '#0d3624', false, happy);
  }

  function drawCharacter(ctx, id, opts) {
    const {
      x = 0,
      y = 0,
      vx = 0,
      vy = 0,
      sx = 1,
      sy = 1,
      facing = 1,
      time = 0,
      airReady = false,
      power = null,
      shield = false,
      combo = 0,
      happy = false,
      hurt = false,
    } = opts || {};

    ctx.save();
    ctx.translate(x, y);
    if (hurt && Math.floor(time * 24) % 2 === 0) ctx.globalAlpha = 0.55;

    // Sedikit miring mengikuti kecepatan horizontal
    const tilt = Math.max(-0.24, Math.min(0.24, vx * 0.00052));
    ctx.rotate(tilt);

    // Aura kombo pelangi saat kombo >= 2
    if (combo >= 2) {
      const aura = ctx.createRadialGradient(0, 0, 10, 0, 0, 32);
      const hue = (time * 180) % 360;
      aura.addColorStop(0, 'hsla(' + hue + ', 95%, 68%, 0.45)');
      aura.addColorStop(1, 'hsla(' + ((hue + 80) % 360) + ', 95%, 68%, 0)');
      circle(ctx, 0, 0, 32, aura);
    }

    ctx.save();
    ctx.scale(sx, sy);

    if (power === 'rocket') drawRocketBack(ctx, time);
    if (airReady) drawAirWings(ctx, time, power);

    if (id === 'rubah') drawRubah(ctx, facing, vy, time, happy);
    else if (id === 'bintang') drawBintang(ctx, facing, vy, time, happy);
    else if (id === 'naga') drawNaga(ctx, facing, vy, time, happy);
    else drawAwan(ctx, facing, vy, time, happy);

    if (power === 'propeller') drawPropellerHat(ctx, time);
    ctx.restore();

    if (shield) drawShieldBubble(ctx, time);
    ctx.restore();
  }

  function drawTrail(ctx, id, p) {
    const pal = PALETTES[id] || PALETTES.awan;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    if (p.rainbow) {
      circle(ctx, p.x, p.y, p.size, p.color);
    } else if (pal.trailType === 'leaf') {
      drawLeaf(ctx, p.x, p.y, p.size * 1.15, p.rot || 0, p.color);
    } else if (pal.trailType === 'galaxy') {
      star4(ctx, p.x, p.y, p.size * 1.25, p.color);
    } else if (pal.trailType === 'rainbow') {
      drawBolt(ctx, p.x, p.y, p.size * 1.3, p.rot || 0, p.color);
    } else {
      circle(ctx, p.x, p.y, p.size, p.color);
    }
    ctx.restore();
  }

  /* ---------- Pratinjau Toko (berbeda nyata & animatif untuk 4 skin) ---------- */

  function preview(ctx, w, h, id, time) {
    const pal = PALETTES[id] || PALETTES.awan;
    const t = time || 0;
    ctx.save();

    // Latar langit khas masing-masing skin
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, pal.bg[0]);
    bg.addColorStop(0.55, pal.bg[1]);
    bg.addColorStop(1, pal.bg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Aksen langit per skin
    if (id === 'awan') {
      // Matahari pastel & awan lembut
      circle(ctx, w * 0.82, h * 0.22, h * 0.14, 'rgba(255, 249, 196, 0.9)');
      for (let i = 0; i < 4; i++) {
        const cx = ((i * w * 0.34 + t * 18) % (w + 60)) - 30;
        const cy = h * (0.2 + (i % 2) * 0.22);
        circle(ctx, cx, cy, 14, 'rgba(255,255,255,0.65)');
        circle(ctx, cx + 12, cy + 3, 11, 'rgba(255,255,255,0.65)');
        circle(ctx, cx - 12, cy + 4, 10, 'rgba(255,255,255,0.65)');
      }
    } else if (id === 'rubah') {
      // Matahari senja besar & daun gugur melayang
      circle(ctx, w * 0.5, h * 0.62, h * 0.28, 'rgba(255, 214, 118, 0.55)');
      for (let i = 0; i < 8; i++) {
        const lx = ((i * 57 + t * 28) % (w + 24)) - 12;
        const ly = ((i * 41 + t * 22) % (h + 24)) - 12;
        drawLeaf(ctx, lx, ly, 5.5, t * 2 + i, pal.trailColors[i % 3]);
      }
    } else if (id === 'bintang') {
      // Pita aurora & bintang berkedip
      ctx.strokeStyle = 'rgba(110, 255, 212, 0.35)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const y = h * 0.34 + Math.sin(x * 0.03 + t * 2) * 14;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < 16; i++) {
        const sx = (i * 0.317 % 1) * w;
        const sy = (i * 0.531 % 1) * h * 0.85;
        const r = 2 + Math.abs(Math.sin(t * 2.5 + i)) * 2.6;
        star4(ctx, sx, sy, r, i % 2 ? '#fff4b8' : '#b2f7ff');
      }
    } else if (id === 'naga') {
      // Pelangi melengkung & percikan petir pelangi
      const cols = ['#ff6b6b', '#ffd93d', '#55ef9a', '#5cd6ff', '#c57dff'];
      for (let i = 0; i < cols.length; i++) {
        ctx.strokeStyle = cols[i] + '66';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.92, h * 0.72 - i * 6, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = t * 1.8 + (i * TAU) / 6;
        drawBolt(ctx, w * 0.5 + Math.cos(a) * w * 0.34, h * 0.48 + Math.sin(a) * h * 0.24, 7, a, cols[i % cols.length]);
      }
    }

    // Pijakan awan di bawah Piko
    const px = w * 0.5;
    const py = h * 0.77;
    const scale = Math.min(w, h) / 118;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(18, 57, 92, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-20, 4, 11, 0, TAU);
    ctx.arc(-7, 1, 14, 0, TAU);
    ctx.arc(9, 1, 14, 0, TAU);
    ctx.arc(21, 5, 10, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Piko melompat gembira dengan squash-and-stretch
    const phase = (t * 2.1) % 1;
    const bounce = Math.sin(phase * Math.PI);
    const vy = Math.cos(phase * Math.PI) * 520;
    const squash = phase < 0.12 ? 1.18 : phase > 0.88 ? 1.12 : 1 - bounce * 0.12;
    const stretch = 1 / squash;

    ctx.save();
    ctx.translate(w * 0.5, h * 0.62 - bounce * h * 0.22);
    ctx.scale(scale * 1.25, scale * 1.25);
    drawCharacter(ctx, id, {
      x: 0,
      y: 0,
      vx: Math.sin(t * 2) * 120,
      vy,
      sx: squash,
      sy: stretch,
      facing: Math.sin(t * 1.2) >= 0 ? 1 : -1,
      time: t,
      airReady: true,
      happy: bounce > 0.65,
      combo: id === 'naga' ? 3 : 0,
    });
    ctx.restore();

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const pal = PALETTES[id];
    data[id] = {
      id,
      primary: pal.primary,
      secondary: pal.secondary,
      accent: pal.accent,
      trailType: pal.trailType,
      trailColors: pal.trailColors,
      draw: (ctx, opts) => drawCharacter(ctx, id, opts),
      drawTrail: (ctx, p) => drawTrail(ctx, id, p),
    };
  }

  skins.define('lompat-awan', data, preview);
})();
