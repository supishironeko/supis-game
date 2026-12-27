/* Aula 3D: deretan kabinet di atas karpet arcade, dipakai beranda (js/main.js) dan halaman masuk.
   WebGL murni tanpa pustaka. Layar dan papan namanya digambar dari js/scenes.js dan warna di css/tokens.css,
   jadi game baru ikut tampil tanpa berkas tambahan.

   const hall = Supis.hall.open(canvas, { frame, list })   null bila WebGL tidak ada atau hanya jalan lewat CPU
     frame : elemen kosong yang menentukan letak dan tinggi kabinet depan
     list  : id game yang berderet, berulang tanpa akhir
     hall.show(id)          geser sampai game itu di depan
     hall.spin(id, tick)    putaran kejutan, Promise selesai saat kabinetnya berhenti
     hall.dive()            kamera masuk ke layar kabinet depan, dipakai tepat sebelum pindah halaman
   Berhenti saat tidak terlihat atau tabnya tersembunyi. Saat Supis.reducedMotion hanya digambar bila isinya berubah. */
(function () {
  'use strict';

  const Supis = window.Supis;
  const still = Supis.reducedMotion;
  const SIDE = 4; // kabinet yang digambar di kiri dan kanan yang depan
  const TAU = Math.PI * 2;
  const DECK = 0.12; // tinggi panggung

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
  const mod = (a, n) => ((a % n) + n) % n;

  /* ---------- Vektor dan matriks (urutan kolom) ---------- */

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a) => { const size = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / size, a[1] / size, a[2] / size]; };

  function times(a, b) {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col++) {
      for (let row = 0; row < 4; row++) {
        out[col * 4 + row] = a[row] * b[col * 4] + a[4 + row] * b[col * 4 + 1] + a[8 + row] * b[col * 4 + 2] + a[12 + row] * b[col * 4 + 3];
      }
    }
    return out;
  }

  /** Geser, putar (x lalu y lalu z), dan skala. */
  function place(x, y, z, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), dx = Math.sin(rx), cy = Math.cos(ry), dy = Math.sin(ry), cz = Math.cos(rz), dz = Math.sin(rz);
    return new Float32Array([
      cy * cz * sx, cy * dz * sx, -dy * sx, 0,
      (dx * dy * cz - cx * dz) * sy, (dx * dy * dz + cx * cz) * sy, dx * cy * sy, 0,
      (cx * dy * cz + dx * dz) * sz, (cx * dy * dz - dx * cz) * sz, cx * cy * sz, 0,
      x, y, z, 1,
    ]);
  }

  function lookAt(eye, target) {
    const z = unit(sub(eye, target)), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  }

  /* ---------- Bentuk ----------
     Satu titik: posisi, arah muka, arah garis tepi, warna, dan jenis warna:
     0 warna sendiri, 1 warna game, 2 warna game tua, 3 menyala, 4 lampu berjalan (nomor lampunya di merah). */

  const FLOATS = 13;
  const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const C = { ink: '#0b2a33', deep: '#062c35', carpet: '#0a3f4a', coin: '#ffc531', gold: '#d99a00', coral: '#ff6552', aqua: '#7fdcd2', white: '#ffffff' };
  for (const name of Object.keys(C)) C[name] = rgb(C[name]);

  function solid() {
    const spots = [], norms = [], colors = [], tones = [];
    const shape = {
      tri(a, b, c, na, nb, nc, color, tone) {
        const face = cross(sub(b, a), sub(c, a));
        const flip = dot(face, [na[0] + nb[0] + nc[0], na[1] + nb[1] + nc[1], na[2] + nb[2] + nc[2]]) < 0;
        spots.push(a, flip ? c : b, flip ? b : c);
        norms.push(na, flip ? nc : nb, flip ? nb : nc);
        for (let i = 0; i < 3; i++) { colors.push(color); tones.push(tone || 0); }
      },
      quad(a, b, c, d, n, color, tone) {
        shape.tri(a, b, c, n, n, n, color, tone);
        shape.tri(a, c, d, n, n, n, color, tone);
      },
      /** Bidang datar bertepi `poly` yang ditebalkan. map mengubah [u, v, tebal] menjadi posisi. */
      slab(poly, from, to, map, color, tone, rim, rimTone) {
        const origin = map([0, 0, 0]);
        const turn = (n) => unit(sub(map(n), origin));
        for (const [a, b, c] of ears(poly)) {
          for (const [depth, side] of [[from, Math.sign(from - to)], [to, Math.sign(to - from)]]) {
            const n = turn([0, 0, side]);
            shape.tri(map([a[0], a[1], depth]), map([b[0], b[1], depth]), map([c[0], c[1], depth]), n, n, n, color, tone);
          }
        }
        poly.forEach((a, i) => {
          const b = poly[(i + 1) % poly.length];
          shape.quad(map([a[0], a[1], from]), map([b[0], b[1], from]), map([b[0], b[1], to]), map([a[0], a[1], to]), turn(unit([b[1] - a[1], a[0] - b[0], 0])), rim || color, rimTone === undefined ? tone : rimTone);
        });
        return shape;
      },
      /** Benda putar: profil [jari-jari, tinggi] dari bawah ke atas. round menghaluskan arah mukanya. */
      lathe(profile, steps, map, color, tone, round) {
        const origin = map([0, 0, 0]);
        const turn = (n) => unit(sub(map(n), origin));
        const slope = profile.slice(1).map((p, i) => unit([p[1] - profile[i][1], profile[i][0] - p[0], 0]));
        const lean = (i, part) => {
          if (!round) return slope[part];
          const a = slope[Math.max(0, i - 1)], b = slope[Math.min(slope.length - 1, i)];
          return unit([a[0] + b[0], a[1] + b[1], 0]);
        };
        for (let s = 0; s < steps; s++) {
          const angles = [(s / steps) * TAU, ((s + 1) / steps) * TAU];
          for (let i = 0; i + 1 < profile.length; i++) {
            const at = (k, angle) => map([profile[k][0] * Math.cos(angle), profile[k][1], profile[k][0] * Math.sin(angle)]);
            const nn = (k, angle) => { const l = lean(k, i); return turn([l[0] * Math.cos(angle), l[1], l[0] * Math.sin(angle)]); };
            const [p, q] = angles;
            if (profile[i][0]) shape.tri(at(i, p), at(i, q), at(i + 1, q), nn(i, p), nn(i, q), nn(i + 1, q), color, tone);
            if (profile[i + 1][0]) shape.tri(at(i, p), at(i + 1, q), at(i + 1, p), nn(i, p), nn(i + 1, q), nn(i + 1, p), color, tone);
          }
        }
        return shape;
      },
      /** Pipa mengikuti garis [x, y]. Ujungnya bulat, kecuali garisnya melingkar. */
      tube(line, radius, map, color, tone, loop, flat) {
        const sides = 8;
        const origin = map([0, 0, 0]);
        const rings = [];
        const ring = (p, dir, size, push) => {
          const cap = [];
          for (let s = 0; s < sides; s++) {
            const a = (s / sides) * TAU, cos = Math.cos(a), sin = Math.sin(a);
            const n = unit([-dir[1] * cos * size + dir[0] * push, dir[0] * cos * size + dir[1] * push, sin * size]);
            cap.push([map([p[0] + (-dir[1] * cos * size + dir[0] * push) * radius, p[1] + (dir[0] * cos * size + dir[1] * push) * radius, sin * size * radius * (flat || 1)]), unit(sub(map(n), origin))]);
          }
          rings.push(cap);
        };
        line.forEach((p, i) => {
          const before = loop ? line[mod(i - 1, line.length)] : line[Math.max(0, i - 1)];
          const after = loop ? line[(i + 1) % line.length] : line[Math.min(line.length - 1, i + 1)];
          const dir = unit([after[0] - before[0], after[1] - before[1], 0]);
          if (!loop && !i) for (const push of [-1, -0.7]) ring(p, dir, Math.sqrt(1 - push * push), push);
          ring(p, dir, 1, 0);
          if (!loop && i === line.length - 1) for (const push of [0.7, 1]) ring(p, dir, Math.sqrt(1 - push * push), push);
        });
        if (loop) rings.push(rings[0]);
        for (let r = 0; r + 1 < rings.length; r++) {
          for (let s = 0; s < sides; s++) {
            const [a, b, c, d] = [rings[r][s], rings[r][(s + 1) % sides], rings[r + 1][(s + 1) % sides], rings[r + 1][s]];
            shape.tri(a[0], b[0], c[0], a[1], b[1], c[1], color, tone);
            shape.tri(a[0], c[0], d[0], a[1], c[1], d[1], color, tone);
          }
        }
        return shape;
      },
      data() {
        // Arah garis tepi: rata-rata muka di titik yang sama, supaya garisnya tidak sobek di sudut.
        const step = (v) => Math.round(v * 2000) + 8192;
        const keys = spots.map((p) => (step(p[0]) * 16384 + step(p[1])) * 16384 + step(p[2]));
        const sums = new Map();
        for (let i = 0; i < spots.length; i++) {
          const n = norms[i], sum = sums.get(keys[i]);
          if (sum) { sum[0] += n[0]; sum[1] += n[1]; sum[2] += n[2]; } else sums.set(keys[i], [n[0], n[1], n[2]]);
        }
        for (const [key, sum] of sums) sums.set(key, unit(sum));
        const out = new Float32Array(spots.length * FLOATS);
        for (let i = 0; i < spots.length; i++) {
          [spots[i], norms[i], sums.get(keys[i]), colors[i]].forEach((part, k) => { for (let j = 0; j < 3; j++) out[i * FLOATS + k * 3 + j] = part[j]; });
          out[i * FLOATS + 12] = tones[i];
        }
        return out;
      },
    };
    return shape;
  }

  /** Bagi bidang (urutan berlawanan jarum jam) menjadi segitiga. */
  function ears(poly) {
    const left = poly.slice(), out = [];
    const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (let guard = 0; left.length > 3 && guard < 500; guard++) {
      const i = left.findIndex((b, at) => {
        const a = left[mod(at - 1, left.length)], c = left[(at + 1) % left.length];
        if (area(a, b, c) <= 1e-9) return false;
        return !left.some((p) => p !== a && p !== b && p !== c && area(a, b, p) >= 0 && area(b, c, p) >= 0 && area(c, a, p) >= 0);
      });
      if (i < 0) break;
      out.push([left[mod(i - 1, left.length)], left[i], left[(i + 1) % left.length]]);
      left.splice(i, 1);
    }
    out.push(left);
    return out;
  }

  /** Tumpulkan sudut garis. Titik: [x, y, jari-jari]. */
  function soften(points, open, steps) {
    const out = [];
    points.forEach((p, i) => {
      if (!p[2] || (open && (!i || i === points.length - 1))) { out.push([p[0], p[1]]); return; }
      const ends = [points[mod(i - 1, points.length)], points[(i + 1) % points.length]].map((q) => {
        const size = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const cut = Math.min(p[2], size * 0.49) / size;
        return [mix(p[0], q[0], cut), mix(p[1], q[1], cut)];
      });
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
        out.push([a * ends[0][0] + b * p[0] + c * ends[1][0], a * ends[0][1] + b * p[1] + c * ends[1][1]]);
      }
    });
    return out;
  }

  const same = (v) => v;
  const move = (x, y, z, size) => (v) => [v[0] * (size || 1) + x, v[1] * (size || 1) + y, v[2] * (size || 1) + z];
  const ball = (r, steps) => Array.from({ length: steps + 1 }, (_, i) => { const a = (i / steps) * Math.PI; return [i % steps ? Math.sin(a) * r : 0, -Math.cos(a) * r]; });

  /* Kabinet dilihat dari samping, [depan, tinggi]. Layar bersandar di antara meja tombol dan papan nama. */
  const FRONT = { kick: [0.34, 0.8], lip: [0.55, 0.93], edge: [0.55, 1.0], desk: [0.27, 1.13], glass: [0.12, 1.72], brow: [0.35, 1.84], crown: [0.35, 2.15] };
  const span = (a, b, t, lift) => { // titik di antara dua sudut, diangkat sedikit dari permukaannya
    const n = unit([b[1] - a[1], a[0] - b[0], 0]);
    return [mix(a[0], b[0], t) + n[0] * lift, mix(a[1], b[1], t) + n[1] * lift];
  };
  const board = (a, b, low, high, half, lift) => { // empat sudut papan yang menempel di muka miring
    const p = span(a, b, low, lift), q = span(a, b, high, lift);
    return [[-half, p[1], p[0]], [half, p[1], p[0]], [half, q[1], q[0]], [-half, q[1], q[0]]];
  };
  const DESK_TILT = Math.atan2(FRONT.desk[1] - FRONT.edge[1], FRONT.edge[0] - FRONT.desk[0]);
  /** Dari [x, tinggi, ke depan] di atas meja tombol ke posisi kabinet. */
  const onDesk = (x, along) => (v) => {
    const [z, y] = span(FRONT.edge, FRONT.desk, along, 0);
    const cos = Math.cos(DESK_TILT), sin = Math.sin(DESK_TILT);
    return [v[0] + x, y + v[1] * cos - v[2] * sin, z + v[1] * sin + v[2] * cos];
  };

  function cabinetShape() {
    const shape = solid();
    const profile = soften([
      [-0.46, 0, 0.03], [0.41, 0, 0.03], [0.41, 0.78, 0.1], [0.62, 0.92, 0.05], [0.62, 1.04, 0.05], [0.35, 1.17, 0.08],
      [0.2, 1.72, 0.1], [0.42, 1.82, 0.05], [0.42, 2.2, 0.1], [-0.38, 2.26, 0.12], [-0.46, 2.0, 0.1],
    ], false, 4);
    const side = (v) => [v[2], v[1], v[0]];
    // Dua papan samping dengan tepi emas.
    shape.slab(profile, 0.455, 0.525, side, C.white, 1, C.coin, 0);
    shape.slab(profile, -0.525, -0.455, side, C.white, 1, C.coin, 0);
    // Badan di antaranya.
    const { kick, lip, edge, desk, glass, brow, crown } = FRONT;
    const skin = [
      [[0.34, 0.02], kick, C.white, 2], [kick, lip, C.ink, 0], [lip, edge, C.coin, 0], [edge, desk, C.carpet, 0], [desk, glass, C.deep, 0],
      [glass, brow, C.ink, 0], [brow, crown, C.ink, 0], [crown, [0.28, 2.2], C.coin, 0], [[0.28, 2.2], [-0.4, 2.2], C.white, 2], [[-0.4, 2.2], [-0.4, 0.02], C.ink, 0],
    ];
    for (const [a, b, color, tone] of skin) {
      const [p, q, r, s] = board(a, b, 0, 1, 0.46, 0);
      const n = unit([b[1] - a[1], a[0] - b[0], 0]);
      shape.quad(p, q, r, s, [0, n[1], n[0]], color, tone);
    }
    // Pintu koin.
    const door = (w, h, y, color, tone, front) => shape.slab(soften([[-w, y - h, 0.03], [w, y - h, 0.03], [w, y + h, 0.03], [-w, y + h, 0.03]], false, 2), 0.33, front, same, color, tone);
    door(0.2, 0.23, 0.38, C.coin, 0, 0.352);
    door(0.18, 0.21, 0.38, C.ink, 0, 0.362);
    for (const x of [-0.085, 0.085]) {
      shape.slab([[x - 0.055, 0.42], [x + 0.055, 0.42], [x + 0.055, 0.54], [x - 0.055, 0.54]], 0.35, 0.37, same, C.coral, 3);
      shape.slab([[x - 0.008, 0.445], [x + 0.008, 0.445], [x + 0.008, 0.515], [x - 0.008, 0.515]], 0.36, 0.376, same, C.ink, 0);
    }
    door(0.09, 0.045, 0.26, C.deep, 0, 0.37);
    // Bingkai emas papan nama dan layar.
    const strip = (low, high, half, wide, a, b, color, tone) => {
      const thin = wide / Math.hypot(a[0] - b[0], a[1] - b[1]);
      const n = unit([b[1] - a[1], a[0] - b[0], 0]);
      const bar = (l, h, x0, x1) => {
        const p = span(a, b, l, 0.012), q = span(a, b, h, 0.012);
        shape.quad([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], [0, n[1], n[0]], color, tone);
      };
      bar(low, low + thin, -half, half); bar(high - thin, high, -half, half); bar(low, high, -half, -half + wide); bar(low, high, half - wide, half);
    };
    strip(0.02, 0.98, 0.455, 0.022, brow, crown, C.coin, 3);
    strip(0.03, 0.97, 0.425, 0.02, desk, glass, C.white, 1);
    // Kisi pengeras suara.
    for (let i = -3; i <= 3; i++) {
      const [p, q] = [span(glass, brow, 0.3, 0.004), span(glass, brow, 0.72, 0.004)];
      const n = unit([brow[1] - glass[1], glass[0] - brow[0], 0]);
      shape.quad([i * 0.045 - 0.012, p[1], p[0]], [i * 0.045 + 0.012, p[1], p[0]], [i * 0.045 + 0.012, q[1], q[0]], [i * 0.045 - 0.012, q[1], q[0]], [0, n[1], n[0]], C.aqua, 0);
    }
    // Tombol di meja.
    [[0.06, 0.4, C.coral], [0.18, 0.55, C.coin], [0.3, 0.45, C.aqua], [0.1, 0.78, C.white], [0.225, 0.88, C.coral]].forEach(([x, along, color]) => {
      shape.lathe([[0.052, 0], [0.052, 0.014], [0.04, 0.016]], 14, onDesk(x, along), C.ink, 0);
      shape.lathe([[0.038, 0.01], [0.038, 0.034], [0.03, 0.042], [0, 0.044]], 14, onDesk(x, along), color, 3);
    });
    shape.lathe([[0.085, 0], [0.085, 0.012], [0.06, 0.022], [0, 0.024]], 18, onDesk(-0.22, 0.52), C.ink, 0);
    return shape.data();
  }

  function shapes() {
    const bend = [];
    for (let i = 0; i <= 26; i++) bend.push([(i / 26 - 0.5) * 2.1, Math.sin((i / 26) * TAU * 1.5) * 0.34]);
    const zig = soften([[-1, -0.35], [-0.6, 0.35, 0.06], [-0.2, -0.35, 0.06], [0.2, 0.35, 0.06], [0.6, -0.35, 0.06], [1, 0.35]], true, 3);
    const loop = Array.from({ length: 26 }, (_, i) => [Math.cos((i / 26) * TAU) * 0.62, Math.sin((i / 26) * TAU) * 0.62]);
    const wedge = soften([[-0.75, -0.6, 0.16], [0.75, -0.6, 0.16], [0, 0.75, 0.16]], false, 4);
    // Huruf S di koin mengikuti logo situs.
    const letter = [[0.37, 0.37], [-0.2, 0.37]];
    for (let i = 1; i < 8; i++) letter.push([-0.2 - Math.sin((i / 8) * Math.PI) * 0.185, 0.185 + Math.cos((i / 8) * Math.PI) * 0.185]);
    letter.push([-0.2, 0], [0.2, 0]);
    for (let i = 1; i < 8; i++) letter.push([0.2 + Math.sin((i / 8) * Math.PI) * 0.185, -0.185 + Math.cos((i / 8) * Math.PI) * 0.185]);
    letter.push([0.2, -0.37], [-0.37, -0.37]);
    const upright = (v) => [v[0], v[2], v[1]];
    const coin = solid();
    coin.lathe([[0, -0.1], [0.78, -0.1], [0.82, -0.15], [0.96, -0.15], [1, -0.11], [1, 0.11], [0.96, 0.15], [0.82, 0.15], [0.78, 0.1], [0, 0.1]], 30, upright, C.coin, 0);
    coin.tube(letter, 0.125, move(0, 0, 0.1), C.ink, 0, false, 0.5);
    coin.tube(letter, 0.125, (v) => [-v[0], v[1], v[2] - 0.1], C.ink, 0, false, 0.5);

    const stage = solid();
    stage.lathe([[1.24, 0], [1.24, 0.03], [1.2, 0.05], [1.2, 0.09], [1.16, DECK]], 56, same, C.coin, 0);
    stage.lathe([[1.16, DECK], [1.04, DECK + 0.002], [0, DECK + 0.002]], 56, same, C.carpet, 0);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      stage.lathe(ball(0.026, 4), 6, move(Math.cos(a) * 1.215, 0.072, Math.sin(a) * 1.215), [i / 40, 0, 0], 4, true);
    }

    const stick = solid();
    stick.lathe([[0.017, 0], [0.017, 0.17]], 10, same, C.white, 0, true);
    stick.lathe(ball(0.062, 9), 18, move(0, 0.2, 0), C.coral, 0, true);

    // Warna konfeti dikirim saat digambar, lewat jenis warna 1.
    const confetti = [
      solid().tube(bend, 0.17, same, C.white, 1),
      solid().tube(zig, 0.14, same, C.white, 1),
      solid().tube(loop, 0.15, same, C.white, 1, true),
      solid().slab(wedge, -0.2, 0.2, same, C.white, 1),
      solid().lathe(ball(0.42, 9), 16, same, C.white, 1, true),
    ].map((shape) => shape.data());
    return { cabinet: cabinetShape(), stage: stage.data(), stick: stick.data(), coin: coin.data(), confetti };
  }

  /* ---------- Shader ---------- */

  const HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const FOG = 'uniform vec3 uFog;uniform float uNear;uniform float uFar;float fog(float d){return smoothstep(uNear,uFar,d);}';

  const SHADERS = {
    // Semua benda padat, dan garis tepinya saat uLine > 0.
    body: [
      'attribute vec3 aPos;attribute vec3 aNor;attribute vec3 aOut;attribute vec3 aCol;attribute float aTone;' +
      'uniform mat4 uView;uniform mat4 uModel;uniform float uLine;uniform vec3 uEye;' +
      'varying vec3 vPos;varying vec3 vNor;varying vec3 vCol;varying float vTone;varying vec3 vOwn;varying float vSide;' +
      'void main(){vec4 p=uModel*vec4(aPos,1.);if(uLine>0.)p.xyz+=normalize((uModel*vec4(aOut,0.)).xyz)*uLine*distance(p.xyz,uEye);' +
      'vPos=p.xyz;vOwn=aPos;vSide=abs(aNor.x);vNor=(uModel*vec4(aNor,0.)).xyz;vCol=aCol;vTone=aTone;gl_Position=uView*p;}',
      HEAD + FOG +
      'uniform vec3 uEye;uniform vec3 uGame;uniform vec3 uDeep;uniform vec3 uHot;uniform float uLine;uniform float uTime;uniform float uDim;uniform float uLit;' +
      'varying vec3 vPos;varying vec3 vNor;varying vec3 vCol;varying float vTone;varying vec3 vOwn;varying float vSide;' +
      'void main(){float d=distance(vPos,uEye);float f=fog(d);' +
      'if(uLine>0.){gl_FragColor=vec4(mix(vec3(.016,.075,.092),uFog,f)*uDim,1.);return;}' +
      'vec3 n=normalize(vNor);vec3 v=normalize(uEye-vPos);vec3 c=vCol;float own=0.;' +
      'if(vTone>3.5){float k=fract(vCol.r*13.334-uTime*1.1);float on=smoothstep(.5,.62,k)*smoothstep(1.,.9,k);gl_FragColor=vec4(mix(mix(vec3(.62,.36,.05),vec3(1.,.93,.66),on),uFog,f)*uDim,1.);return;}' +
      'if(vTone>2.5)own=.42;else if(vTone>1.5){c=uDeep;if(vNor.z>.8&&vOwn.y<.8){float s=vOwn.y*.8+abs(vOwn.x)*.75;float w=.004;c=mix(c,uGame,smoothstep(.13-w,.13+w,s)*smoothstep(.2+w,.2-w,s)+smoothstep(.27-w,.27+w,s)*smoothstep(.3+w,.3-w,s));}}else if(vTone>.5){c=uGame;' +
      // Lukisan samping kabinet: pita miring dua warna.
      'if(uDeep.r>=0.&&vSide>.9){float s=vOwn.y*.72-vOwn.z*.9;float w=.004;float a=smoothstep(.36-w,.36+w,s)*smoothstep(.72+w,.72-w,s);float b=smoothstep(.78-w,.78+w,s)*smoothstep(.84+w,.84-w,s);c=mix(c,uDeep,a);c=mix(c,vec3(1.,.773,.192),b);}}' +
      'vec3 l=normalize(vec3(-.45,.85,.62));float k=dot(n,l);' +
      // Tiga tingkat terang yang lembut, supaya tetap terasa seperti gambar kabinetnya.
      'float t=.44+.3*smoothstep(-.25,.12,k)+.34*smoothstep(.42,.72,k);' +
      'vec3 o=c*t*mix(vec3(.72,.93,1.),vec3(1.06,1.02,.94),t);' +
      'vec3 h=normalize(l+v);o+=vec3(1.,.95,.82)*(pow(max(dot(n,h),0.),70.)*.55+pow(max(dot(n,h),0.),14.)*.08);' +
      'o+=vec3(.5,.86,.82)*pow(1.-max(dot(n,v),0.),3.)*.3;' +
      // Cahaya layar yang jatuh ke meja tombol dan benda di depannya.
      'o+=uHot*uLit*max(0.,1.-abs(vOwn.y-1.08)*5.)*max(n.y,0.)*.75;' +
      'o=mix(o,c,own);gl_FragColor=vec4(mix(o*uDim,uFog,f),1.);}',
    ],
    // Layar dan papan nama.
    screen: [
      'attribute vec2 aUv;uniform mat4 uView;uniform mat4 uModel;uniform vec3 uA;uniform vec3 uB;uniform vec3 uD;varying vec2 vUv;varying vec3 vPos;' +
      'void main(){vUv=aUv;vec3 o=uA+(uB-uA)*aUv.x+(uD-uA)*aUv.y;vec4 p=uModel*vec4(o,1.);vPos=p.xyz;gl_Position=uView*p;}',
      HEAD + FOG +
      'uniform sampler2D uTex;uniform vec3 uEye;uniform float uTime;uniform float uTube;uniform float uPower;uniform float uDim;varying vec2 vUv;varying vec3 vPos;' +
      'float rnd(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}' +
      'void main(){vec2 uv=vUv;vec2 q=uv-.5;float edge=1.;' +
      'if(uTube>.5){uv=.5+q*(1.+dot(q,q)*.1);vec2 e=smoothstep(vec2(.5),vec2(.485),abs(uv-.5));edge=e.x*e.y;}' +
      'vec3 c=texture2D(uTex,vec2(uv.x,1.-uv.y)).rgb;' +
      'if(uTube>.5){float off=1.-uPower;c=mix(c,vec3(rnd(floor(uv*vec2(90.,68.))+floor(uTime*24.))),off*.85);' +
      'c*=1.04+.05*sin(uv.y*420.);c+=vec3(.1,.16,.17)*smoothstep(.12,0.,abs(fract(uv.y*.5+uTime*.12)-.5))*.35;' +
      'c*=1.12-dot(q,q)*.9;' +
      'c+=vec3(.75,.95,1.)*.09*smoothstep(-.12,-.1,q.y*.5-q.x)*smoothstep(.1,.08,q.y*.5-q.x);}' +
      'else c*=1.08+.05*sin(uTime*2.3);' +
      'c*=edge;gl_FragColor=vec4(mix(c*mix(.45,1.,uPower)*uDim,uFog,fog(distance(vPos,uEye))),1.);}',
    ],
    // Dinding aula: cahaya sorot dari langit-langit dan sinar warna game.
    wall: [
      'attribute vec2 aUv;varying vec2 vUv;void main(){vUv=aUv*2.-1.;gl_Position=vec4(vUv,.9999,1.);}',
      HEAD +
      'uniform vec3 uFog;uniform vec3 uHot;uniform vec2 uMid;uniform float uTall;uniform float uAspect;uniform float uTime;uniform float uFlash;varying vec2 vUv;' +
      'float beam(vec2 p,float x,float a,float w){vec2 q=p-vec2(x,2.5);float c=cos(a),s=sin(a);q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);float d=-q.y;return smoothstep(w,0.,abs(q.x)/(d*.55+.05))*smoothstep(4.2,.6,d)*smoothstep(0.,.5,d);}' +
      'void main(){vec2 p=vec2((vUv.x-uMid.x)*uAspect,vUv.y-uMid.y)/uTall;' +
      'vec3 c=mix(uFog*.62,uFog*1.25,smoothstep(1.6,-.5,p.y));' +
      'float g=exp(-dot(p*vec2(.72,.9),p*vec2(.72,.9))*.9);c=mix(c,uHot*.62+vec3(.02,.1,.12),clamp(g*(.42+uFlash),0.,.8));' +
      'float s=sin(uTime*.23)*.12,r=sin(uTime*.17+2.)*.12;' +
      'c+=vec3(.5,.86,.82)*(beam(p,-1.5,.42+s,.34)*.17+beam(p,2.4,-.5+r,.3)*.13);' +
      'c+=vec3(1.,.82,.5)*(beam(p,.75,-.24-s,.36)*.14+beam(p,-3.2,.2-r,.3)*.08);' +
      'c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/170.;gl_FragColor=vec4(c,1.);}',
    ],
    // Karpet. Sedikit mengilap: pantulan benda di bawahnya ikut terlihat lewat uAlpha.
    floor: [
      'attribute vec2 aUv;uniform mat4 uView;varying vec2 vAt;varying vec3 vPos;void main(){vec3 p=vec3((aUv.x-.5)*44.,0.,4.6-aUv.y*24.);vAt=p.xz;vPos=p;gl_Position=uView*vec4(p,1.);}',
      HEAD + FOG +
      'uniform sampler2D uTex;uniform vec3 uEye;uniform vec3 uHot;uniform float uAlpha;uniform float uTime;varying vec2 vAt;varying vec3 vPos;' +
      'void main(){vec3 c=texture2D(uTex,vAt*vec2(.19,.29)+vec2(.1,.36)).rgb;float r=length(vAt*vec2(.8,1.)-vec2(0.,.2));' +
      'float pool=exp(-r*r*.16);c*=.34+pool*.95;c+=uHot*exp(-pow(max(r-1.,0.),1.4)*1.3)*.34;' +
      'c*=1.-.72*smoothstep(1.62,1.18,length(vAt));' +
      'gl_FragColor=vec4(mix(c,uFog,fog(distance(vPos,uEye))),uAlpha);}',
    ],
    // Kabut cahaya dan bayangan: satu bidang yang selalu menghadap kamera, atau rebah di lantai.
    glow: [
      'attribute vec2 aUv;uniform mat4 uView;uniform vec3 uAt;uniform vec3 uX;uniform vec3 uY;varying vec2 vUv;void main(){vUv=aUv*2.-1.;gl_Position=uView*vec4(uAt+uX*vUv.x+uY*vUv.y,1.);}',
      HEAD + 'uniform vec4 uTint;uniform float uHard;varying vec2 vUv;void main(){float r=length(vUv);float a=pow(max(1.-r,0.),uHard);gl_FragColor=vec4(uTint.rgb*a*uTint.a,a*(1.-step(.001,uTint.r+uTint.g+uTint.b))*uTint.a);}',
    ],
  };

  /* ---------- Gambar layar dan papan nama dari SVG situs ---------- */

  const VARS = ['carpet', 'carpet-deep', 'ground', 'surface', 'ink', 'ink-soft', 'line', 'coin', 'coin-deep', 'coral', 'aqua', 'ok', 'bad'];
  const OWN = ['game', 'game-deep', 'game-on', 'game-tint'];
  const probe = document.createElement('i');
  probe.hidden = true;

  const inks = {};
  function inksOf(id) {
    if (inks[id]) return inks[id];
    if (!probe.isConnected) document.body.append(probe);
    probe.dataset.game = id;
    const style = getComputedStyle(probe);
    const read = (names) => names.map((name) => '--' + name + ':' + style.getPropertyValue('--' + name).trim()).join(';');
    const hex = (name) => { const value = style.getPropertyValue(name).trim(); return /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffc531'; };
    return (inks[id] = { base: read(VARS), own: read(OWN), game: rgb(hex('--game')), deep: rgb(hex('--game-deep')), css: { game: hex('--game'), on: hex('--game-on') } });
  }

  function screenPicture(id, width) {
    const box = document.createElement('div');
    box.innerHTML = Supis.scenes.screen(id);
    const svg = box.firstElementChild;
    svg.setAttribute('width', width);
    svg.setAttribute('height', width * 0.75);
    svg.setAttribute('data-game', id);
    const used = new Set([id, ...[...svg.querySelectorAll('[data-game]')].map((node) => node.dataset.game)]);
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = 'svg{' + inksOf(id).base + ';font-family:sans-serif}' + [...used].map((name) => '[data-game="' + name + '"]{' + inksOf(name).own + '}').join('');
    svg.prepend(style);
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    });
  }

  function paper(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return [canvas, canvas.getContext('2d')];
  }

  function signPicture(id) {
    const [canvas, ctx] = paper(512, 128);
    const { css } = inksOf(id);
    const game = Supis.games.find((item) => item.id === id);
    ctx.fillStyle = css.game;
    ctx.fillRect(0, 0, 512, 128);
    const shine = ctx.createRadialGradient(256, 64, 10, 256, 64, 300);
    shine.addColorStop(0, 'rgba(255,255,255,.34)');
    shine.addColorStop(1, 'rgba(0,0,0,.2)');
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, 512, 128);
    const text = (game ? game.title : id).toUpperCase();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 74;
    do { size -= 2; ctx.font = size + 'px Bungee, sans-serif'; } while (ctx.measureText(text).width > 462);
    ctx.fillStyle = css.on;
    // Papannya lebih pendek dari gambarnya, jadi hurufnya ditinggikan.
    ctx.setTransform(1, 0, 0, 1.1, 0, -5);
    ctx.fillText(text, 256, 68);
    return canvas;
  }

  /* ---------- Aula ---------- */

  function open(canvas, { frame, list }) {
    let gl;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
    } catch (error) { /* gl tetap kosong */ }
    if (!gl) return null;

    function program([vertex, fragment]) {
      const made = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(made, shader);
      }
      gl.linkProgram(made);
      if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error('Shader gagal');
      const all = { id: made, at: {}, u: {} };
      for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_ATTRIBUTES); i++) { const { name } = gl.getActiveAttrib(made, i); all.at[name] = gl.getAttribLocation(made, name); }
      for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(made, i); all.u[name] = gl.getUniformLocation(made, name); }
      return all;
    }

    let kits;
    try {
      kits = Object.fromEntries(Object.entries(SHADERS).map(([name, source]) => [name, program(source)]));
    } catch (error) {
      return null;
    }

    const buffer = (data) => {
      const id = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, id);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return { id, count: data.length / FLOATS };
    };
    const raw = shapes();
    const mesh = { cabinet: buffer(raw.cabinet), stage: buffer(raw.stage), stick: buffer(raw.stick), coin: buffer(raw.coin), confetti: raw.confetti.map(buffer) };
    const plane = buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));

    /* Tekstur */

    const flatTexture = (color) => {
      const id = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, id);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(color.map((v) => Math.round(v * 255))));
      return id;
    };
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    function upload(id, picture, wrap) {
      gl.bindTexture(gl.TEXTURE_2D, id);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      paint();
    }

    const small = Math.min(screen.width, screen.height) < 600;
    const art = {};
    const waiting = [];
    let loading = 0;
    let lettering = false; // papan nama menunggu huruf Bungee
    function artOf(id) {
      if (art[id]) return art[id];
      const { game } = inksOf(id);
      const item = (art[id] = { screen: flatTexture(game.map((v) => v * 0.35)), sign: flatTexture(game) });
      waiting.push(id);
      feed();
      return item;
    }
    async function feed() {
      if (!lettering || loading > 1 || !waiting.length || gl.isContextLost()) return;
      loading++;
      const id = waiting.shift();
      try {
        const size = small ? 256 : 512;
        const image = await screenPicture(id, size);
        const [sheet, ctx] = paper(size, size); // sisi pangkat dua, supaya tetap halus dari jauh
        ctx.drawImage(image, 0, 0, size, size);
        upload(art[id].screen, sheet);
        upload(art[id].sign, signPicture(id));
      } catch (error) { /* kabinetnya tetap tampil dengan warna gamenya */ }
      loading--;
      feed();
    }
    const letters = Promise.resolve(document.fonts && document.fonts.load('40px Bungee')).catch(() => {});
    letters.then(() => { lettering = true; feed(); feed(); });

    const rug = flatTexture(C.carpet);
    const rugImage = new Image();
    rugImage.onload = () => {
      const [sheet, ctx] = paper(1024, 1024);
      ctx.fillStyle = '#0a3f4a';
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.drawImage(rugImage, 0, 0, 1024, 1024);
      upload(rug, sheet, gl.REPEAT);
    };
    rugImage.src = new URL('assets/images/carpet.svg', document.baseURI).href;

    /* Deretan: nomor tempat berjalan tanpa akhir, dan setiap tempat berisi satu game. */

    const seats = new Map();
    let base = 0; // tempat yang berisi list[0]
    const gameAt = (seat) => seats.get(seat) || list[mod(seat - base, list.length)];
    let spot = 0; // tempat yang sedang di depan, pecahan saat bergeser
    let trip = null; // { from, to, start, time, ease, done, tick }

    /* Benda melayang */

    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const floaters = Array.from({ length: small ? 15 : 26 }, (_, i) => {
      const near = i % 6 === 0;
      const side = i % 2 ? 1 : -1;
      return {
        shape: mesh.confetti[i % 5],
        color: [C.coral, C.coin, C.aqua][i % 3],
        x: side * (near ? mix(2.1, 2.9, rand()) : mix(1.1, 5.4, rand())), y: near ? mix(0.5, 2.7, rand()) : mix(1.1, 4.1, rand()), z: near ? mix(1.4, 2.1, rand()) : mix(-4.4, -0.3, rand()),
        size: near ? 0.15 : mix(0.13, 0.24, rand()), turn: mix(0.15, 0.5, rand()) * side, phase: rand() * TAU,
      };
    });
    const rain = Array.from({ length: small ? 7 : 13 }, () => ({ x: mix(-4.2, 4.2, rand()), z: mix(-3.4, 0.4, rand()), phase: rand(), speed: mix(0.035, 0.06, rand()), size: mix(0.11, 0.17, rand()), turn: mix(0.8, 1.7, rand()) }))
      .filter((item) => Math.abs(item.x) > 0.95 || item.z < -1.4);
    const loot = []; // koin yang muncrat dari kabinet

    /* Kamera mengikuti kursor atau kemiringan HP */

    const aim = { x: 0, y: 0 };
    const look = { x: 0, y: 0, dive: 0 };
    const hot = inksOf(gameAt(0)).game.slice();
    let lastMove = 0;
    if (!still) {
      window.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        aim.x = (event.clientX / innerWidth) * 2 - 1;
        aim.y = (event.clientY / innerHeight) * 2 - 1;
        lastMove = performance.now();
      }, { passive: true });
      let rest = null;
      // iOS meminta izin lebih dulu, jadi di sana cukup gerakan pelan dari waktu.
      if (window.DeviceOrientationEvent && !DeviceOrientationEvent.requestPermission && matchMedia('(pointer: coarse)').matches) {
        window.addEventListener('deviceorientation', (event) => {
          if (event.gamma === null || event.beta === null) return;
          rest = rest ? { x: mix(rest.x, event.gamma, 0.01), y: mix(rest.y, event.beta, 0.01) } : { x: event.gamma, y: event.beta };
          aim.x = clamp((event.gamma - rest.x) / 22, -1, 1);
          aim.y = clamp((event.beta - rest.y) / 22, -1, 1);
          lastMove = performance.now();
        }, { passive: true });
      }
    }

    /* Ukuran */

    const box = { w: 1, h: 1, x: 0, y: 0, tall: 1 };
    let quality = 1;
    let mirror = true;
    let crowd = true;
    function measure() {
      const own = canvas.getBoundingClientRect();
      const at = frame.getBoundingClientRect();
      if (!own.width || !own.height || !at.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75) * quality;
      const w = Math.round(own.width * ratio), h = Math.round(own.height * ratio);
      const resized = canvas.width !== w || canvas.height !== h;
      if (resized) { canvas.width = w; canvas.height = h; }
      Object.assign(box, { w, h, tall: at.height / own.height, x: ((at.left + at.width / 2 - own.left) / own.width) * 2 - 1, y: 1 - ((at.top + at.height / 2 - own.top) / own.height) * 2 });
      // Mengubah ukuran mengosongkan canvas, jadi langsung digambar lagi supaya tidak berkedip hitam.
      if (resized) draw(performance.now());
      else paint();
    }

    /* Menggambar */

    let kit;
    function use(next) {
      if (kit === next) return;
      kit = next;
      gl.useProgram(kit.id);
    }
    const bound = {};
    function bind(shape) {
      if (bound.shape === shape && bound.kit === kit) return;
      bound.shape = shape;
      bound.kit = kit;
      gl.bindBuffer(gl.ARRAY_BUFFER, shape.id);
      for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i);
      const flat = shape === plane;
      for (const [name, size, offset] of flat ? [['aUv', 2, 0]] : [['aPos', 3, 0], ['aNor', 3, 3], ['aOut', 3, 6], ['aCol', 3, 9], ['aTone', 1, 12]]) {
        const slot = kit.at[name];
        if (slot === undefined) continue;
        gl.enableVertexAttribArray(slot);
        gl.vertexAttribPointer(slot, size, gl.FLOAT, false, flat ? 8 : FLOATS * 4, offset * 4);
      }
    }

    const FOG_COLOR = [0.017, 0.125, 0.152];
    let view, eye, time;
    function shared(next) {
      use(next);
      const { u } = kit;
      if (u.uView) gl.uniformMatrix4fv(u.uView, false, view);
      if (u.uEye) gl.uniform3fv(u.uEye, eye);
      if (u.uFog) gl.uniform3fv(u.uFog, FOG_COLOR);
      if (u.uNear) { gl.uniform1f(u.uNear, 6.6); gl.uniform1f(u.uFar, 15.5); }
      if (u.uTime) gl.uniform1f(u.uTime, time);
      if (u.uHot) gl.uniform3fv(u.uHot, hot);
    }

    function drawBody(shape, model, line) {
      bind(shape);
      gl.uniformMatrix4fv(kit.u.uModel, false, model);
      gl.uniform1f(kit.u.uLine, 0);
      gl.drawArrays(gl.TRIANGLES, 0, shape.count);
      if (!line) return;
      gl.cullFace(flipped ? gl.BACK : gl.FRONT);
      gl.uniform1f(kit.u.uLine, line);
      gl.drawArrays(gl.TRIANGLES, 0, shape.count);
      gl.cullFace(flipped ? gl.FRONT : gl.BACK);
    }

    const GLASS = board(FRONT.desk, FRONT.glass, 0.06, 0.94, 0.4, 0.008);
    const SIGN = board(FRONT.brow, FRONT.crown, 0.08, 0.92, 0.436, 0.008);
    function drawScreen(quad, texture, model, tube, power, dim) {
      const { u } = kit;
      bind(plane);
      gl.uniformMatrix4fv(u.uModel, false, model);
      gl.uniform3fv(u.uA, quad[0]);
      gl.uniform3fv(u.uB, quad[1]);
      gl.uniform3fv(u.uD, quad[3]);
      gl.uniform1f(u.uTube, tube);
      gl.uniform1f(u.uPower, power);
      gl.uniform1f(u.uDim, dim);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function glow(at, x, y, tint, strength, hard) {
      gl.uniform3fv(kit.u.uAt, at);
      gl.uniform3fv(kit.u.uX, x);
      gl.uniform3fv(kit.u.uY, y);
      gl.uniform4f(kit.u.uTint, tint[0], tint[1], tint[2], strength);
      gl.uniform1f(kit.u.uHard, hard);
      bind(plane);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    let flipped = false;
    function solids(cabs, things) {
      const flip = (m) => (flipped ? times(new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), m) : m);
      gl.cullFace(flipped ? gl.FRONT : gl.BACK);
      shared(kits.body);
      gl.uniform1f(kit.u.uDim, 1);
      gl.uniform1f(kit.u.uLit, 0);
      if (!flipped) drawBody(mesh.stage, place(0, 0, 0, 0, 0, 0, 1, 1, 1), 0.0022);
      for (const cab of cabs) {
        gl.uniform3fv(kit.u.uGame, cab.ink.game);
        gl.uniform3fv(kit.u.uDeep, cab.ink.deep);
        gl.uniform1f(kit.u.uDim, cab.dim);
        gl.uniform1f(kit.u.uLit, cab.near);
        drawBody(mesh.cabinet, flip(cab.model), cab.far || flipped ? 0 : 0.0019);
        if (!cab.far) {
          const [z, y] = span(FRONT.edge, FRONT.desk, 0.52, 0);
          const lean = cab.near;
          drawBody(mesh.stick, flip(times(cab.model, place(-0.22, y, z, DESK_TILT + look.y * 0.4 * lean, 0, -look.x * 0.5 * lean, 1, 1, 1))), flipped ? 0 : 0.0017);
        }
      }
      gl.uniform1f(kit.u.uLit, 0);
      gl.uniform1f(kit.u.uDim, 1);
      gl.uniform3f(kit.u.uDeep, -1, 0, 0); // tanpa lukisan samping kabinet
      if (!flipped) for (const [shape, model, line, color] of things) {
        if (color) gl.uniform3fv(kit.u.uGame, color);
        drawBody(shape, model, line);
      }
      shared(kits.screen);
      for (const cab of cabs) {
        const item = artOf(cab.id);
        drawScreen(GLASS, item.screen, flip(cab.model), 1, cab.power, cab.dim);
        drawScreen(SIGN, item.sign, flip(cab.model), 0, 1, cab.dim);
      }
    }

    function draw(now) {
      if (gl.isContextLost()) return;
      time = still ? 3 : now / 1000;
      // Kamera
      const drift = still ? 0 : 1;
      const dive = look.dive * look.dive * (3 - 2 * look.dive);
      const px = look.x + Math.sin(time * 0.31) * 0.16 * drift;
      const py = look.y + Math.sin(time * 0.23 + 1) * 0.12 * drift;
      const far = 6.4;
      eye = [mix(px * 0.85, 0, dive), mix(1.62 - py * 0.34, 1.7, dive), mix(far, 1.55, dive)];
      const target = [mix(px * 0.05, 0, dive), mix(1.17, 1.545, dive), mix(0, 0.2, dive)];
      const aspect = box.w / box.h;
      const f = mix(box.tall * 2 * far / 2.52, 3.1 / Math.min(1, aspect * 0.8 + 0.2), dive);
      const lens = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -mix(box.x, 0, dive), -mix(box.y, 0, dive), -1.002, -1, 0, 0, -0.2, 0]);
      view = times(lens, lookAt(eye, target));

      // Kabinet
      const cabs = [];
      const mid = Math.round(spot);
      for (let seat = mid - SIDE; seat <= mid + SIDE; seat++) {
        const d = seat - spot;
        const size = Math.abs(d);
        const near = 1 - smooth(size);
        const id = gameAt(seat);
        const x = d * (1.9 - 0.14 * Math.min(size, 3));
        const z = -1.35 * smooth(size) - 0.42 * size;
        cabs.push({ id, d, x, z, near, ink: inksOf(id), dim: mix(0.8, 1, near), power: mix(0.72, 1, near) , model: place(x, near * DECK + Math.sin(near * Math.PI) * 0.1, z, 0, -clamp(d, -1.3, 1.3) * 0.44 + (near * look.x * 0.1 || 0), 0, 1, 1, 1) });
      }
      const front = cabs.reduce((best, cab) => (cab.near > best.near ? cab : best));
      for (let i = 0; i < 3; i++) hot[i] = still ? front.ink.game[i] : mix(hot[i], front.ink.game[i], 0.09);
      if (crowd) {
        const half = Math.min(8, Math.ceil(box.w / box.h * 5.2 / Math.max(box.tall, 0.4) / 1.5) + 2);
        for (let i = -half; i <= half; i++) {
          const id = list[mod(i * 3 + 1, list.length)];
          cabs.push({ id, far: true, near: 0, ink: inksOf(id), dim: 0.62, power: 0.9, model: place(i * 1.5 + 0.7, 0, -6.6 - (i % 2 ? 0.25 : 0), 0, 0, 0, 1, 1, 1) });
        }
      }

      const things = [];
      for (const item of floaters) {
        const bob = Math.sin(time * 0.6 + item.phase) * 0.12;
        things.push([item.shape, place(item.x + Math.sin(time * 0.2 + item.phase) * 0.15, item.y + bob, item.z, Math.sin(time * 0.5 + item.phase) * 0.45, Math.sin(time * 0.37 + item.phase * 2) * 0.6, time * item.turn * 0.6 + item.phase, item.size, item.size, item.size), 0.0019, item.color]);
      }
      for (const item of rain) {
        const t = (item.phase + time * item.speed) % 1;
        const size = item.size * smooth(t * 12) * smooth((1 - t) * 12);
        things.push([mesh.coin, place(item.x, 4.4 - t * 4.2, item.z, 0.35, time * item.turn + item.phase * 9, 0.3, size, size, size), 0.0019]);
      }
      for (const item of loot) things.push([mesh.coin, place(item.x, item.y, item.z, item.a, item.b, 0, item.size, item.size, item.size), 0.0019]);

      gl.viewport(0, 0, box.w, box.h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      gl.depthMask(false);
      shared(kits.wall);
      gl.uniform2f(kit.u.uMid, box.x, box.y);
      gl.uniform1f(kit.u.uTall, box.tall);
      gl.uniform1f(kit.u.uAspect, aspect);
      gl.uniform1f(kit.u.uFlash, flash * 0.6);
      bind(plane);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);

      gl.enable(gl.CULL_FACE);
      if (mirror) {
        flipped = true;
        solids(cabs.filter((cab) => !cab.far && cab.near < 0.5), []);
        flipped = false;
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      shared(kits.floor);
      gl.uniform1f(kit.u.uAlpha, mirror ? 0.8 : 1);
      gl.bindTexture(gl.TEXTURE_2D, rug);
      bind(plane);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      // Bayangan di kaki kabinet
      gl.depthMask(false);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      shared(kits.glow);
      for (const cab of cabs) if (cab.near < 0.9 && !cab.far) glow([cab.x, 0.004, cab.z], [0.95, 0, 0], [0, 0, 0.85], [0, 0, 0], 0.75 * (1 - cab.near), 0.8);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      solids(cabs, things);

      // Sinar layar dan papan nama
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      shared(kits.glow);
      for (const cab of cabs) {
        const m = cab.model;
        const at = (y, z) => [m[8] * z + m[12], m[13] + y, m[10] * z + m[14]];
        const power = cab.far ? 0.2 : mix(0.13, 0.3, cab.near);
        glow(at(1.99, 0.42), [1.05, 0, 0], [0, 0.6, 0], cab.ink.game, power, 2.2);
        if (!cab.far) glow(at(1.35, 0.5), [0.95, 0, 0], [0, 0.85, 0], cab.ink.game, power * (0.55 + flash), 2.4);
      }
      if (flash > 0.01) glow([0, 1.3, 0.7], [3.4, 0, 0], [0, 2.6, 0], C.coin, flash * 0.6, 2.4);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }

    /* Perputaran waktu */

    let flash = 0;
    let running = false;
    let seen = true;
    let last = 0;
    let lastDraw = 0;
    let slow = 0;
    let frames = 0;

    function arrive() {
      const { done } = trip;
      spot = trip.to;
      trip = null;
      done();
    }

    function step(now, dt) {
      if (trip) {
        const t = clamp((now - trip.start) / trip.time, 0, 1);
        const before = Math.round(spot);
        spot = mix(trip.from, trip.to, trip.ease(t));
        const after = Math.round(spot);
        if (after !== before && trip.tick) trip.tick(gameAt(after), t);
        if (t === 1) arrive();
      }
      const follow = 1 - Math.exp(-dt * 5);
      look.x = mix(look.x, aim.x, follow);
      look.y = mix(look.y, aim.y, follow);
      if (look.goal) look.dive = Math.min(1, look.dive + dt / 0.42);
      flash = Math.max(0, flash - dt * 1.5);
      for (let i = loot.length - 1; i >= 0; i--) {
        const item = loot[i];
        item.vy -= 7.5 * dt;
        item.x += item.vx * dt;
        item.y += item.vy * dt;
        item.z += item.vz * dt;
        item.a += item.va * dt;
        item.b += item.vb * dt;
        if (item.y < 0.1 && item.vy < 0) { item.y = 0.1; item.vy *= -0.45; item.vx *= 0.7; }
        item.life -= dt;
        if (item.life < 0.4) item.size *= Math.exp(-dt * 9);
        if (item.life < 0) loot.splice(i, 1);
      }
    }

    function loop(now) {
      if (!running) return;
      requestAnimationFrame(loop);
      const busy = trip || loot.length || look.goal || flash > 0.05 || now - lastMove < 700;
      // Di HP adegan yang tenang cukup 30 gambar per detik.
      if (small && !busy && now - lastDraw < 30) return;
      const gap = now - last;
      last = now;
      lastDraw = now;
      step(now, clamp(gap / 1000, 0, 0.05));
      draw(now);
      // Terlalu berat: matikan pantulan dan deretan belakang dulu, baru turunkan ketajaman.
      if (gap > 0 && gap < 250) { slow += gap; frames++; }
      if (frames >= 45) {
        const mean = slow / frames;
        frames = slow = 0;
        if (mean > (small && !busy ? 42 : 24)) {
          if (mirror) mirror = false;
          else if (crowd) crowd = false;
          else if (quality > 0.5) { quality -= 0.18; measure(); }
        }
      }
    }

    function run() {
      const next = seen && !document.hidden && !still;
      if (next === running) return;
      running = next;
      if (running) { last = performance.now(); frames = slow = 0; requestAnimationFrame(loop); }
    }

    let painted = false;
    /** Gambar ulang saat tidak ada putaran waktu (gambar diam). */
    function paint() {
      if (running || painted) return;
      painted = true;
      requestAnimationFrame((now) => { painted = false; if (!running) draw(now); });
    }

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const watcher = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); });
    watcher.observe(canvas);
    document.addEventListener('visibilitychange', run);
    const ruler = new ResizeObserver(measure);
    ruler.observe(canvas);
    ruler.observe(frame);
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      running = false;
      if (trip) arrive();
      watcher.disconnect();
      ruler.disconnect();
      canvas.dispatchEvent(new CustomEvent('hall:lost'));
    });
    measure();
    run();
    if (still) paint();

    const easeMove = (t) => 1 - Math.pow(1 - t, 3.4);
    // Cepat, melambat panjang, lewat sedikit, lalu mundur dan terkunci seperti gulungan slot.
    const easeSpin = (t) => { const k = 1 - Math.pow(1 - Math.min(1, t / 0.9), 3.1); return t < 0.9 ? k * 1.012 : mix(1.012, 1, smooth((t - 0.9) / 0.1)); };

    function travel(to, options) {
      if (trip) trip.done();
      return new Promise((done) => {
        if (still) { spot = to; done(); paint(); return; }
        const mine = trip = Object.assign({ from: spot, to, start: performance.now(), done, ease: easeMove, time: 900 }, options);
        // Gambarnya bisa berhenti di tengah jalan (tab tertutup, layar tergulir). Perjalanannya tetap harus sampai.
        setTimeout(() => { if (trip === mine) { arrive(); paint(); } }, mine.time + 400);
      });
    }

    return {
      /** Geser ke game ini lewat jalan terpendek di deretan. */
      show(id) {
        const here = Math.round(trip ? trip.to : spot);
        if (gameAt(here) === id) return Promise.resolve();
        for (let far = 1; far <= SIDE; far++) {
          for (const seat of [here + far, here - far]) if (gameAt(seat) === id) return travel(seat, { time: 760 + far * 140 });
        }
        // Tidak terlihat: susun ulang deretan di luar layar, lalu datangi.
        const seat = here + SIDE * 2 + 1;
        for (let i = here - SIDE; i <= here + SIDE; i++) seats.set(i, gameAt(i));
        const index = list.indexOf(id);
        base = seat - Math.max(0, index);
        for (const key of [...seats.keys()]) if (key < here - SIDE || key > here + SIDE) seats.delete(key);
        if (index < 0) seats.set(seat, id);
        return travel(seat, { time: 1500 });
      },
      async spin(id, tick) {
        const here = Math.round(trip ? trip.to : spot);
        const total = 24;
        const pool = Supis.games.map((game) => game.id).filter((name) => name !== id);
        for (let i = here - SIDE; i <= here + SIDE; i++) seats.set(i, gameAt(i));
        for (let i = SIDE + 1, before = ''; i <= total + SIDE; i++) {
          let name;
          do name = pool[Math.floor(Math.random() * pool.length)]; while (name === before && pool.length > 1);
          before = name;
          seats.set(here + i, i === total ? id : name);
          artOf(gameAt(here + i));
        }
        await travel(here + total, { time: 3300, ease: easeSpin, tick });
        if (still) return;
        flash = 1;
        for (let i = 0; i < (small ? 22 : 40); i++) {
          const a = Math.random() * TAU, push = mix(0.5, 2.1, Math.random());
          loot.push({ x: 0, y: mix(0.9, 1.6, Math.random()), z: 0.75, vx: Math.cos(a) * push, vy: mix(2.4, 5.2, Math.random()), vz: Math.abs(Math.sin(a)) * push * 0.7, a: Math.random() * TAU, b: Math.random() * TAU, va: mix(-6, 6, Math.random()), vb: mix(-7, 7, Math.random()), size: mix(0.08, 0.14, Math.random()), life: mix(1.6, 2.6, Math.random()) });
        }
      },
      dive() {
        if (still || !running) return Promise.resolve();
        look.goal = true;
        return new Promise((resolve) => setTimeout(resolve, 430));
      },
      /** Halaman dibuka lagi lewat tombol Kembali: kamera pulang ke tempatnya. */
      surface() {
        look.goal = false;
        look.dive = 0;
        run();
        paint();
      },
      /** Siapkan gambar semua game sebelum putaran pertama. */
      warm() {
        for (const game of Supis.games) artOf(game.id);
      },
      get stats() { return { mirror, crowd, quality, w: box.w, h: box.h }; },
    };
  }

  /* Membuka WebGL pertama kali bisa menahan halaman beberapa detik di perangkat lambat. Jadi setelah halamannya
     selesai dimuat, WebGL dibangunkan dulu di worker, dan baru dibuka di sini setelah siap. Hasilnya false bila
     terlalu lama, supaya halaman memakai tampilan cadangan. */
  function warmUp() {
    if (!window.Worker || !window.OffscreenCanvas) return Promise.resolve(true);
    return new Promise((resolve) => {
      setTimeout(resolve, 12000, false);
      try {
        const code = "try{const gl=new OffscreenCanvas(1,1).getContext('webgl',{failIfMajorPerformanceCaveat:true});if(gl){gl.clear(16384);gl.finish()}}catch(e){}postMessage(1)";
        const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        const worker = new Worker(url);
        worker.onmessage = worker.onerror = () => {
          worker.terminate();
          URL.revokeObjectURL(url);
          resolve(true);
        };
      } catch (error) {
        resolve(true);
      }
    });
  }

  const calm = new Promise((resolve) => {
    // Halaman yang butuh belasan detik untuk dimuat berarti perangkat atau jaringannya sedang berat. Aula 3D dilewati.
    const heavy = () => performance.now() > 12000 || navigator.deviceMemory <= 2;
    const soon = () => (heavy() ? resolve(false) : requestAnimationFrame(() => setTimeout(() => warmUp().then(resolve), 30)));
    if (document.readyState === 'complete') soon();
    else window.addEventListener('load', soon, { once: true });
  });

  Supis.hall = { open, calm };

  /* ---------- Halaman masuk: aulanya berjalan sendiri di belakang mesin besar ---------- */

  const door = document.querySelector('canvas[data-hall="masuk"]');
  if (door) {
    const list = Supis.games.map((game) => game.id).slice(0, 12);
    const { classList } = document.documentElement;
    if (window.WebGLRenderingContext) classList.add('has-hall');
    calm.then((ready) => {
      const hall = ready && open(door, { frame: document.querySelector(door.dataset.frame), list });
      if (!hall) { classList.remove('has-hall'); return; }
      door.classList.add('is-on');
      let at = 0;
      if (!still) setInterval(() => { if (!document.hidden) hall.show(list[(at = (at + 1) % list.length)]); }, 3600);
      door.addEventListener('hall:lost', () => classList.remove('has-hall'));
    });
  }
})();
