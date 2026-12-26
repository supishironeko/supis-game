/* Juragan Warung - 4 skin etalase & suasana warung untuk panggung game dan pratinjau toko. */
(function () {
  'use strict';

  const { skins } = window.Supis;
  const TAU = Math.PI * 2;

  const PALETTES = {
    dasar: {
      id: 'dasar',
      name: 'Warung Kayu',
      skyTop: '#ffdfa8',
      skyBot: '#f5b86e',
      roofA: '#c43e2b',
      roofB: '#fff3d6',
      roofTrim: '#6e2812',
      wallTop: '#f5dfc0',
      wallBot: '#d9b482',
      pillar: '#7a441f',
      pillarHi: '#a66434',
      counterTop: '#c48341',
      counterFront: '#8c5223',
      counterEdge: '#4f2a0e',
      signBg: '#2b1b12',
      signBorder: '#f0b84a',
      signText: '#fff3cf',
      floorA: '#ebd3b0',
      floorB: '#dec096',
      accent: '#ffb02e',
      spark: ['#ffd86b', '#ff9b42', '#fff4cc'],
    },
    perak: {
      id: 'perak',
      name: 'Warung Neon',
      skyTop: '#161b3a',
      skyBot: '#2e1d52',
      roofA: '#1d244d',
      roofB: '#35286b',
      roofTrim: '#2ef2ff',
      wallTop: '#24294a',
      wallBot: '#181c36',
      pillar: '#2d3561',
      pillarHi: '#53629e',
      counterTop: '#333d6e',
      counterFront: '#1f264a',
      counterEdge: '#ff4fd8',
      signBg: '#0c1026',
      signBorder: '#2ef2ff',
      signText: '#7bf9ff',
      floorA: '#292e4f',
      floorB: '#212642',
      accent: '#2ef2ff',
      spark: ['#2ef2ff', '#ff4fd8', '#ffe36e'],
    },
    safir: {
      id: 'safir',
      name: 'Warung Bali',
      skyTop: '#9be7f5',
      skyBot: '#fce2a6',
      roofA: '#a65e2e',
      roofB: '#d98f45',
      roofTrim: '#f5c747',
      wallTop: '#f5e6cc',
      wallBot: '#dfbf93',
      pillar: '#a84b2d',
      pillarHi: '#d47448',
      counterTop: '#c98842',
      counterFront: '#8f4d24',
      counterEdge: '#592c12',
      signBg: '#4d2312',
      signBorder: '#f5c747',
      signText: '#fff6d1',
      floorA: '#e8d4b4',
      floorB: '#d6ba92',
      accent: '#f5c747',
      spark: ['#ffffff', '#ffe570', '#ff9a52'],
    },
    mahkota: {
      id: 'mahkota',
      name: 'Istana Rasa',
      skyTop: '#2e1a47',
      skyBot: '#6e385c',
      roofA: '#8c1932',
      roofB: '#b82545',
      roofTrim: '#ffd452',
      wallTop: '#faf3e6',
      wallBot: '#e8d9be',
      pillar: '#f7f0e1',
      pillarHi: '#ffffff',
      counterTop: '#fff7e6',
      counterFront: '#d9c6a3',
      counterEdge: '#c9921c',
      signBg: '#3a0d1c',
      signBorder: '#ffd452',
      signText: '#ffe994',
      floorA: '#f2e8d5',
      floorB: '#e3d3b5',
      accent: '#ffd452',
      spark: ['#fff4b8', '#ffd452', '#ff8da8'],
    },
  };

  function rr(ctx, x, y, w, h, rad) {
    const r = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function star4(ctx, x, y, r, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const d = i % 2 === 0 ? r : r * 0.32;
      if (i === 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
      else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function drawKamboja(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 5);
      ctx.fillStyle = '#fffdf5';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.56, r * 0.36, r * 0.56, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd038';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawPayung(ctx, x, y, r, accent) {
    ctx.save();
    ctx.strokeStyle = '#6e3d19';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + r * 1.45);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.strokeStyle = '#6e3d19';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#fffdf0';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.38, y);
    ctx.quadraticCurveTo(x, y - r * 1.05, x + r * 0.38, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd452';
    ctx.beginPath();
    ctx.arc(x, y - r - 2, 3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawChandelier(ctx, x, y, scale, time, reduced) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#d9a12b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 2);
    ctx.moveTo(-24, 4);
    ctx.quadraticCurveTo(0, 14, 24, 4);
    ctx.moveTo(-14, 2);
    ctx.quadraticCurveTo(0, 9, 14, 2);
    ctx.stroke();

    const beads = [-24, -12, 0, 12, 24];
    for (let i = 0; i < beads.length; i++) {
      const bx = beads[i];
      const by = 6 + (2 - Math.abs(i - 2)) * 2.5;
      const glow = reduced ? 0.85 : 0.65 + 0.35 * Math.sin(time * 5 + i * 1.3);
      ctx.fillStyle = 'rgba(255, 243, 184, ' + glow.toFixed(2) + ')';
      ctx.beginPath();
      ctx.moveTo(bx, by - 5);
      ctx.lineTo(bx + 3.5, by);
      ctx.lineTo(bx, by + 6);
      ctx.lineTo(bx - 3.5, by);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFacadeDecor(ctx, id, box, time, opts) {
    const o = opts || {};
    const reduced = Boolean(o.reducedMotion);
    const p = PALETTES[id] || PALETTES.dasar;
    const { x, y, w, h, awningH, counterY } = box;

    ctx.save();
    if (id === 'dasar') {
      // Tenda garis merah-krem rapi & lentera kayu hangat
      const stripes = 10;
      const sw = w / stripes;
      const scallopH = Math.min(9, awningH * 0.28);
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? p.roofA : p.roofB;
        ctx.fillRect(x + i * sw, y, sw + 0.5, awningH - scallopH);
        ctx.beginPath();
        ctx.ellipse(x + i * sw + sw / 2, y + awningH - scallopH, sw / 2, scallopH, 0, 0, Math.PI);
        ctx.fill();
      }
      ctx.strokeStyle = p.roofTrim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();

      // Dua lentera hangat bergoyang lembut di tepi
      const sway = reduced ? 0 : Math.sin(time * 2.2) * 2.5;
      for (const lx of [x + 28, x + w - 28]) {
        const ly = y + awningH + 16;
        ctx.strokeStyle = '#5c2d12';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lx, y + awningH - 2);
        ctx.lineTo(lx + sway, ly - 8);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 206, 102, 0.3)';
        ctx.beginPath();
        ctx.arc(lx + sway, ly, 14, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffbf47';
        ctx.strokeStyle = '#7a3b10';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(lx + sway, ly, 6.5, 8.5, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    } else if (id === 'perak') {
      // Kanopi gelap + pipa neon & deretan lampu warna-warni
      const rg = ctx.createLinearGradient(x, y, x, y + awningH);
      rg.addColorStop(0, '#19214a');
      rg.addColorStop(1, '#312566');
      ctx.fillStyle = rg;
      rr(ctx, x, y, w, awningH, 6);
      ctx.fill();
      ctx.strokeStyle = '#2ef2ff';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Garis neon magenta di bibir etalase
      ctx.strokeStyle = '#ff4fd8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x + 8, counterY);
      ctx.lineTo(x + w - 8, counterY);
      ctx.stroke();

      // Lampu warna-warni kelap-kelip
      const bulbColors = ['#2ef2ff', '#ff4fd8', '#ffe359', '#57ff9a'];
      const count = 9;
      for (let i = 0; i < count; i++) {
        const bx = x + 22 + (i * (w - 44)) / (count - 1);
        const by = y + awningH + 5 + Math.sin((i / (count - 1)) * Math.PI) * 5;
        const pulse = reduced ? 0.9 : 0.45 + 0.55 * Math.sin(time * 5.2 + i * 0.9);
        const col = bulbColors[i % bulbColors.length];
        ctx.globalAlpha = pulse * 0.38;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, 9, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 0.45 + pulse * 0.55;
        ctx.beginPath();
        ctx.arc(bx, by, 3.8, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (id === 'safir') {
      // Atap alang-alang emas + gapura ukir di sisi kiri/kanan + payung tedung + kamboja jatuh
      const rg = ctx.createLinearGradient(x, y, x, y + awningH);
      rg.addColorStop(0, '#c77c32');
      rg.addColorStop(1, '#8c471b');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + awningH);
      ctx.lineTo(x + 14, y);
      ctx.lineTo(x + w - 14, y);
      ctx.lineTo(x + w + 6, y + awningH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f5c747';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Rumbai janur kuning di tepi atap
      const segs = 14;
      const segW = w / segs;
      ctx.fillStyle = '#f7d354';
      for (let i = 0; i < segs; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * segW, y + awningH);
        ctx.lineTo(x + (i + 0.5) * segW, y + awningH + 9);
        ctx.lineTo(x + (i + 1) * segW, y + awningH);
        ctx.closePath();
        ctx.fill();
      }

      // Gapura bata ukir bertingkat di sisi kiri & kanan
      for (const side of [0, 1]) {
        const gx = side === 0 ? x + 4 : x + w - 24;
        ctx.fillStyle = '#b55432';
        ctx.strokeStyle = '#5c2310';
        ctx.lineWidth = 1.5;
        ctx.fillRect(gx, y + awningH + 4, 20, counterY - (y + awningH + 4));
        ctx.strokeRect(gx, y + awningH + 4, 20, counterY - (y + awningH + 4));
        // Undakan batu gapura
        ctx.fillStyle = '#e08955';
        ctx.fillRect(gx - 2, y + awningH + 14, 24, 5);
        ctx.fillRect(gx - 2, y + awningH + 34, 24, 5);
        ctx.fillStyle = '#f5c747';
        ctx.fillRect(gx + 5, y + awningH + 22, 10, 8);
      }

      // Payung tedung kiri & kanan
      drawPayung(ctx, x + 42, y + awningH + 24, 18, '#f5c747');
      drawPayung(ctx, x + w - 42, y + awningH + 24, 18, '#e85d3f');

      // Bunga kamboja gugur lembut (deterministik dari time)
      const count = reduced ? 3 : 6;
      for (let i = 0; i < count; i++) {
        const phase = ((time * 0.22 + i * 0.19) % 1);
        const fx = x + 30 + ((i * 83) % Math.max(40, w - 60)) + (reduced ? 0 : Math.sin(time * 1.8 + i) * 14);
        const fy = y + awningH + phase * (h - awningH);
        ctx.globalAlpha = 0.85 * Math.sin(phase * Math.PI);
        drawKamboja(ctx, fx, fy, 6.5, time * (i % 2 ? 1.2 : -1.2) + i);
      }
      ctx.globalAlpha = 1;
    } else if (id === 'mahkota') {
      // Kanopi beludru merah-emas + pilar marmer + lampu kristal + kilau emas
      const rg = ctx.createLinearGradient(x, y, x, y + awningH);
      rg.addColorStop(0, '#781028');
      rg.addColorStop(1, '#b52242');
      ctx.fillStyle = rg;
      rr(ctx, x - 4, y, w + 8, awningH, 6);
      ctx.fill();
      ctx.strokeStyle = '#ffd452';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Rumbai mahkota emas
      ctx.strokeStyle = '#ffd452';
      ctx.lineWidth = 2;
      for (let sx = x + 16; sx < x + w - 16; sx += 28) {
        ctx.beginPath();
        ctx.arc(sx + 14, y + awningH, 14, 0, Math.PI);
        ctx.stroke();
      }

      // Pilar marmer putih dengan kapitel emas
      for (const px of [x + 6, x + w - 24]) {
        const pg = ctx.createLinearGradient(px, 0, px + 18, 0);
        pg.addColorStop(0, '#e6dac5');
        pg.addColorStop(0.5, '#ffffff');
        pg.addColorStop(1, '#d9c8a9');
        ctx.fillStyle = pg;
        ctx.fillRect(px, y + awningH + 2, 18, counterY - (y + awningH + 2));
        ctx.strokeStyle = '#c9982c';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(px, y + awningH + 2, 18, counterY - (y + awningH + 2));
        // Mahkota pilar
        ctx.fillStyle = '#ffd452';
        ctx.fillRect(px - 3, y + awningH + 2, 24, 7);
        ctx.fillRect(px - 3, counterY - 7, 24, 7);
      }

      // Lampu kristal di tengah atas
      drawChandelier(ctx, x + w * 0.5, y + awningH + 18, 1, time, reduced);

      // Kilau emas berkelip
      const count = reduced ? 3 : 7;
      for (let i = 0; i < count; i++) {
        const blink = reduced ? 0.7 : Math.max(0, Math.sin(time * 3.4 + i * 1.7));
        const sx = x + 36 + ((i * 71) % Math.max(40, w - 72));
        const sy = y + awningH + 12 + ((i * 37) % Math.max(20, counterY - y - awningH - 18));
        ctx.globalAlpha = blink * 0.9;
        star4(ctx, sx, sy, 5.5, time * 0.9 + i, i % 2 ? '#fff4b8' : '#ffd452');
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function preview(ctx, w, h, id, time) {
    const p = PALETTES[id] || PALETTES.dasar;
    const reduced = Boolean(window.Supis && window.Supis.reducedMotion);
    ctx.save();

    // Latar langit
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(1, p.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Bidang warung proporsional terhadap w x h
    const padX = Math.max(10, w * 0.08);
    const boxW = w - padX * 2;
    const topY = h * 0.14;
    const awningH = Math.max(18, h * 0.18);
    const counterY = h * 0.68;

    // Dinding dalam warung
    const wall = ctx.createLinearGradient(0, topY, 0, counterY);
    wall.addColorStop(0, p.wallTop);
    wall.addColorStop(1, p.wallBot);
    ctx.fillStyle = wall;
    ctx.fillRect(padX + 6, topY + awningH - 2, boxW - 12, counterY - (topY + awningH - 2));

    // Papan nama kecil di atas etalase
    const signW = boxW * 0.56;
    const signH = Math.max(16, h * 0.14);
    const signX = w / 2 - signW / 2;
    const signY = topY + awningH + h * 0.08;
    rr(ctx, signX, signY, signW, signH, 5);
    ctx.fillStyle = p.signBg;
    ctx.fill();
    ctx.strokeStyle = p.signBorder;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = p.signText;
    ctx.font = '700 ' + Math.max(9, Math.round(h * 0.085)) + 'px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.name.toUpperCase(), w / 2, signY + signH / 2 + 0.5);

    // Tiga sajian di atas etalase
    const dishColors = ['#e8682c', '#29b8b0', '#c95bd9'];
    for (let i = 0; i < 3; i++) {
      const dx = w / 2 + (i - 1) * (boxW * 0.22);
      const dy = counterY - 5;
      ctx.fillStyle = '#fff9eb';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 10, 4.5, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = dishColors[i];
      ctx.beginPath();
      ctx.arc(dx, dy - 3, 6.5, Math.PI, 0);
      ctx.fill();
      // Uap hangat bergerak
      const lift = reduced ? 0 : ((time * 12 + i * 5) % 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(dx, dy - 10 - lift * 0.4);
      ctx.lineTo(dx + Math.sin(time * 3 + i) * 2, dy - 15 - lift * 0.4);
      ctx.stroke();
    }

    // Dekorasi khas skin
    drawFacadeDecor(
      ctx,
      id,
      { x: padX, y: topY, w: boxW, h: h - topY - 8, awningH, counterY },
      time,
      { reducedMotion: reduced }
    );

    // Meja etalase depan
    ctx.fillStyle = p.counterTop;
    ctx.fillRect(padX, counterY, boxW, 7);
    ctx.fillStyle = p.counterFront;
    ctx.fillRect(padX + 2, counterY + 7, boxW - 4, h - counterY - 12);
    ctx.strokeStyle = p.counterEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, counterY, boxW, h - counterY - 6);

    // Koin emas memantul di kanan bawah pratinjau
    const bob = reduced ? 0 : Math.sin(time * 4) * 3;
    const cx = w - padX - 18;
    const cy = counterY - 14 + bob;
    ctx.fillStyle = '#ffd038';
    ctx.strokeStyle = '#8a5200';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7a4500';
    ctx.font = '700 9px Lexend, sans-serif';
    ctx.fillText('Rp', cx, cy + 0.5);

    ctx.restore();
  }

  const data = {};
  for (const id of Object.keys(PALETTES)) {
    const p = PALETTES[id];
    data[id] = {
      id,
      palette: p,
      drawFacadeDecor: (ctx, box, time, opts) => drawFacadeDecor(ctx, id, box, time, opts),
    };
  }

  skins.define('juragan-warung', data, preview);
})();
