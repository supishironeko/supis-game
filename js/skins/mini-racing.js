/* Skin Mini Racing: gambar mobil dan motor pemain beserta jejak dan nitronya. Dipakai game dan toko.
   Semua hanya hiasan: ukuran tabrakan dan kecepatan ada di js/games/mini-racing-garage.js.

   Satu skin berisi:
   - sparks         warna serpihan saat menabrak
   - boom           suara tambahan saat nitro menyala (opsional)
   - ground(ctx, art, trace, pose) jejak dan cahaya di aspal, digambar sebelum bayangan kendaraan
   - draw(ctx, art, kind, turn, trace, pose, tilt)  satu kendaraan utuh
   - car dan bike, masing-masing: { half, lamp, wheels: [[x, jari-jari], ...], body(ctx, pose), wheel(ctx, r, turn, pose, index),
     nitro(ctx, trace, pose), spray(ctx, trace, pose) }
     half: setengah panjang gambar. lamp: posisi lampu depan. spray: percikan di depan badan (opsional).

   Titik nol: tengah bawah kendaraan, tepat di aspal, menghadap ke kanan.
   pose  = { time, power, boosting, braking }, power 0 sampai 1 adalah kecepatan dibanding kecepatan tertinggi.
   trace = { x, y, size }: titik yang tadi dilewati, terhadap posisi sekarang. x selalu ke kiri. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const ID = 'mini-racing';
  const TAU = Math.PI * 2;
  const TRACE_SIZE = 26; // langkah 1/60 detik

  const DARK = '#10201f';
  const TYRE = '#1a2226';
  const RIM = '#d5dee0';
  const STEEL = '#8c9ba0';

  if (Supis.sound) {
    Supis.sound.define({
      'mini-racing:api': [['noise', 300, 1500, 0.5, 0.4, 0], ['noise', 1200, 260, 0.4, 0.3, 0.12]],
      'mini-racing:ombak': [['noise', 900, 4200, 0.35, 0.34, 0], ['noise', 4200, 1200, 0.5, 0.24, 0.3]],
      'mini-racing:juara': [['square', 1047, 1047, 0.06, 0.07, 0], ['square', 1319, 1319, 0.06, 0.07, 0.06], ['square', 1568, 1568, 0.06, 0.07, 0.12], ['square', 2093, 2093, 0.2, 0.07, 0.18]],
    });
  }

  /* ---------- Bantuan ---------- */

  const svg = (d) => new Path2D(d);

  function fill(ctx, path, color) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  function circle(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function hash(n) {
    const value = Math.sin(n * 127.1 + 3.3) * 43758.5453;
    return value - Math.floor(value);
  }

  const beat = (pose, rate) => (still ? 0 : pose.time * rate);

  /** Pita datar yang mengikuti jejak dan menipis ke belakang. */
  function ribbon(ctx, trace, x, y, width, to, wave, color) {
    const last = Math.max(2, Math.floor((trace.size - 1) * to));
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i <= last; i++) ctx.lineTo(x + trace.x[i], y + trace.y[i] + Math.sin(i * 0.7 - wave) * i * 0.12 - (width * (1 - i / last)) / 2);
    for (let i = last; i >= 0; i--) ctx.lineTo(x + trace.x[i], y + trace.y[i] + Math.sin(i * 0.7 - wave) * i * 0.12 + (width * (1 - i / last)) / 2);
    ctx.fill();
  }

  function plainWheel(ctx, r) {
    circle(ctx, 0, 0, r, TYRE);
    circle(ctx, 0, 0, r * 0.6, RIM);
    ctx.fillStyle = STEEL;
    ctx.fillRect(-r * 0.55, -1.2, r * 1.1, 2.4);
    ctx.fillRect(-1.2, -r * 0.55, 2.4, r * 1.1);
  }

  /** Pelek berjari-jari tebal. */
  function spokes(ctx, r, count, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.stroke();
  }

  /* ---------- Harian (gratis) ---------- */

  const LIME = '#b7d334';
  const LIME_DEEP = '#81981d';
  const INK = '#0b2a33';
  const CORAL = '#ff6552';
  const CORAL_DEEP = '#ba4137';
  const COIN = '#ffc531';
  const AQUA = '#7fdcd2';

  const CAR = {
    body: svg('M-50 -12 L-51 -26 Q-50 -30 -45 -31 L-31 -33 L-19 -45 Q-16 -48 -11 -48 L9 -48 Q14 -48 18 -45 L31 -33 L45 -29 Q51 -27 51 -20 L50 -12 Q50 -9 46 -9 L-46 -9 Q-50 -9 -50 -12Z'),
    shade: svg('M-50.5 -19 L51 -19 L50 -12 Q50 -9 46 -9 L-46 -9 Q-50 -9 -50 -12Z'),
    stripe: svg('M-4 -33 L8 -33 L3 -9 L-9 -9Z'),
    windows: svg('M-25 -33 L-16 -42.5 Q-14 -44 -11 -44 L-3 -44 L-3 -33Z M1 -33 L1 -44 L9 -44 Q12 -44 14 -42.5 L24.5 -33Z'),
    shine: svg('M-19 -33 L-9 -44 L-5 -44 L-15 -33Z M7 -33 L12 -43.5 L15 -41.5 L11 -33Z'),
    spoiler: svg('M-57 -43 L-37 -43 L-39 -38 L-56 -38Z M-50 -38 L-45 -38 L-41 -31 L-47 -31Z'),
    headlight: svg('M42 -28.5 L49 -25.5 L50.5 -20 L41 -22Z'),
    tail: svg('M-51 -28 L-45 -28 L-45 -21 L-50.7 -21Z'),
    flame: svg('M-50 -19 L-92 -13 L-50 -8Z'),
    flameCore: svg('M-50 -16 L-70 -13 L-50 -10.5Z'),
  };
  const BIKE = {
    frame: svg('M-27 -14 L-6 -25 L10 -23 L12 -14 L-8 -12 L-26 -10Z'),
    engine: svg('M-10 -12 L10 -12 L14 -26 L-10 -27Z'),
    fairing: svg('M-6 -23 L10 -17 L25 -27 L26 -37 L16 -42 L5 -35 L-10 -34Z'),
    fairingShade: svg('M-6 -23 L10 -17 L25 -27 L25.5 -31 L8 -25 L-7.5 -28Z'),
    tail: svg('M-7 -34 L-32 -44 L-35 -39 L-14 -28Z'),
    tailLight: svg('M-32 -44 L-35 -39 L-30.5 -37 L-28 -42.5Z'),
    glass: svg('M15 -42 L24 -39 L17 -52Z'),
    headlight: svg('M22 -37 L27 -35 L26 -28 L20 -31Z'),
    exhaust: svg('M-6 -15 L-34 -20 L-35 -15 L-7 -11Z'),
    leg: svg('M-19 -38 L-3 -36 L4 -25 L-1 -15 L7 -14 L7 -11 L-7 -12 L-3 -24 L-19 -31Z'),
    torso: svg('M-22 -36 L-12 -53 Q-6 -60 3 -56 L6 -49 L-5 -36Z'),
    arm: svg('M-2 -55 L4 -54 L9 -44 L18 -42 L18 -38 L6 -39Z'),
    helmet: svg('M-1 -62 A9.5 9.5 0 1 1 17 -59 L15 -54 L4 -53Z'),
    visor: svg('M9 -66 L17 -63 L17 -57.5 L8 -59Z'),
    flame: svg('M-34 -22 L-74 -17 L-34 -13Z'),
    flameCore: svg('M-34 -19.5 L-53 -17 L-34 -15Z'),
  };

  function plainNitro(half, flame, core) {
    return (ctx, trace, pose) => {
      ctx.save();
      ctx.translate(-half + 2, -14);
      ctx.scale(still ? 1 : 0.8 + 0.35 * Math.abs(Math.sin(pose.time * 41)), 1);
      ctx.translate(half - 2, 14);
      fill(ctx, flame, AQUA);
      fill(ctx, core, '#ffffff');
      ctx.restore();
    };
  }

  const harian = {
    sparks: ['#ffffff', LIME],
    car: {
      half: 50,
      lamp: 50,
      wheels: [[-30, 11], [31, 11]],
      wheel: plainWheel,
      nitro: plainNitro(50, CAR.flame, CAR.flameCore),
      body(ctx, pose) {
        fill(ctx, CAR.spoiler, INK);
        fill(ctx, CAR.body, LIME);
        fill(ctx, CAR.shade, LIME_DEEP);
        fill(ctx, CAR.stripe, '#ffffff');
        fill(ctx, CAR.windows, INK);
        ctx.save();
        ctx.clip(CAR.windows);
        circle(ctx, 5, -36, 5.5, CORAL); // helm pengemudi
        ctx.restore();
        ctx.globalAlpha = 0.35;
        fill(ctx, CAR.shine, AQUA);
        ctx.globalAlpha = 1;
        fill(ctx, CAR.headlight, COIN);
        fill(ctx, CAR.tail, pose.braking ? CORAL : CORAL_DEEP);
        circle(ctx, -30, -11, 13.5, DARK);
        circle(ctx, 31, -11, 13.5, DARK);
      },
    },
    bike: {
      half: 36,
      lamp: 27,
      wheels: [[-27, 13], [28, 13]],
      wheel: plainWheel,
      nitro: plainNitro(36, BIKE.flame, BIKE.flameCore),
      body(ctx, pose) {
        fill(ctx, BIKE.frame, DARK);
        fill(ctx, BIKE.engine, STEEL);
        fill(ctx, BIKE.exhaust, RIM);
        ctx.strokeStyle = STEEL;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(28, -13);
        ctx.lineTo(18, -38);
        ctx.stroke();
        fill(ctx, BIKE.tail, LIME);
        fill(ctx, BIKE.tailLight, pose.braking ? CORAL : CORAL_DEEP);
        fill(ctx, BIKE.glass, AQUA);
        fill(ctx, BIKE.fairing, LIME);
        fill(ctx, BIKE.fairingShade, LIME_DEEP);
        fill(ctx, BIKE.headlight, COIN);
        fill(ctx, BIKE.leg, INK);
        fill(ctx, BIKE.torso, '#ffffff');
        fill(ctx, BIKE.arm, CORAL);
        fill(ctx, BIKE.helmet, CORAL);
        fill(ctx, BIKE.visor, INK);
      },
    },
  };

  /* ---------- Lidah Api: hot rod hitam dan motor chopper, jejaknya terbakar ---------- */

  const FIRE = { black: '#241a20', coal: '#3b2a31', red: '#d8301c', orange: '#ff7a1a', yellow: '#ffc531', pale: '#fff0a8', chrome: '#dbe4e8', chromeDark: '#7f8f98' };

  const HOTROD = {
    body: svg('M-51 -12 L-51 -29 Q-50 -37 -41 -38 L-35 -51 Q-33 -55 -28 -55 L-9 -55 Q-5 -55 -3 -51 L4 -38 L46 -33 Q51 -32 51 -26 L51 -12Z'),
    low: svg('M-51 -17 L51 -17 L51 -10 L-48 -10 Q-51 -10 -51 -13Z'),
    windows: svg('M-32 -38 L-27 -49 Q-26 -50 -24 -50 L-20 -50 L-20 -38Z M-16 -38 L-16 -50 L-9 -50 L-2 -38Z'),
    flames: svg('M51 -31 Q34 -36 20 -32 Q29 -30 26 -28 Q8 -32 -6 -27 Q6 -26 5 -23 Q-14 -27 -33 -19 Q-14 -19 -4 -16 Q-20 -15 -26 -12 L51 -12Z'),
    flamesCore: svg('M51 -27 Q38 -31 28 -28 Q36 -26 32 -24 Q18 -27 8 -22 Q20 -21 16 -18 Q2 -19 -8 -14 L51 -14Z'),
    grille: svg('M48 -35 L54 -33 Q55 -22 54 -10 L48 -10Z'),
    grilleBars: svg('M49 -30 L54 -29.5 L54 -28 L49 -28.5Z M49 -25 L54 -24.5 L54 -23 L49 -23.5Z M49 -20 L54 -19.5 L54 -18 L49 -18.5Z'),
    engine: svg('M10 -47 L36 -44 L36 -33 L10 -36Z'),
    engineDark: svg('M10 -41 L36 -38.5 L36 -36.5 L10 -39Z'),
    stacks: svg('M11 -47 L9 -57 L16 -57 L15 -46.5Z M18 -46.5 L17 -56 L24 -55.5 L22 -46Z M25 -45.5 L25 -54.5 L32 -54 L29 -45Z'),
    pipes: svg('M24 -15 L-10 -15 L-19 -11 L-19 -5 L-9 -8 L24 -8Z'),
    pipeLine: svg('M24 -12.2 L-10 -12.2 L-19 -8.2 L-19 -7 L-9.5 -10.6 L24 -10.6Z'),
    lamp: svg('M40 -38 Q48 -40 49 -34 Q48 -30 41 -31Z'),
    tail: svg('M-53 -27 L-48 -27 L-48 -20 L-53 -20Z'),
  };
  const CHOPPER = {
    fork: svg('M31.5 -13 L15 -45 L18.5 -46 L35 -14Z'),
    frame: svg('M-26 -15 L-10 -27 L16 -36 L18 -31 L-2 -13 L-22 -10Z'),
    engine: svg('M-10 -11 L9 -11 L13 -23 L4 -29 L-9 -25Z'),
    fins: svg('M-7 -22 L9 -24 L9 -22.5 L-7 -20.5Z M-7 -18 L10 -20 L10 -18.5 L-7 -16.5Z'),
    fender: svg('M-43 -16 Q-43 -32 -26 -32 Q-14 -31 -11 -23 L-16 -21 Q-20 -28 -27 -28 Q-37 -28 -39 -16Z'),
    sissy: svg('M-24 -32 L-31 -56 L-27.5 -57 L-19 -33Z'),
    tank: svg('M-6 -31 Q0 -42 13 -41 Q21 -39 20 -34 Q12 -29 -4 -28Z'),
    tankFlame: svg('M20 -36 Q10 -41 3 -36 Q9 -36 6 -33 Q0 -34 -4 -29 Q12 -30 20 -34Z'),
    seat: svg('M-24 -33 Q-14 -37 -5 -31 L-6 -28 L-22 -28Z'),
    pipes: svg('M2 -14 L-36 -19 L-43 -16 L-37 -13 L2 -8Z'),
    pipeLine: svg('M0 -11.5 L-36 -16 L-36 -14.8 L0 -9.8Z'),
    bars: svg('M15 -44 L9 -53 L12 -55 L19 -45Z'),
    leg: svg('M-19 -37 L-2 -36 L11 -24 L10 -14 L18 -13 L18 -10 L4 -10 L5 -20 L-5 -28 L-19 -30Z'),
    torso: svg('M-20 -33 L-19 -52 Q-17 -60 -8 -59 L-1 -54 L-6 -33Z'),
    vest: svg('M-20 -33 L-19.5 -44 L-12 -48 L-13 -40 L-6 -44 L-7 -33Z'),
    arm: svg('M-9 -57 L-2 -56 L4 -49 L13 -53 L14 -49 L4 -44 L-8 -50Z'),
    helmet: svg('M-14 -66 A9.5 9.5 0 1 1 4 -63 L2 -58 L-9 -57Z'),
    helmetFlame: svg('M4 -66 Q-4 -71 -12 -69 Q-7 -66 -10 -64 Q-3 -64 -4 -61 L2 -59Z'),
    visor: svg('M-3 -70 L4.5 -67.5 L4.5 -62 L-3 -63.5Z'),
    lamp: svg('M18 -42 L25 -44 L26 -35 L20 -36Z'),
  };
  const TONGUE = svg('M-5 1 Q-9 -7 -2 -16 Q-2 -10 2 -9 Q3 -13 1 -18 Q10 -9 5 1Z');
  const JET = svg('M0 -5 Q-14 -11 -30 -6 Q-24 -4 -26 -2 Q-38 -4 -50 1 Q-34 1 -30 4 Q-16 8 0 5Z');
  const JET_CORE = svg('M0 -3 Q-12 -6 -22 -2 Q-16 0 -30 2 Q-12 4 0 3Z');

  /** Api yang berjalan di sepanjang jejak ban. Muncul saat kendaraan mulai kencang. */
  function burningTrack(ctx, art, trace, pose) {
    const heat = Math.min(1, Math.max(0, (pose.power - 0.45) / 0.35));
    if (!heat) return;
    const rear = art.wheels[0][0];
    ribbon(ctx, trace, rear, 0, 9 * heat, 0.95, 0, FIRE.red);
    ribbon(ctx, trace, rear, 0, 5 * heat, 0.75, 0, FIRE.orange);
    ribbon(ctx, trace, rear, 0, 2.4 * heat, 0.5, 0, FIRE.yellow);
    for (let row = 0; row < 3; row++) {
      for (let i = 2 + row; i < trace.size - 3; i += 3) {
        const fade = 1 - i / trace.size;
        const lick = still ? 1 : 0.75 + 0.35 * Math.sin(pose.time * 23 + i * 1.7 + row);
        const size = heat * fade * (1.25 - row * 0.34);
        ctx.save();
        ctx.translate(rear + trace.x[i], trace.y[i] + 2);
        ctx.scale(i % 2 ? size : -size, size * lick);
        fill(ctx, TONGUE, row === 0 ? FIRE.red : row === 1 ? FIRE.orange : FIRE.pale);
        ctx.restore();
      }
    }
  }

  function fireJet(ctx, x, y, size, pose) {
    const lick = still ? 1 : 0.85 + 0.25 * Math.sin(pose.time * 37 + x);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size * lick, size);
    fill(ctx, JET, FIRE.red);
    ctx.scale(0.8, 0.78);
    fill(ctx, JET, FIRE.orange);
    fill(ctx, JET_CORE, FIRE.pale);
    ctx.restore();
  }

  function fireWheel(ctx, r) {
    circle(ctx, 0, 0, r, '#17110f');
    ctx.strokeStyle = '#fff3dc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.76, 0, TAU);
    ctx.stroke();
    circle(ctx, 0, 0, r * 0.56, FIRE.red);
    spokes(ctx, r * 0.56, 5, 2.4, FIRE.yellow);
    circle(ctx, 0, 0, r * 0.2, FIRE.pale);
  }

  const api = {
    sparks: [FIRE.yellow, FIRE.red],
    boom: 'mini-racing:api',
    trail: burningTrack,
    car: {
      half: 51,
      lamp: 50,
      wheels: [[-32, 14], [34, 10.5]],
      wheel: fireWheel,
      nitro(ctx, trace, pose) {
        fireJet(ctx, -48, -20, 1.35, pose);
      },
      body(ctx, pose) {
        fireJet(ctx, -17, -8, 0.34 + 0.12 * pose.power, pose); // knalpot samping selalu menyembur
        fill(ctx, HOTROD.stacks, FIRE.chrome);
        fill(ctx, HOTROD.engine, FIRE.chrome);
        fill(ctx, HOTROD.engineDark, FIRE.chromeDark);
        fill(ctx, HOTROD.body, FIRE.black);
        fill(ctx, HOTROD.flames, FIRE.orange);
        fill(ctx, HOTROD.flamesCore, FIRE.yellow);
        fill(ctx, HOTROD.low, FIRE.coal);
        fill(ctx, HOTROD.windows, '#86c9d8');
        ctx.save();
        ctx.clip(HOTROD.windows);
        circle(ctx, -9, -41, 6, FIRE.red);
        ctx.restore();
        circle(ctx, -32, -14, 16.5, FIRE.black);
        fill(ctx, HOTROD.pipes, FIRE.chrome);
        fill(ctx, HOTROD.pipeLine, FIRE.chromeDark);
        fill(ctx, HOTROD.grille, FIRE.chrome);
        fill(ctx, HOTROD.grilleBars, FIRE.chromeDark);
        fill(ctx, HOTROD.lamp, FIRE.pale);
        fill(ctx, HOTROD.tail, pose.braking ? '#ff6552' : FIRE.red);
      },
    },
    bike: {
      half: 40,
      lamp: 26,
      wheels: [[-27, 14], [33, 12]],
      wheel: fireWheel,
      nitro(ctx, trace, pose) {
        fireJet(ctx, -38, -17, 1.1, pose);
      },
      body(ctx, pose) {
        fireJet(ctx, -39, -16, 0.3 + 0.1 * pose.power, pose);
        fill(ctx, CHOPPER.sissy, FIRE.chromeDark);
        fill(ctx, CHOPPER.fork, FIRE.chrome);
        fill(ctx, CHOPPER.frame, FIRE.coal);
        fill(ctx, CHOPPER.engine, FIRE.chrome);
        fill(ctx, CHOPPER.fins, FIRE.chromeDark);
        fill(ctx, CHOPPER.fender, pose.braking ? '#ff6552' : FIRE.orange);
        fill(ctx, CHOPPER.seat, FIRE.black);
        fill(ctx, CHOPPER.tank, FIRE.red);
        fill(ctx, CHOPPER.tankFlame, FIRE.yellow);
        fill(ctx, CHOPPER.lamp, FIRE.pale);
        fill(ctx, CHOPPER.bars, FIRE.chrome);
        fill(ctx, CHOPPER.leg, '#33507a');
        fill(ctx, CHOPPER.pipes, FIRE.chrome);
        fill(ctx, CHOPPER.pipeLine, FIRE.chromeDark);
        fill(ctx, CHOPPER.torso, FIRE.black);
        fill(ctx, CHOPPER.vest, FIRE.orange);
        fill(ctx, CHOPPER.arm, FIRE.coal);
        fill(ctx, CHOPPER.helmet, FIRE.black);
        fill(ctx, CHOPPER.helmetFlame, FIRE.orange);
        fill(ctx, CHOPPER.visor, FIRE.pale);
      },
    },
  };

  /* ---------- Ombak: buggy pantai dan skuter dengan papan selancar ---------- */

  const SEA = { navy: '#0e3a63', blue: '#1673b8', aqua: '#29bfd2', light: '#a5eef0', foam: '#ffffff', board: '#ffd04a', stripe: '#ff7a59', skin: '#c98556', hair: '#3a2320', shirt: '#ff7a59' };

  const BUGGY = {
    cage: svg('M-31 -31 L-25 -53 L5 -53 L17 -32 M-9 -53 L-9 -30'),
    tub: svg('M-49 -15 L-52 -29 Q-52 -35 -45 -35 L-31 -34 L-25 -25 L5 -25 L13 -35 L36 -34 Q49 -32 53 -22 L51 -13 Q46 -10 40 -10 L-43 -10 Q-48 -10 -49 -15Z'),
    wave: svg('M-51 -23 Q-45 -30 -38 -25 Q-33 -21 -37 -18 Q-28 -17 -22 -22 Q-15 -27 -8 -22 Q-3 -18 -7 -15 Q2 -15 8 -21 Q15 -27 22 -22 Q27 -18 23 -15 Q32 -15 38 -21 Q45 -26 52 -20 L51 -13 Q46 -10 40 -10 L-43 -10 Q-48 -10 -49 -15Z'),
    sea: svg('M-50 -17 Q-42 -20 -35 -16 Q-26 -12 -17 -17 Q-8 -21 1 -16 Q10 -12 19 -17 Q28 -21 36 -16 Q44 -13 52 -16 L51 -13 Q46 -10 40 -10 L-43 -10 Q-48 -10 -49 -15Z'),
    board: svg('M-50 -58 Q-44 -65 -8 -65 Q30 -65 42 -56 Q24 -54 -8 -54 Q-40 -54 -50 -58Z'),
    boardStripe: svg('M-22 -64.6 L-14 -65 L-14 -54 L-22 -54.2Z M-10 -65 L-7 -65 L-7 -54 L-10 -54Z M-46 -59.8 L38 -58.8 L41 -57 L-46 -58Z'),
    fin: svg('M-40 -55 L-46 -47 L-34 -54.6Z'),
    seat: svg('M-28 -42 L-21 -42 L-16 -25 L-24 -25Z'),
    torso: svg('M-18 -24 L-18 -37 Q-15 -42 -9 -40 L-4 -34 L-6 -24Z'),
    arm: svg('M-12 -37 L-7 -37 L-2 -31 L7 -32 L7 -29 L-4 -28Z'),
    hair: svg('M-19 -46 Q-20 -54 -11 -53 Q-4 -53 -4 -47 L-11 -48 L-14 -42 L-19 -41Z'),
    shades: svg('M-8 -48 L-3 -48 L-3 -45 L-7 -45Z'),
    bumper: svg('M47 -17 L57 -19 L57 -14 L47 -12Z'),
    arch: svg('M-46 -12 A15.5 15.5 0 0 1 -15 -12Z M16 -12 A15.5 15.5 0 0 1 47 -12Z'),
  };
  const SCOOTER = {
    board: svg('M0 -31 Q8 -20 7 2 Q6 22 0 32 Q-6 22 -7 2 Q-8 -20 0 -31Z'),
    boardStripe: svg('M-1.3 -28 L1.3 -28 L1.3 30 L-1.3 30Z M-7 3 L7 1 L7 7 L-7 9Z'),
    body: svg('M-40 -14 Q-46 -31 -31 -37 L-7 -37 Q0 -34 2 -23 Q4 -17 12 -17 L17 -22 L18 -37 Q18 -46 25 -50 L30 -46 L31 -31 Q38 -26 40 -17 Q34 -22 26 -20 Q22 -10 12 -10 L-14 -10 Q-16 -19 -26 -19 Q-34 -19 -38 -12Z'),
    wave: svg('M-41 -20 Q-34 -29 -26 -26 Q-19 -23 -22 -19 Q-12 -19 -8 -25 Q-3 -31 3 -20 Q5 -16 12 -17 L17 -22 L17.5 -29 Q23 -31 27 -27 L31 -31 Q38 -26 40 -17 Q34 -22 26 -20 Q22 -10 12 -10 L-14 -10 Q-16 -19 -26 -19 Q-34 -19 -38 -12Z'),
    curl: svg('M19 -42 Q19 -58 34 -58 Q43 -57 43 -50 Q38 -54 33 -51 Q29 -48 31 -42 Q25 -45 19 -42Z'),
    seat: svg('M-32 -37 Q-20 -42 -6 -37 L-7 -34 L-31 -34Z'),
    leg: svg('M-20 -39 L-4 -39 Q2 -37 3 -31 L6 -15 L13 -15 L13 -12 L1 -12 L-4 -29 L-18 -31Z'),
    torso: svg('M-22 -37 L-20 -54 Q-16 -61 -8 -59 L-3 -54 L-7 -37Z'),
    arm: svg('M-12 -57 L-6 -57 L2 -46 L19 -48 L19 -44.5 L0 -41Z'),
    face: svg('M-9 -67 L1 -67 L1 -60 L-6 -58Z'),
    helmet: svg('M-17 -62 A9.8 9.8 0 0 1 2 -68 L-6 -66 L-9 -58 L-14 -57Z'),
    goggles: svg('M-7 -67.5 L3 -67.5 L3 -63.5 L-6 -63.5Z'),
    lamp: svg('M27 -43 L34 -41 L33 -35 L27 -36Z'),
    tail: svg('M-43 -30 L-38 -33 L-37 -27 L-42.5 -25Z'),
  };
  const SPLASH = svg('M4 0 Q-10 -3 -18 -20 Q-20 -28 -28 -32 Q-26 -24 -31 -23 Q-37 -25 -44 -30 Q-41 -19 -47 -14 Q-52 -14 -58 -17 Q-52 -5 -40 1Z');
  const SPLASH_FOAM = svg('M0 0 Q-12 -3 -20 -14 Q-21 -7 -27 -9 Q-27 -3 -36 -5 Q-32 0 -22 1Z');

  function wetTrack(ctx, art, trace, pose) {
    if (pose.power < 0.12) return;
    const rear = art.wheels[0][0];
    ctx.globalAlpha = 0.55;
    ribbon(ctx, trace, rear, 1, 11, 1, 0, SEA.blue);
    ctx.globalAlpha = 1;
    ribbon(ctx, trace, rear, 1, 5, 0.8, beat(pose, 9), SEA.light);
  }

  /** Kipas air di belakang roda, ditambah tetesan yang melambung lalu jatuh lagi. */
  function splashAt(ctx, x, size, pose, drops, seed) {
    const force = Math.min(1, pose.power * 1.35);
    if (force < 0.12) return;
    const pulse = still ? 1 : 0.9 + 0.12 * Math.sin(pose.time * 26 + seed);
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(size * force, size * force * pulse);
    fill(ctx, SPLASH, SEA.aqua);
    ctx.scale(0.8, 0.72);
    fill(ctx, SPLASH, SEA.light);
    fill(ctx, SPLASH_FOAM, SEA.foam);
    ctx.restore();
    for (let i = 0; i < drops; i++) {
      const life = (hash(seed + i) + (still ? 0 : pose.time * (1.5 + hash(seed + i + 30)))) % 1;
      const far = (22 + 62 * hash(seed + i + 60)) * size * force;
      const high = (18 + 34 * hash(seed + i + 90)) * size * force;
      circle(ctx, x - 4 - far * life, -4 * high * life * (1 - life) - 2, (3.2 - 1.8 * life) * size, i % 3 ? SEA.light : SEA.foam);
    }
  }

  /** Nitro berbusa: gelembung yang mengembang lalu pecah. */
  function foamJet(ctx, x, y, size, trace, pose) {
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < 20; i++) {
        const life = (i / 20 + beat(pose, 2.6)) % 1;
        const at = Math.min(trace.size - 1, Math.floor(life * trace.size * 0.9));
        const px = x - life * 74 * size;
        const py = y + trace.y[at] * 0.7 + (hash(i + 5) - 0.5) * (12 + 26 * life) * size;
        const r = (4 + 5.5 * hash(i + 9)) * size * Math.min(1, 0.4 + life * 3) * (1 - life * life * 0.85);
        if (layer) circle(ctx, px - r * 0.12, py - r * 0.16, r * 0.76, SEA.foam);
        else circle(ctx, px, py, r, i % 2 ? SEA.aqua : SEA.light);
      }
    }
  }

  function seaWheel(ctx, r) {
    circle(ctx, 0, 0, r, '#14242e');
    ctx.strokeStyle = '#2f4857';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.4, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, 0, 0, r * 0.6, SEA.foam);
    spokes(ctx, r * 0.5, 6, 2, SEA.aqua);
    circle(ctx, 0, 0, r * 0.2, SEA.stripe);
  }

  const ombak = {
    sparks: [SEA.foam, SEA.aqua],
    boom: 'mini-racing:ombak',
    trail: wetTrack,
    car: {
      half: 52,
      lamp: 52,
      wheels: [[-31, 13], [32, 13]],
      wheel: seaWheel,
      nitro(ctx, trace, pose) {
        foamJet(ctx, -50, -20, 1.15, trace, pose);
      },
      spray(ctx, trace, pose) {
        splashAt(ctx, -38, 1, pose, 13, 0);
        splashAt(ctx, 26, 0.42, pose, 4, 200);
      },
      body(ctx, pose) {
        fill(ctx, BUGGY.seat, SEA.navy);
        fill(ctx, BUGGY.torso, SEA.shirt);
        circle(ctx, -10, -46, 6, SEA.skin);
        fill(ctx, BUGGY.hair, SEA.hair);
        fill(ctx, BUGGY.shades, SEA.navy);
        fill(ctx, BUGGY.fin, SEA.stripe);
        fill(ctx, BUGGY.board, SEA.board);
        fill(ctx, BUGGY.boardStripe, SEA.stripe);
        ctx.strokeStyle = SEA.navy;
        ctx.lineWidth = 3.4;
        ctx.lineJoin = 'round';
        ctx.stroke(BUGGY.cage);
        fill(ctx, BUGGY.arm, SEA.skin);
        fill(ctx, BUGGY.bumper, RIM);
        fill(ctx, BUGGY.tub, SEA.aqua);
        fill(ctx, BUGGY.wave, SEA.foam);
        fill(ctx, BUGGY.sea, SEA.blue);
        fill(ctx, BUGGY.arch, SEA.navy);
        circle(ctx, 45, -27, 4.6, RIM);
        circle(ctx, 46, -27, 3.4, COIN);
        ctx.fillStyle = pose.braking ? CORAL : CORAL_DEEP;
        ctx.fillRect(-52, -31, 5, 6);
      },
    },
    bike: {
      half: 40,
      lamp: 32,
      wheels: [[-27, 11.5], [32, 11.5]],
      wheel: seaWheel,
      nitro(ctx, trace, pose) {
        foamJet(ctx, -40, -18, 0.95, trace, pose);
      },
      spray(ctx, trace, pose) {
        splashAt(ctx, -33, 0.86, pose, 11, 0);
        splashAt(ctx, 27, 0.38, pose, 3, 200);
      },
      body(ctx, pose) {
        ctx.save();
        ctx.translate(-32, -46);
        ctx.rotate(-0.24);
        fill(ctx, SCOOTER.board, SEA.board);
        fill(ctx, SCOOTER.boardStripe, SEA.stripe);
        ctx.restore();
        fill(ctx, SCOOTER.lamp, COIN);
        fill(ctx, SCOOTER.body, SEA.aqua);
        fill(ctx, SCOOTER.wave, SEA.foam);
        fill(ctx, SCOOTER.curl, SEA.foam);
        fill(ctx, SCOOTER.tail, pose.braking ? CORAL : CORAL_DEEP);
        fill(ctx, SCOOTER.seat, SEA.navy);
        fill(ctx, SCOOTER.leg, SEA.navy);
        fill(ctx, SCOOTER.torso, SEA.stripe);
        fill(ctx, SCOOTER.face, SEA.skin);
        fill(ctx, SCOOTER.helmet, SEA.blue);
        fill(ctx, SCOOTER.goggles, SEA.board);
        fill(ctx, SCOOTER.arm, SEA.skin);
      },
    },
  };

  /* ---------- Juara Malam: mobil baji dan motor kapsul dengan lampu berjalan ---------- */

  const NEON = { night: '#1b1036', panel: '#3a2374', violet: '#7a4bf0', lilac: '#c7b0ff', gold: '#ffcf3f', goldDeep: '#c98a12', glass: '#0b0820', white: '#ffffff' };
  const LIGHTS = ['#ff4fa3', '#ffd43b', '#4df0a8', '#46c8ff'];
  const RAINBOW = ['#ff4b5f', '#ff9a3c', '#ffe14d', '#58e07f', '#45c1ff', '#a274ff'];

  const WEDGE = {
    body: svg('M-54 -12 L-56 -27 Q-54 -33 -44 -33 L-26 -37 Q-12 -47 2 -47 Q13 -47 23 -37 L45 -26 Q55 -21 57 -13 L55 -8 L-50 -8 Q-54 -8 -54 -12Z'),
    panel: svg('M-55 -22 L-20 -27 L-10 -18 L42 -20 Q52 -18 56 -11 L55 -8 L-50 -8 Q-54 -8 -54 -12Z'),
    blade: svg('M-55.5 -26 L-22 -30 L-8 -21 L48 -24 L54 -17 L-9 -17 L-21 -26 L-55 -21Z'),
    canopy: svg('M-21 -37 Q-10 -44 2 -44 Q11 -44 19 -36 L6 -32 L-15 -33Z'),
    canopyShine: svg('M-14 -36 Q-7 -42 0 -42.5 L5 -42 Q-2 -40 -7 -34Z'),
    wing: svg('M-66 -54 L-34 -51 L-36 -46 L-65 -48Z'),
    wingEdge: svg('M-68 -57 L-61 -56.5 L-57 -41 L-64 -42Z'),
    strut: svg('M-50 -47 L-45 -47 L-38 -34 L-46 -33Z'),
    lamp: svg('M40 -27.5 L53 -20.5 L44 -21Z'),
    splitter: svg('M46 -10 L61 -8 L61 -5 L40 -6Z'),
    crown: svg('M-6 -9 L-7 -16 L-3 -13 L0 -17.5 L3 -13 L7 -16 L6 -9Z'),
  };
  const CAPSULE = {
    swing: svg('M-29 -17 L-6 -24 L-4 -16 L-27 -12Z M31 -17 L16 -28 L12 -22 L28 -12Z'),
    body: svg('M-47 -39 Q-34 -37 -24 -31 L-12 -13 Q-8 -9 0 -9 L8 -9 Q14 -10 17 -17 Q24 -30 41 -27 Q42 -40 27 -48 Q14 -55 0 -50 L-22 -40Z'),
    panel: svg('M-24 -31 L-12 -13 Q-8 -9 0 -9 L8 -9 Q14 -10 17 -17 Q21 -25 29 -27.5 L10 -30 L0 -22 L-12 -30Z'),
    blade: svg('M-47 -39 Q-28 -38 -18 -32 L-2 -25 L12 -34 L41 -31 L41 -27 Q30 -29 23 -24.5 L12 -30 L-1 -20.5 L-20 -28 Q-32 -36 -47 -39Z'),
    rider: svg('M-30 -42 L-14 -55 Q-6 -61 4 -58 L10 -52 L-4 -46 L-16 -36Z'),
    riderLine: svg('M-26 -43 L-12 -54 L-9 -52 L-22 -41Z'),
    helmet: svg('M0 -60 Q4 -70 15 -67 Q24 -63 22 -53 L8 -51 Q0 -53 0 -60Z'),
    visor: svg('M11 -64 Q20 -62 20.5 -54.5 L10 -56Z'),
    screen: svg('M20 -52 Q30 -47 36 -39 L26 -44Z'),
    lamp: svg('M33 -40 L41 -33 L35 -33Z'),
  };
  // Titik lampu berjalan, dari depan ke belakang.
  const WEDGE_LIGHTS = [50, -15.5, 42, -11, 33, -26, 24, -10.5, 14, -10.5, 4, -10.5, -6, -10.5, -14, -13, -46, -13, -51, -18, -53, -24, -46, -29, -38, -31, -30, -33];
  const CAPSULE_LIGHTS = [38, -29.5, 30, -30.5, 21, -32, 12, -32, 5, -27.5, -2, -23, -9, -26, -17, -29.5, -25, -34, -33, -37, -41, -38.5];

  function runningLights(ctx, points, pose) {
    const step = Math.floor(beat(pose, 13));
    for (let i = 0; i < points.length / 2; i++) {
      const phase = (((i - step) % 4) + 4) % 4; // cahaya mengalir dari depan ke belakang
      const color = LIGHTS[Math.floor((i + 400 - step) / 4) % LIGHTS.length];
      circle(ctx, points[i * 2], points[i * 2 + 1], phase === 0 ? 3 : 2, phase === 0 ? NEON.white : color);
    }
  }

  function lightLines(ctx, art, trace, pose) {
    if (pose.power < 0.2) return;
    ribbon(ctx, trace, -art.half + 6, -art.streak, 3.4, 0.95, 0, LIGHTS[0]);
    ribbon(ctx, trace, -art.half + 6, -6, 3, 0.85, 0, LIGHTS[3]);
  }

  function underLight(ctx, art, pose) {
    const color = LIGHTS[Math.floor(beat(pose, 2.5)) % LIGHTS.length];
    ctx.globalAlpha *= 0.55;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 2, art.half + 8, 8, 0, 0, TAU);
    ctx.fill();
  }

  /** Pita pelangi yang melambai di belakang, ditutup bintang kecil. */
  function rainbow(ctx, x, y, height, trace, pose) {
    const band = height / RAINBOW.length;
    const last = trace.size - 1;
    for (let c = 0; c < RAINBOW.length; c++) {
      ctx.fillStyle = RAINBOW[c];
      ctx.beginPath();
      for (let side = 0; side < 2; side++) {
        for (let k = 0; k <= last; k++) {
          const i = side ? last - k : k;
          const spread = 1 + (i / last) * 0.55;
          const wave = Math.sin(i * 0.55 - beat(pose, 16)) * Math.min(5, i * 0.6);
          ctx.lineTo(x + trace.x[i] * 0.95, y + trace.y[i] * 0.85 + wave + (band * (c + side * 1.08) - height / 2) * spread);
        }
      }
      ctx.fill();
    }
    ctx.fillStyle = NEON.white;
    for (let i = 0; i < 7; i++) {
      const life = (hash(i + 3) + beat(pose, 1.8)) % 1;
      const at = Math.floor(life * last);
      const size = 4.6 * (1 - life * 0.6);
      const px = x + trace.x[at];
      const py = y + trace.y[at] * 0.85 + (hash(i + 13) - 0.5) * height * 1.7;
      ctx.beginPath();
      ctx.moveTo(px, py - size);
      ctx.lineTo(px + size * 0.28, py - size * 0.28);
      ctx.lineTo(px + size, py);
      ctx.lineTo(px + size * 0.28, py + size * 0.28);
      ctx.lineTo(px, py + size);
      ctx.lineTo(px - size * 0.28, py + size * 0.28);
      ctx.lineTo(px - size, py);
      ctx.lineTo(px - size * 0.28, py - size * 0.28);
      ctx.fill();
    }
  }

  function neonWheel(ctx, r, turn, pose, index) {
    circle(ctx, 0, 0, r, '#0d0a18');
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = LIGHTS[(i + index) % LIGHTS.length];
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, (i / 3) * TAU, (i / 3) * TAU + 1.5);
      ctx.stroke();
    }
    spokes(ctx, r * 0.54, 5, 2.6, NEON.gold);
    circle(ctx, 0, 0, r * 0.2, NEON.white);
  }

  const juara = {
    sparks: [NEON.gold, LIGHTS[0]],
    boom: 'mini-racing:juara',
    trail: lightLines,
    car: {
      half: 54,
      lamp: 54,
      streak: 24,
      wheels: [[-33, 12.5], [32, 12.5]],
      wheel: neonWheel,
      under: underLight,
      nitro(ctx, trace, pose) {
        rainbow(ctx, -50, -20, 26, trace, pose);
      },
      body(ctx, pose) {
        fill(ctx, WEDGE.strut, NEON.panel);
        fill(ctx, WEDGE.wing, NEON.gold);
        fill(ctx, WEDGE.wingEdge, NEON.violet);
        fill(ctx, WEDGE.splitter, NEON.gold);
        fill(ctx, WEDGE.body, NEON.night);
        fill(ctx, WEDGE.panel, NEON.panel);
        fill(ctx, WEDGE.blade, NEON.violet);
        fill(ctx, WEDGE.canopy, NEON.glass);
        ctx.save();
        ctx.clip(WEDGE.canopy);
        circle(ctx, 4, -35, 6, NEON.gold);
        ctx.restore();
        fill(ctx, WEDGE.canopyShine, NEON.lilac);
        fill(ctx, WEDGE.lamp, NEON.white);
        circle(ctx, -33, -12, 15, NEON.night);
        circle(ctx, 32, -12, 15, NEON.night);
        ctx.save();
        ctx.translate(0, -5);
        fill(ctx, WEDGE.crown, NEON.gold);
        ctx.restore();
        ctx.fillStyle = pose.braking ? '#ff6552' : LIGHTS[0];
        ctx.fillRect(-57, -27, 4, 8);
        runningLights(ctx, WEDGE_LIGHTS, pose);
      },
    },
    bike: {
      half: 44,
      lamp: 39,
      streak: 36,
      wheels: [[-29, 15], [31, 15]],
      wheel: neonWheel,
      under: underLight,
      nitro(ctx, trace, pose) {
        rainbow(ctx, -40, -24, 22, trace, pose);
      },
      body(ctx, pose) {
        fill(ctx, CAPSULE.swing, NEON.goldDeep);
        fill(ctx, CAPSULE.rider, NEON.violet);
        fill(ctx, CAPSULE.riderLine, NEON.gold);
        fill(ctx, CAPSULE.body, NEON.night);
        fill(ctx, CAPSULE.panel, NEON.panel);
        fill(ctx, CAPSULE.blade, NEON.violet);
        fill(ctx, CAPSULE.screen, NEON.lilac);
        fill(ctx, CAPSULE.lamp, NEON.white);
        fill(ctx, CAPSULE.helmet, NEON.gold);
        fill(ctx, CAPSULE.visor, NEON.glass);
        ctx.fillStyle = pose.braking ? '#ff6552' : LIGHTS[0];
        ctx.fillRect(-48, -41, 6, 4);
        runningLights(ctx, CAPSULE_LIGHTS, pose);
      },
    },
  };

  const DATA = { harian, api, ombak, juara };

  /** Gambar satu kendaraan utuh. Dipakai game dan toko supaya urutan lapisannya sama.
      tilt(ctx): miring atau pantulan badan. Roda mobil tidak ikut, roda motor ikut. */
  function drawVehicle(ctx, art, kind, turn, trace, pose, tilt) {
    ctx.save();
    tilt(ctx);
    if (pose.boosting) art.nitro(ctx, trace, pose);
    if (kind === 'bike') drawWheels(ctx, art, turn, pose);
    art.body(ctx, pose);
    ctx.restore();
    if (kind !== 'bike') drawWheels(ctx, art, turn, pose);
    if (art.spray) art.spray(ctx, trace, pose);
  }

  function drawWheels(ctx, art, turn, pose) {
    for (let i = 0; i < art.wheels.length; i++) {
      const [x, r] = art.wheels[i];
      ctx.save();
      ctx.translate(x, -r);
      ctx.rotate(turn);
      art.wheel(ctx, r, turn, pose, i);
      ctx.restore();
    }
  }

  for (const id in DATA) {
    const skin = DATA[id];
    skin.traceSize = TRACE_SIZE;
    skin.draw = drawVehicle;
    skin.ground = (ctx, art, trace, pose) => {
      if (skin.trail) skin.trail(ctx, art, trace, pose);
      if (art.under) art.under(ctx, art, pose);
      ctx.globalAlpha = 1;
    };
  }

  /* ---------- Contoh di toko: bidang 240 x 180 yang dibesarkan ---------- */

  const HILL = svg('M0 0 Q30 -26 64 -10 Q92 -34 132 -14 Q170 -30 204 -8 Q224 -18 240 0Z');
  const PALM_TRUNK = svg('M-3 0 Q0 -28 6 -52 L10 -51 Q5 -26 4 0Z');
  const PALM_LEAF = svg('M8 -52 Q-10 -64 -20 -52 Q-6 -56 8 -52Z M8 -52 Q24 -66 34 -52 Q20 -56 8 -52Z M8 -52 Q-6 -50 -12 -36 Q-2 -46 8 -52Z M8 -52 Q24 -50 28 -36 Q18 -46 8 -52Z');
  const DAY = { sky: '#a3dcea', sun: '#fff3c2', sea: '#2b9fb0', hill: '#86a83a', verge: '#9dbf45', trunk: '#8a6a45', leaf: '#3f7d35', road: '#59666c', kerb: '#f7f7ee', kerbDark: '#2b3539', line: '#f4f6ea' };
  const NIGHT = { sky: '#18285a', sun: '#f3f0d8', sea: '#142a52', hill: '#1b3a3c', verge: '#2c5140', trunk: '#332c33', leaf: '#1f4238', road: '#2d3449', kerb: '#c5cde0', kerbDark: '#1a2032', line: '#cfd6e6' };
  const SPEED = 330; // piksel per detik
  const pose = { time: 0, power: 1, boosting: false, braking: false };
  const trace = { size: TRACE_SIZE, x: new Float32Array(TRACE_SIZE), y: new Float32Array(TRACE_SIZE) };

  /** Benda berulang yang bergeser ke kiri. Mengembalikan posisi benda ke-i. */
  const slide = (i, gap, span, moved) => ((((i * gap - moved) % span) + span) % span) - gap;

  function previewRoad(ctx, time, color) {
    const moved = time * SPEED;
    ctx.fillStyle = color.sky;
    ctx.fillRect(-60, -60, 360, 130);
    if (color === NIGHT) for (let i = 0; i < 22; i++) circle(ctx, hash(i) * 260 - 10, hash(i + 30) * 40 - 14, 0.9, '#ffffff');
    circle(ctx, 190, 16, 12, color.sun);
    ctx.fillStyle = color.sea;
    ctx.fillRect(-60, 38, 360, 20);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(slide(i, 240, 720, moved * 0.12) - 60, 56);
      fill(ctx, HILL, color.hill);
      ctx.restore();
    }
    ctx.fillStyle = color.verge;
    ctx.fillRect(-60, 54, 360, 12);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(slide(i, 130, 520, moved * 0.5) - 20, 62);
      ctx.scale(0.8, 0.8);
      fill(ctx, PALM_TRUNK, color.trunk);
      fill(ctx, PALM_LEAF, color.leaf);
      ctx.restore();
    }
    ctx.fillStyle = color.road;
    ctx.fillRect(-60, 66, 360, 180);
    ctx.fillStyle = color.kerb;
    ctx.fillRect(-60, 64, 360, 5);
    ctx.fillStyle = color.kerbDark;
    for (let i = 0; i < 12; i++) ctx.fillRect(slide(i, 40, 480, moved * 0.82) - 60, 64, 20, 5);
    ctx.fillStyle = color.line;
    for (let i = 0; i < 8; i++) ctx.fillRect(slide(i, 70, 560, moved * 0.92) - 60, 116, 32, 3);
  }

  function previewVehicle(ctx, skin, kind, x, y, scale, time) {
    const art = skin[kind];
    const drift = (t) => Math.sin(t * 1.4 + (kind === 'car' ? 0 : 2)) * 3;
    ctx.save();
    ctx.translate(x, y + drift(time));
    ctx.scale(scale, scale);
    for (let i = 0; i < TRACE_SIZE; i++) {
      trace.x[i] = (-i * SPEED) / 60;
      trace.y[i] = drift(time - i / 60) - drift(time);
    }
    skin.ground(ctx, art, trace, pose);
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = DARK;
    ctx.beginPath();
    ctx.ellipse(0, 1, art.half, 6, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    drawVehicle(ctx, art, kind, still ? 0 : time * 24, trace, pose, () => ctx.translate(0, still ? 0 : -Math.abs(Math.sin(time * 9)) * 1.2));
    ctx.restore();
  }

  /** Mobil di depan, motor di jalur belakang. Keduanya bergantian menyalakan nitro. */
  function preview(ctx, w, h, id, time) {
    const skin = DATA[id];
    const t = still ? 1 : time + 10;
    const zoom = Math.max(w / 240, h / 180);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-120, -90);
    previewRoad(ctx, t, id === 'juara' ? NIGHT : DAY);
    pose.time = t;
    const turn = still ? 0 : Math.floor(t / 1.6) % 2;
    pose.boosting = turn === 1;
    previewVehicle(ctx, skin, 'bike', 172, 103, 0.8, t);
    pose.boosting = turn === 0;
    previewVehicle(ctx, skin, 'car', 134, 164, 1.08, t);
    ctx.restore();
  }

  Supis.skins.define(ID, DATA, preview);
})();
