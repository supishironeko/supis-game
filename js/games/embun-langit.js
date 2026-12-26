/* Embun Langit — taman gantung, dua biji bintang, satu bunga. */
(function () {
  'use strict';

  const ID = 'embun-langit';
  const W = 480, H = 680;
  const R = 20;
  const TAU = 2 * Math.PI;
  const { sin, cos, hypot } = Math;
  const point = (x, y) => ({ x, y });
  const distance = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const clamp = (x, min, max) => Math.max(min, Math.min(x, max));

  // Format taman: embun, simpul (angka ketiga = radius tangkap), bunga,
  // dua bintang, lalu alat taman. Posisi benda yang bergeser: x, y, amplitudo, laju.
  function garden(name, goal, start, knots, flower, stars, tools = {}) {
    return { name, goal, start, knots, flower, stars, ...tools };
  }

  const levels = [
    garden('Tetes Pertama', 'Ketuk tali atau usap melintasinya agar embun jatuh ke bunga.',
      [240, 195], [[240, 73]], [240, 570], [[240, 298], [240, 435]]),
    garden('Dua Dahan', 'Potong tali kiri, lalu lepaskan tali kanan saat embun berayun ke kanan.',
      [145, 208], [[68, 85], [250, 82]], [365, 570], [[225, 245], [350, 404]]),
    garden('Bulan Sabit', 'Kirim embun ke kiri. Garis putus-putus meramal arah jatuhnya.',
      [366, 182], [[218, 86], [410, 78]], [105, 545], [[280, 242], [105, 390]]),
    garden('Teratai Menari', 'Bunga meluncur dari sisi ke sisi. Perhitungkan waktu jatuh.',
      [156, 166], [[156, 64]], [240, 565, 155, 1.55], [[156, 274], [156, 460]]),
    garden('Duri Merah', 'Ayunkan embun melewati duri sebelum melepas tali terakhir.',
      [110, 216], [[57, 86], [244, 103]], [400, 582], [[225, 278], [380, 425]],
      { thorns: [[126, 367], [242, 494]] }),
    garden('Simpul Baru', 'Jatuhkan embun ke lingkaran hijau. Tali baru akan menangkapnya.',
      [118, 168], [[118, 65], [235, 286, 151]], [365, 588], [[118, 237], [235, 438]]),

    // Angin: x, y, lebar, tinggi, percepatan mendatar.
    garden('Hembus Timur', 'Daun menunjukkan arah angin. Ikuti arusnya ke kanan.',
      [98, 167], [[98, 68]], [284, 565], [[125, 286], [219, 452]],
      { winds: [[40, 206, 362, 210, 520]] }),
    garden('Pagar Mawar', 'Tunggu sampai duri bergeser menjauhi jalur angin.',
      [394, 175], [[394, 70]], [184, 567], [[365, 284], [254, 464]],
      { winds: [[74, 211, 370, 199, -570]], thorns: [[318, 370, 106, 2]] }),
    garden('Pantulan Kaca', 'Tembus hembusan kencang lalu pantulkan embun dari tepi kanan.',
      [218, 162], [[218, 68]], [328, 553, 108, 1.48], [[293, 313], [445, 473]],
      { winds: [[115, 192, 345, 195, 800]] }),
    garden('Melawan Arus', 'Pakai momentum ayunan untuk melawan angin yang bertiup ke kiri.',
      [102, 170], [[52, 80], [240, 85]], [312, 580], [[212, 241], [350, 431]],
      { winds: [[34, 292, 412, 162, -605]], thorns: [[151, 398]], boss: true }),
    garden('Jalinan Angin', 'Angin kedua membelokkan embun. Cari celah di antara dua duri.',
      [100, 153], [[48, 65], [160, 65]], [288, 598], [[169, 284], [284, 476]],
      { winds: [[44, 180, 368, 134, 700], [66, 343, 384, 164, -1130]], thorns: [[157, 414], [410, 391, 52, 1.8]] }),
    garden('Peluk Awan', 'Biarkan simpul menangkap embun yang terbawa angin sebelum memotong lagi.',
      [80, 150], [[80, 62], [280, 324, 144]], [410, 578], [[119, 273], [279, 469]],
      { winds: [[32, 193, 300, 105, 500]], thorns: [[172, 517]] }),

    // Jamur memantulkan embun ke arah panah: x, y, kecepatan mendatar, dorongan ke atas.
    garden('Payung Jamur', 'Jatuhkan embun di atas jamur. Pantulannya mengikuti arah panah.',
      [99, 180], [[99, 63]], [385, 531], [[99, 323], [221, 379]],
      { springs: [[99, 459, 193, 285]] }),
    garden('Lengkung Jingga', 'Loncat dari jamur ke bunga sambil menghindari duri yang bergerak.',
      [370, 160], [[370, 70]], [83, 569], [[370, 264], [175, 351]],
      { springs: [[370, 446, -176, 321]], thorns: [[248, 306, 130, 1.43]] }),
    garden('Pendar Hijau', 'Tangkap pantulan jamur di simpul hijau, lalu lepas pada saat yang pas.',
      [90, 168], [[90, 73], [300, 212, 119]], [383, 536], [[90, 331], [291, 331]],
      { springs: [[90, 490, 203, 386]] }),
    garden('Dua Lompatan', 'Lompat dua kali. Pilih waktu yang tepat untuk menemui bunga berjalan.',
      [81, 151], [[81, 65]], [382, 593, 52, 2], [[169, 276], [320, 427]],
      { springs: [[81, 352, 115, 260], [248, 512, 112, 266]] }),
    garden('Persimpangan', 'Bidik jamur di sebelah kiri dengan melepas tali saat ayunan mendekati puncak.',
      [382, 194], [[246, 96], [418, 65]], [385, 563], [[241, 265], [234, 331]],
      { springs: [[115, 462, 174, 324]], thorns: [[274, 451]] }),
    garden('Taman Terbalik', 'Biarkan tali baru mengayun, lalu bidik jamur di seberang pagar duri.',
      [359, 156], [[359, 66], [251, 257, 133]], [400, 566], [[250, 390], [292, 435]],
      { springs: [[133, 521, 172, 294]], thorns: [[358, 405]] }),

    // Sepasang gerbang: masuk lewat pusaran ungu, keluar di pusaran biru.
    garden('Pintu Langit', 'Masuk ke pusaran ungu. Embun akan keluar dari pusaran biru dengan laju yang sama.',
      [113, 166], [[113, 65]], [370, 591], [[113, 288], [370, 350]],
      { gate: [[113, 424], [370, 130]], thorns: [[115, 551]] }),
    garden('Surat Kilat', 'Manfaatkan angin setelah berpindah, lalu hindari duri yang berpatroli.',
      [361, 169], [[320, 75], [423, 63]], [226, 581], [[361, 266], [131, 377]],
      { gate: [[361, 387], [81, 115]], winds: [[36, 178, 246, 215, 840]], thorns: [[245, 495, 169, 1.95]], boss: true }),
    garden('Jalan Pintas', 'Pantulkan embun ke pusaran ungu. Arah pantulnya bertahan di sisi seberang.',
      [97, 173], [[97, 63]], [322, 550, 97, 2.15], [[97, 286], [415, 361]],
      { springs: [[97, 497, 182, 370]], gate: [[226, 345], [294, 139]], thorns: [[210, 535]] }),
    garden('Tangga Sulur', 'Teruskan ayunan dari satu simpul hijau ke simpul berikutnya.',
      [96, 142], [[96, 57], [198, 219, 122], [340, 363, 133]], [371, 594], [[195, 337], [341, 496]],
      { thorns: [[96, 419]] }),
    garden('Tarian Terakhir', 'Lewati duri, susuri angin dan mendaratlah di jamur yang tepat.',
      [376, 157], [[313, 65], [436, 65]], [412, 579], [[293, 305], [263, 379]],
      { winds: [[76, 185, 366, 142, -692]], springs: [[137, 484, 154, 283]], thorns: [[208, 382, 140, 1.62]] }),
    garden('Mahkota Langit', 'Tuntun embun dari simpul ke jamur, lalu masuk ke gerbang untuk mekar terakhir kali.',
      [101, 147], [[101, 59], [215, 235, 138]], [240, 562, 90, 1.5], [[206, 349], [296, 245]],
      { springs: [[342, 493, -173, 294]], gate: [[192, 417], [382, 148]], thorns: [[137, 477]] }),

    // Bab 3 lanjutan (25–30): angin ganda, lompatan berantai, gerbang angin, estafet, & Ujian Babak 3.
    garden('Angin Ganda Silang', 'Susuri dua arus angin berlawanan sambil melewati duri yang berpatroli.',
      [96, 155], [[96, 62]], [297, 570], [[110, 226], [261, 429]],
      { winds: [[36, 185, 360, 140, 740], [80, 355, 365, 165, -820]], thorns: [[245, 330, 125, 1.85]] }),
    garden('Lompatan Berantai', 'Pantulkan embun lewat dua jamur menuju simpul hijau di sisi kanan.',
      [84, 154], [[84, 62], [358, 286, 128]], [381, 570], [[153, 252], [379, 341]],
      { springs: [[84, 348, 122, 268], [238, 494, 125, 355]], thorns: [[180, 415]] }),
    garden('Gerbang Angin', 'Terjun ke pusaran ungu, biarkan angin menggeser embun ke bunga menari.',
      [380, 158], [[380, 62]], [234, 574, 82, 1.65], [[380, 221], [148, 432]],
      { winds: [[44, 195, 280, 210, 640]], gate: [[380, 368], [94, 130]], thorns: [[380, 505]] }),
    garden('Estafet Tiga Tali', 'Ayunkan embun dari tiga simpul berurutan melintasi pagar duri.',
      [384, 146], [[384, 58], [276, 224, 128], [134, 354, 132]], [241, 576], [[215, 337], [89, 416]],
      { thorns: [[374, 425], [275, 515]] }),
    garden('Duri Patroli Kembar', 'Tembus dua penjaga duri berpatroli dengan bantuan jamur dan angin.',
      [104, 160], [[104, 64]], [295, 572], [[104, 392], [374, 452]],
      { winds: [[160, 240, 280, 165, 420]], springs: [[104, 412, 162, 310]], thorns: [[320, 290, 95, 1.55], [270, 478, 115, 2.05]] }),
    garden('Istana Pusaran', 'Ujian Babak 3: ayun ke jamur, tembus gerbang, lalu ikuti angin ke bunga menari!',
      [98, 152], [[98, 60], [218, 248, 134]], [90, 564, 74, 1.5], [[377, 350], [134, 279]],
      { winds: [[105, 190, 330, 160, -680]], springs: [[352, 478, -162, 325]], gate: [[212, 376], [386, 132]], thorns: [[245, 510, 110, 1.7]], boss: true }),

    // Bab 4 (31–40): tiga jamur, estafet empat tali, pusaran kaca, tiga lapis angin, & Ujian Babak 4.
    garden('Lembah Tiga Jamur', 'Biarkan embun memantul di tiga jamur beruntun melintasi lembah duri.',
      [86, 148], [[86, 58]], [59, 586], [[200, 247], [253, 395]],
      { springs: [[86, 324, 155, 250], [272, 442, 115, 290], [404, 520, -310, 315]], thorns: [[180, 520]] }),
    garden('Estafet Empat Tali', 'Sambung ayunan melintasi empat simpul berturut-turut dengan ketepatan tinggi.',
      [86, 136], [[86, 56], [174, 198, 112], [288, 306, 122], [382, 408, 116]], [393, 580], [[218, 296], [349, 382]],
      { thorns: [[112, 428], [242, 512]] }),
    garden('Pusaran Kaca', 'Keluar dari gerbang lalu pantulkan embun di dinding kaca dengan bantuan angin.',
      [108, 156], [[108, 62]], [417, 566], [[108, 245], [348, 425]],
      { winds: [[170, 165, 295, 200, 920]], gate: [[108, 364], [250, 132]], thorns: [[295, 430, 88, 1.8]] }),
    garden('Tarian Dua Angin', 'Tangkap arus angin pertama di simpul hijau, lalu lepas di arus balik menuju bunga.',
      [396, 148], [[396, 58], [218, 296, 138]], [441, 571, 40, 1.6], [[259, 359], [413, 508]],
      { winds: [[140, 165, 310, 120, -640], [50, 355, 360, 150, 740]], thorns: [[126, 488]] }),
    garden('Jamur dan Gerbang', 'Pantul dari jamur masuk pusaran ungu, lalu ayun dari simpul penangkap di seberang.',
      [104, 162], [[104, 64], [344, 240, 126]], [85, 571], [[139, 384], [181, 476]],
      { springs: [[104, 476, 155, 370]], gate: [[212, 326], [308, 120]], thorns: [[182, 540], [412, 470]] }),
    garden('Gerbang Patroli', 'Ayun masuk gerbang pada saat tepat agar lolos dari dua duri patroli.',
      [110, 198], [[58, 76], [230, 84]], [94, 576], [[309, 229], [105, 134]],
      { winds: [[44, 240, 300, 155, 520]], gate: [[398, 275], [108, 122]], thorns: [[245, 345, 105, 1.7], [250, 478, 115, 2.05]] }),
    garden('Ayunan Angin Utara', 'Potong tali dengan urutan pas agar ayunan menembus angin dan jatuh tepat di jamur.',
      [364, 178], [[242, 82], [414, 70]], [257, 572], [[88, 141], [181, 343]],
      { winds: [[44, 210, 390, 145, -620]], springs: [[286, 464, -198, 315]], thorns: [[375, 345]] }),
    garden('Jembatan Empat Sulur', 'Lepaskan dua tali awal bergantian lalu teruskan estafet melalui dua simpul hijau.',
      [116, 174], [[62, 74], [208, 78], [296, 266, 125], [170, 396, 128]], [222, 576], [[352, 324], [134, 501]],
      { thorns: [[126, 330], [344, 472]] }),
    garden('Lintas Badai', 'Arungi tiga lapis angin yang saling berlawanan menuju jamur dan bunga berjalan.',
      [108, 148], [[108, 58]], [273, 570, 68, 1.45], [[173, 280], [106, 398]],
      { winds: [[36, 175, 360, 105, 760], [80, 295, 365, 110, -860], [45, 420, 390, 115, 760]], springs: [[274, 494, -155, 295]], thorns: [[325, 345, 85, 1.75]] }),
    garden('Menara Rembulan', 'Ujian Babak 4: rangkai tiga simpul, dua angin, jamur pantul, dan gerbang malam!',
      [94, 148], [[94, 58], [234, 236, 128], [362, 314, 122]], [239, 567], [[340, 328], [201, 345]],
      { winds: [[34, 165, 280, 110, 560], [150, 360, 300, 125, -620]], springs: [[94, 478, 198, 325]], gate: [[266, 388], [118, 134]], thorns: [[210, 498, 102, 1.65]], boss: true }),

    // Bab 5 (41–50): Taman Aurora & Fajar Emas — tantangan master & Ujian Babak 5.
    garden('Pantulan Aurora', 'Pantul dari dinding kiri menuju jamur, lalu tangkap di simpul hijau tengah.',
      [262, 152], [[262, 60], [344, 250, 110]], [258, 573], [[288, 344], [211, 325]],
      { winds: [[32, 175, 340, 175, -860]], springs: [[102, 466, 210, 385]], thorns: [[386, 440]] }),
    garden('Lingkar Empat Tali', 'Kendarai angin di antara empat simpul melingkar sambil menghindari duri geser.',
      [388, 136], [[388, 56], [292, 198, 118], [176, 304, 126], [308, 412, 126]], [206, 577], [[162, 264], [429, 380]],
      { winds: [[60, 210, 340, 120, -420]], thorns: [[234, 494, 108, 1.9]] }),
    garden('Jamur Kembar Gerbang', 'Lompati dua jamur ke dalam pusaran ungu dan mendarat tepat di bunga berjalan.',
      [82, 152], [[82, 60]], [344, 571, 74, 1.55], [[160, 263], [247, 188]],
      { winds: [[96, 145, 250, 95, 680]], springs: [[82, 358, 132, 265], [248, 496, 128, 355]], gate: [[358, 342], [116, 130]], thorns: [[374, 520]] }),
    garden('Lorong Duri Ganda', 'Lewati lorong dua duri patroli dengan memanfaatkan jeda ayunan di simpul hijau.',
      [100, 154], [[100, 62], [304, 286, 132]], [119, 568], [[253, 407], [233, 488]],
      { winds: [[44, 175, 310, 125, 620], [80, 365, 340, 150, -680]], thorns: [[224, 274, 106, 1.65], [244, 464, 120, 2.15]] }),
    garden('Menari di Pusaran', 'Ayunkan embun ke pusaran ungu, sambut dengan jamur, lalu kejar bunga menari.',
      [364, 178], [[242, 82], [412, 68]], [90, 571, 67, 1.45], [[108, 194], [220, 345]],
      { springs: [[304, 462, -112, 305]], gate: [[60, 290], [376, 126]], thorns: [[386, 460]] }),
    garden('Sulur Angin Timur', 'Kombinasikan tiga sulur dan dua lapis angin untuk melompati dua duri merah.',
      [86, 142], [[86, 56], [218, 224, 126], [362, 344, 128]], [269, 575], [[375, 292], [424, 230]],
      { winds: [[34, 165, 290, 120, 560], [110, 385, 340, 145, -720]], thorns: [[138, 396], [360, 520]] }),
    garden('Tiga Lompatan Fajar', 'Rangkai tiga pantulan jamur melintasi langit fajar hingga mendarat di bunga menari.',
      [392, 148], [[392, 58]], [353, 568, 72, 1.5], [[281, 249], [158, 402]],
      { springs: [[392, 336, -158, 260], [198, 452, -110, 295], [76, 524, 188, 310]], thorns: [[260, 320, 108, 1.65]] }),
    garden('Empat Simpul Gerbang', 'Lalui dua simpul pertama menuju gerbang, lalu sambut di dua simpul seberang!',
      [88, 140], [[88, 56], [192, 212, 118], [362, 295, 118], [234, 386, 128]], [169, 572], [[417, 244], [306, 256]],
      { gate: [[326, 206], [176, 128]], thorns: [[360, 520, 75, 1.85]] }),
    garden('Simfoni Taman Langit', 'Harmoni angin ganda, dua jamur pantul, dan tiga simpul menuju gerbang puncak.',
      [92, 148], [[92, 58], [234, 228, 124], [362, 326, 124]], [83, 568], [[382, 405], [151, 446]],
      { winds: [[34, 165, 290, 115, 580], [90, 395, 345, 130, -540]], springs: [[260, 488, -145, 295], [108, 514, 178, 305]], thorns: [[360, 442, 65, 1.8]] }),
    garden('Taman Mahkota Agung', 'Ujian Babak 5: taklukkan empat simpul, dua jamur, angin, dan gerbang menuju bunga mahkota!',
      [88, 140], [[88, 56], [198, 214, 118], [358, 242, 120], [234, 376, 122]], [412, 567, 40, 1.4], [[367, 305], [163, 360]],
      { winds: [[36, 155, 270, 110, 480]], springs: [[64, 486, 195, 315], [276, 518, 72, 285]], gate: [[352, 348], [358, 118]], thorns: [[250, 565, 80, 1.75]], boss: true }),
  ];

  function create(level) {
    const drop = point(...level.start);
    return {
      level, ...drop, vx: 0, vy: 0, time: 0, flying: 0, result: null, warped: false,
      ropes: level.knots.map(([x, y, radius]) => ({
        x, y, radius, state: radius ? 'waiting' : 'tied', length: distance(drop, { x, y }),
      })),
      taken: [false, false],
    };
  }

  function position([x, y, range = 0, speed = 0], time) {
    return point(x + range * sin(time * speed), y);
  }

  function cut(s, n) {
    const rope = s.ropes[n];
    if (s.result || !rope || rope.state !== 'tied') return false;
    rope.state = 'cut';
    return true;
  }

  // Simulasi tetap 180 Hz. Tiap sulur hanya menarik, membiarkan tali
  // mengendur saat embun lebih dekat daripada panjang sulur.
  function step(s, dt, effect) {
    if (s.result) return;
    const { level } = s;
    s.time += dt;
    if (!s.ropes.some(r => r.state === 'cut')) return;
    const prevY = s.y;
    let ax = 0;
    for (const [x, y, w, h, push] of level.winds || []) {
      if (s.x > x && s.x < x + w && s.y > y && s.y < y + h) ax += push;
    }
    s.vx += ax * dt;
    s.vy += 465 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    let tied = false;
    for (const rope of s.ropes) {
      if (rope.state === 'cut') continue;
      const d = distance(s, rope);
      if (rope.state === 'waiting') {
        if (tied || d > rope.radius) continue;
        rope.state = 'tied';
        rope.length = d;
        if (effect) effect('catch', rope.x, rope.y);
      }
      tied = true;
      if (d <= rope.length) continue;
      const nx = (s.x - rope.x) / d, ny = (s.y - rope.y) / d;
      s.x = rope.x + nx * rope.length;
      s.y = rope.y + ny * rope.length;
      const outward = Math.max(0, nx * s.vx + ny * s.vy);
      s.vx -= outward * nx;
      s.vy -= outward * ny;
    }
    if (s.x < R || s.x > W - R) {
      s.x = clamp(s.x, R, W - R);
      s.vx *= -0.65;
    }
    if (!tied) {
      for (const [x, y, vx, power] of level.springs || []) {
        if (prevY <= y - R && s.y >= y - R && Math.abs(s.x - x) <= 51) {
          s.vx = vx;
          s.vy = -power;
          s.y = y - R;
          if (effect) effect('bounce', x, y);
        }
      }
      if (level.gate && !s.warped && distance(s, point(...level.gate[0])) < 33) {
        s.warped = true;
        if (effect) effect('gate', s.x, s.y);
        [s.x, s.y] = level.gate[1];
        if (effect) effect('gate', s.x, s.y);
      }
    }
    for (let i = 0; i < level.stars.length; i++) {
      if (!s.taken[i] && distance(s, point(...level.stars[i])) < 38) {
        s.taken[i] = true;
        if (effect) effect('star', ...level.stars[i]);
      }
    }
    s.flying = tied ? 0 : s.flying + dt;
    if ((level.thorns || []).some(t => distance(s, position(t, s.time)) < 38)) s.result = 'thorn';
    else if (distance(s, position(level.flower, s.time)) < 49) s.result = 'bloom';
    else if (s.y > H + R || s.flying > 9) s.result = 'miss';
  }

  // Antarmuka
  const { Supis } = window;
  const still = Supis.reducedMotion;
  const sound = (key, pitch) => Supis.sound.play('dew-' + key, pitch);
  let s, skin, elapsed, scene, hover, pointer, landing, particles, ripples, popups, petals, springPop, trail, slash, forecast, frame;
  const shell = Supis.mount({
    id: ID,
    campaign: levels,
    pausable: true,
    intro: { text: 'Satu bunga, dua biji bintang. Raih ketiganya di 50 taman gantung!' },
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'seeds', label: 'Biji bintang', value: '0/2' },
    ],
    onReady: reset,
    onStart: reset,
    onPause: cancel,
  });
  const view = Supis.canvas(shell.stage, W, H, 'Taman gantung. Potong tali dengan usapan, ketukan, atau angka 1 sampai 4.');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';
  document.addEventListener('supis:skin', () => { skin = Supis.skins.data(ID); frame = null; });

  function reset() {
    s = create(levels[shell.level - 1]);
    skin = Supis.skins.data(ID);
    elapsed = 0;
    scene = null;
    frame = null;
    landing = null;
    particles = [];
    ripples = [];
    popups = [];
    petals = [];
    springPop = new Map();
    trail = [];
    cancel();
    forecast = [];
    shell.setHud('level', shell.level + '/' + levels.length);
    shell.setHud('seeds', '0/2');
  }

  function cancel() {
    hover = -1;
    pointer = null;
    slash = [];
    canvas.style.cursor = 'crosshair';
  }

  function burst(x, y, paint, count) {
    if (still) return;
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count, speed = 60 + 80 * Math.random();
      particles.push({ x, y, vx: speed * cos(a), vy: speed * sin(a) - 40,
        paint: i % 3 ? paint : '#fff', age: 0, glyph: i % 2 === 1 });
    }
  }

  function addRipple(x, y, color, maxR, maxAge) {
    if (still) return;
    ripples.push({ x, y, color, r: 8, maxR: maxR || 56, age: 0, maxAge: maxAge || 0.45 });
  }

  function addPopup(x, y, text, color) {
    if (still) return;
    popups.push({ x: clamp(x, 78, W - 78), y: clamp(y, 44, H - 36), text, color: color || '#fff6b0', age: 0, maxAge: 0.92 });
  }

  function spawnBloomPetals(x, y, worldIdx) {
    if (still) return;
    const cols = ['#ff7696', '#ffdfda', '#ffd23d', '#94f2ff', '#c88cff'];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + (worldIdx * 0.2);
      const spd = 75 + (i % 5) * 28;
      petals.push({
        x, y, vx: cos(a) * spd, vy: sin(a) * spd - 65,
        rot: a, vrot: (i % 2 ? 1 : -1) * 4.5,
        color: cols[i % cols.length], age: 0, maxAge: 0.95,
      });
    }
  }

  function effect(type, x, y) {
    if (type === 'star') {
      const count = s.taken.filter(Boolean).length;
      shell.setHud('seeds', count + '/2');
      sound('star', count >= 2 ? 1.24 : 1);
      burst(x, y, '#ffd23d', count >= 2 ? 22 : 14);
      addRipple(x, y, '#ffe55c', count >= 2 ? 78 : 54, 0.52);
      if (count >= 2) {
        addRipple(x, y, '#ffffff', 52, 0.36);
        addPopup(x, y - 24, 'BINTANG GANDA!', '#ffe866');
      } else {
        addPopup(x, y - 20, 'BINTANG!', '#fff2a6');
      }
    } else if (type === 'gate') {
      trail = [];
      sound('spring', 1.18);
      const isExit = s.level.gate && Math.hypot(x - s.level.gate[1][0], y - s.level.gate[1][1]) < 20;
      burst(x, y, isExit ? '#50eeff' : '#cc8cff', 14);
      addRipple(x, y, isExit ? '#63f0ff' : '#d59bff', 66, 0.48);
      if (isExit) addPopup(x, y - 24, 'GERBANG!', '#99f3ff');
    } else if (type === 'bounce') {
      sound('spring', 1.05);
      burst(x, y - 8, '#ffc646', 14);
      addRipple(x, y - 6, '#ffb84d', 60, 0.42);
      addPopup(x, y - 34, 'PANTUL!', '#ffe082');
      springPop.set(x + ',' + y, 0.36);
    } else {
      sound('spring');
      burst(x, y, '#82f9ba', 11);
      addRipple(x, y, '#72f9b2', 52, 0.42);
      addPopup(x, y - 26, 'TERTANGKAP!', '#a6ffd2');
    }
  }

  function snip(index) {
    if (shell.state !== 'playing' || !cut(s, index)) return;
    const r = s.ropes[index];
    const middle = point((s.x + r.x) / 2, (s.y + r.y) / 2);
    burst(middle.x, middle.y, '#fffab1', 10);
    addRipple(middle.x, middle.y, '#bff4ff', 38, 0.32);
    r.remnant = { ...middle, age: 0 };
    hover = -1;
    sound('cut');
  }

  shell.onKey((code, { repeat }) => {
    if (!/^(Digit|Numpad)[1-4]$/.test(code)) return false;
    if (!repeat) snip(Number(code.slice(-1)) - 1);
    return true;
  });

  // Dengan tali kendur, bagi kurva menjadi ruas yang sama untuk gambar dan sentuhan.
  function spans(rope) {
    const gap = distance(rope, s);
    const sag = Math.sqrt(Math.max(0, rope.length ** 2 - gap ** 2)) * 0.83;
    const pieces = sag > 3 ? 12 : 1;
    const path = [rope];
    for (let i = 1; i <= pieces; i++) {
      const t = i / pieces;
      path.push(point(rope.x + (s.x - rope.x) * t, rope.y + (s.y - rope.y) * t + 2 * t * (1 - t) * sag));
    }
    return path;
  }

  function pointToLine(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
  }

  function findRope(p) {
    let best = -1, nearest = 24;
    s.ropes.forEach((rope, i) => {
      if (rope.state !== 'tied') return;
      const path = spans(rope);
      let d = distance(rope, p) - 9;
      for (let j = 1; j < path.length; j++) d = Math.min(d, pointToLine(p, path[j - 1], path[j]));
      if (d < nearest) {
        best = i;
        nearest = d;
      }
    });
    return best;
  }

  function side(a, b, p) {
    return (p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x);
  }

  function swipe(p) {
    const a = pointer.last;
    s.ropes.forEach((rope, i) => {
      if (rope.state !== 'tied') return;
      const path = spans(rope);
      for (let j = 1; j < path.length; j++) {
        const b = path[j - 1], c = path[j];
        if ((side(b, c, a) * side(b, c, p) < 0 && side(a, p, b) * side(a, p, c) <= 0) ||
            pointToLine(p, b, c) < 7) {
          snip(i);
          break;
        }
      }
    });
    pointer.last = p;
    slash.push({ ...p, age: 0 });
  }

  canvas.addEventListener('pointerdown', e => {
    if (shell.state !== 'playing' || s.result || pointer || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const p = view.toLogical(e);
    pointer = { id: e.pointerId, last: p };
    slash = [{ ...p, age: 0 }];
    snip(findRope(p));
  });
  canvas.addEventListener('pointermove', e => {
    if (shell.state !== 'playing' || s.result) return;
    const p = view.toLogical(e);
    if (pointer && pointer.id === e.pointerId) swipe(p);
    else {
      hover = findRope(p);
      canvas.style.cursor = hover < 0 ? 'crosshair' : 'pointer';
    }
  });
  canvas.addEventListener('pointerup', e => {
    if (pointer && pointer.id === e.pointerId) {
      const p = view.toLogical(e);
      if (distance(pointer.last, p) > 3) swipe(p);
      pointer = null;
    }
  });
  for (const event of ['lostpointercapture', 'pointercancel']) {
    canvas.addEventListener(event, e => { if (pointer && pointer.id === e.pointerId) pointer = null; });
  }
  canvas.addEventListener('pointerleave', () => { hover = -1; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function predict() {
    forecast = [];
    const tied = s.ropes.filter(r => r.state === 'tied');
    if (tied.length !== 1 || s.result) return;
    // Hanya tunjukkan bagian awal lintasan, sampai alat berikutnya.
    const copy = { ...s, taken: s.taken.slice(), ropes: s.ropes.map(r => ({ ...r })) };
    cut(copy, s.ropes.indexOf(tied[0]));
    let stop = false;
    for (let i = 0; i < 167 && !copy.result && !stop; i++) {
      step(copy, 1 / 180, type => { if (type !== 'star') stop = true; });
      if (!stop && distance(copy, forecast[forecast.length - 1] || s) > 19) forecast.push(point(copy.x, copy.y));
    }
  }

  function update(dt) {
    elapsed += dt;
    for (const r of s.ropes) if (r.remnant) r.remnant.age += dt;
    for (const p of slash) p.age += dt;
    slash = slash.filter(p => p.age < 0.18);
    particles = particles.filter(p => {
      p.age += dt;
      p.vy += 185 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.age < 0.58;
    });
    ripples = ripples.filter(rp => {
      rp.age += dt;
      return rp.age < rp.maxAge;
    });
    popups = popups.filter(pop => {
      pop.age += dt;
      pop.y -= 32 * dt;
      return pop.age < pop.maxAge;
    });
    petals = petals.filter(pt => {
      pt.age += dt;
      pt.vy += 155 * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;
      return pt.age < pt.maxAge;
    });
    for (const [k, v] of springPop.entries()) {
      if (v - dt <= 0) springPop.delete(k);
      else springPop.set(k, v - dt);
    }
    if (!s.result) {
      for (let i = 0; i < 3; i++) step(s, dt / 3, effect);
      if (!still && (!trail.length || distance(s, trail[trail.length - 1]) > 2)) {
        trail.push({ x: s.x, y: s.y, time: elapsed });
      }
      if (Math.round(elapsed * 60) % 3 === 1 || s.result) predict();
      if (s.result) {
        forecast = [];
        landing = position(s.level.flower, s.time);
        landing.age = 0;
        if (s.result === 'bloom') {
          const allSeeds = s.taken.filter(Boolean).length === 2;
          sound('bloom');
          burst(landing.x, landing.y, '#ffbf39', allSeeds ? 48 : 36);
          addRipple(landing.x, landing.y, allSeeds ? '#ffe066' : '#ffb8d0', allSeeds ? 115 : 85, 0.68);
          if (allSeeds) {
            spawnBloomPetals(landing.x, landing.y, Math.min(4, Math.floor((shell.level - 1) / 10)));
            addPopup(landing.x, landing.y - 46, 'MEKAR SEMPURNA!', '#ffe45e');
          }
        } else {
          burst(s.x, s.y, skin.light, 17);
          addRipple(s.x, s.y, skin.light || '#80dfff', 44, 0.35);
        }
      }
    }
    trail = trail.filter(p => elapsed - p.time < 0.3);
    if (!s.result) return;
    landing.age += dt;
    const won = s.result === 'bloom';
    if (landing.age < (won ? 0.78 : 0.38)) return;
    const stars = won ? 1 + s.taken.filter(Boolean).length : 0;
    shell.finish({
      result: won ? 'win' : 'lose', score: 300 * stars, stars,
      title: won ? (stars === 3 ? 'Mekar sempurna!' : 'Bunga mekar!') :
        (s.result === 'thorn' ? 'Terkena duri' : 'Embun terlewat'),
      message: won ? (stars === 3 ? 'Kedua biji bintang ikut tumbuh.' : 'Bawa dua biji bintang untuk hasil sempurna.') :
        'Coba ubah urutan atau waktu memotong tali.',
    });
  }

  // Lima taman (5 babak), dari hutan kabut pagi, sakura langit, senja, pulau malam, hingga aurora emas.
  const worlds = [
    ['#58bdea', '#ffefb9', '#9edfd5', '#56bdad', '#258a85', '#145274', '#90dc72'],
    ['#5896d5', '#ffe6fb', '#aebbee', '#6e9fc6', '#3a758d', '#273d67', '#ff9da7'],
    ['#bc678e', '#ffe596', '#f59977', '#c36175', '#89385d', '#421f50', '#fe9e4a'],
    ['#212461', '#a9b7ff', '#6976cb', '#5950a7', '#3e3c8c', '#26225e', '#97e7de'],
    ['#162c54', '#72e6d1', '#4ca6b8', '#336c8a', '#264373', '#152548', '#ffd873'],
  ];
  const ink = '#203459';
  const leaf = new Path2D('M0 0Q-18 -22 -43 -8Q-25 11 0 0');
  const seed = new Path2D('M0 -19L6 -7L19 -5L10 5L12 18L0 12L-12 18L-10 5L-19 -5L-6 -7Z');
  const shine = new Path2D('M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10Z');
  const petal = new Path2D('M0 5C-14 -7 -15 -27 0 -36C16 -25 15 -6 0 5Z');
  const arrow = new Path2D('M-9 -6L-4 -11L6 0L-4 11L-9 6L-3 0Z');
  const blade = new Path2D('M-7 -12L0 -28L6 -15Z');
  const cap = new Path2D('M-52 7C-48 -17 45 -20 52 7Q56 25 28 19Q0 13 -26 19Q-53 25 -52 7');
  const stem = new Path2D('M-14 11Q-22 43 0 42Q22 43 14 11Z');
  const smile = new Path2D('M-5 2Q0 10 5 2');

  function paint(c, path, color, border, width = 2.5) {
    if (color) {
      c.fillStyle = color;
      c.fill(path);
    }
    if (border) {
      c.strokeStyle = border;
      c.lineWidth = width;
      c.stroke(path);
    }
  }

  function oval(c, x, y, rx, ry, color, border, width) {
    const path = new Path2D();
    path.ellipse(x, y, rx, ry, 0, 0, TAU);
    paint(c, path, color, border, width);
  }

  function mark(c, path, x, y, a, k, color, border) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(k, k);
    paint(c, path, color, border);
    c.restore();
  }

  function halo(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 1, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function tree(c, x, y, k, world) {
    const [, , , , trunk, shade, light] = worlds[world];
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    paint(c, new Path2D('M-6 5L-2 -26L-22 -40L0 -33L5 -58L7 -21L24 -34L5 -10L7 5Z'), shade);
    for (let i = 0; i < 5; i++) {
      const sx = (i - 2) * 12;
      const sy = -60 + Math.abs(i - 2) * 10;
      oval(c, sx, sy, 19, world % 2 ? 20 : 25, trunk);
      oval(c, sx - 3, sy - 9, 16, 14, light);
    }
    c.restore();
  }

  function island(c, x, y, size, world) {
    const [, , , cliff, stone, edge, grass] = worlds[world];
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    paint(c, new Path2D('M-93 0L-70 33L-53 36L-30 82L-7 66L13 101L42 53L75 42L92 0Z'), stone);
    paint(c, new Path2D('M-91 0L-73 31L-55 34L-52 15L-33 79L-26 6L-5 48L24 55L30 9L62 40L85 0Z'), cliff);
    paint(c, new Path2D('M-93 0Q-57 -34 0 -15Q48 -36 92 0Q88 20 44 13Q24 29 -14 16Q-72 23 -93 0'), edge);
    oval(c, 0, -5, 93, 13, grass);
    tree(c, -27, -8, 1, world);
    tree(c, 32, -6, 0.55, world);
    c.fillStyle = '#bbffff91';
    for (let i = 0; i < 4; i++) c.fillRect(8 + 5 * i, 1, 4, 100 + i % 3 * 32);
    c.restore();
  }

  // Gambar pemandangan cukup sekali per level, juga pada layar beresolusi tinggi.
  function background() {
    const world = Math.min(4, Math.floor((shell.level - 1) / 10));
    const [sky, horizon, far, near, mid, ground, light] = worlds[world];
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = W * 2;
    skyCanvas.height = H * 2;
    const c = skyCanvas.getContext('2d');
    c.scale(2, 2);
    const wash = c.createLinearGradient(0, 0, 0, H);
    wash.addColorStop(0, sky);
    wash.addColorStop(0.58, horizon);
    wash.addColorStop(1, far);
    c.fillStyle = wash;
    c.fillRect(0, 0, W, H);
    if (shell.level % 2 === 0) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    const sunY = [146, 210, 286, 146, 168][world] + (shell.level % 3) * 19;
    halo(c, 368, sunY, 244, world === 4 ? '#aefce8' : '#fff6be');
    oval(c, 368, sunY, 55, 55, world === 4 ? '#f2fff9' : '#fffbdc');
    if (world >= 3) {
      if (world === 3) oval(c, 383, sunY - 13, 47, 47, '#7478b7');
      for (let i = 0; i < 40; i++) {
        mark(c, shine, i * 87 % W, i * 113 % 300, 0, 0.4, world === 4 ? '#b8fff0a6' : '#ffffd492');
      }
    }
    for (let layer = 0; layer < 3; layer++) {
      // Pegunungan bertumpuk dan lautan awan.
      const y = 326 + 88 * layer;
      const ridges = new Path2D();
      ridges.moveTo(0, H);
      for (let x = -20; x < W + 40; x += 14) {
        const d = 0.035 * x + layer * 3 + shell.level;
        ridges.lineTo(x, y + 51 * sin(d) + 15 * sin(2.1 * d) + 9 * cos(3.8 * d));
      }
      ridges.lineTo(W, H);
      paint(c, ridges, [far, near, mid][layer]);
      for (let i = 0; i < 18; i++) {
        oval(c, i * 33, y + 46 + 10 * sin(i * 4), 83, 30 - i % 4 * 4, '#ffffff36');
      }
    }
    // Awan tipis dan teras kebun di belakang jalur permainan.
    for (let i = 0; i < 3; i++) {
      const x = [40, 378, 20][i], y = 146 + i * 97;
      for (let j = 0; j < 5; j++) oval(c, x + j * 21, y, 51, j === 2 ? 17 : 8, '#ffffff55');
    }
    island(c, 51, 290 + 11 * (shell.level % 3), 0.75, world);
    island(c, 453, 404, 0.52, world);
    c.fillStyle = world === 3 ? '#443d903d' : '#f2fded4d';
    c.fillRect(0, 0, W, H);

    // Daun di tepi layar membingkai taman.
    for (const side of [0, 1]) {
      c.save();
      c.translate(side * W, 0);
      c.scale(side ? -1 : 1, 1);
      tree(c, 21, 664, 0.96, world);
      for (let j = 0; j < 5; j++) {
        oval(c, j * 55, 659 + 22 * j, 94, 66, ground);
        oval(c, j * 28, 675 + 13 * j, 40, 53, mid);
        for (let i = 0; i < 10; i++) {
          const x = j * 42 + i * 4;
          const y = 640 + j * 14 + 11 * cos(i);
          mark(c, leaf, x, y, 0.67 + sin(i), 0.9, i % 2 ? ground : mid);
          if (i % 3 === 0) oval(c, x, y - 15, 3, 4.6, light);
        }
        oval(c, 5 + j * 21, -6, 33, 43 - j * 6, ground);
        mark(c, leaf, 10 + j * 22, 7, -1.4 + cos(j), 0.98, mid);
      }
      c.restore();
    }
    return skyCanvas;
  }

  function flower(at, t) {
    const won = s.result === 'bloom';
    const open = won ? Math.min(1, landing.age * 2.5) : 0;
    ctx.save();
    ctx.translate(at.x, at.y);
    const base = s.level.flower[0] - at.x;
    const range = s.level.flower[2];
    if (range) {
      const track = new Path2D();
      track.moveTo(base - range, 0);
      track.lineTo(base + range, 0);
      ctx.setLineDash([4, 9]);
      paint(ctx, track, null, '#614a79aa', 4);
      ctx.setLineDash([]);
    }
    halo(ctx, 0, 0, 81 + open * 27, '#fff19f');
    for (let i = 0; i < 6; i++) {
      mark(ctx, leaf, 0, 20, 0.6 * i, 1.35, i % 2 ? '#30b794' : '#8eda59', '#175375');
    }
    const k = 1 + open * 0.4 + sin(t * 3.2) * 0.035;
    ctx.scale(k, k);
    const petalColors = ['#ff7696', '#f68966', '#ff6cae', '#c385ff', '#ffd15c'];
    const color = petalColors[Math.min(4, Math.floor((shell.level - 1) / 10))];
    for (let i = 0; i < 9; i++) {
      const a = i * TAU / 9 + open;
      mark(ctx, petal, sin(a) * 13, -cos(a) * 13, a, 1.05, color, '#892f66');
      mark(ctx, petal, sin(a) * 13, -cos(a) * 13, a, 0.77, '#ffdfda');
    }
    oval(ctx, 0, 0, 23, 22, '#ffc737', '#ac4a41', 3);
    oval(ctx, 0, -4, 19, 16, '#ffea7d');
    for (const side of [-1, 1]) {
      if (won) oval(ctx, 9 * side, 0, 2.4, 4.1, ink);
      else mark(ctx, smile, side * 9, -2, 0, 0.85, null, ink);
      oval(ctx, side * 14, 6.8, 4.3, 2.6, '#fa9078');
    }
    if (won) mark(ctx, smile, 0, 4, 0, 1, null, ink);
    else oval(ctx, 0, 8, 2.3, 3, ink);
    ctx.restore();
  }

  function equipment(t) {
    const { level } = s;
    for (const [x, y, w, h, push] of level.winds || []) {
      ctx.save();
      ctx.translate(x, y);
      if (push < 0) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      const gust = ctx.createLinearGradient(0, 0, w, 0);
      gust.addColorStop(0, '#7afff029');
      gust.addColorStop(0.5, '#17b8d072');
      gust.addColorStop(1, '#2fd3ff27');
      ctx.fillStyle = gust;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d3fff6b3';
      for (let i = 0; i < 12; i++) {
        const sx = ((i / 12 + t * 0.55) % 1) * (w - 32);
        ctx.fillRect(sx, (i * 41 + 9) % h, 25, 2);
      }
      for (let j = 0; j < 3; j++) {
        mark(ctx, arrow, 27 + 14 * j, h / 2, 0, 0.94, '#feffff', '#1975a8');
      }
      ctx.restore();
    }
    for (const [x, y, vx] of level.springs || []) {
      const popT = springPop.get(x + ',' + y) || 0;
      const bounceK = popT > 0 && !still ? 1 + Math.sin((popT / 0.36) * Math.PI) * 0.2 : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2 - bounceK, bounceK);
      paint(ctx, stem, '#fff3c9', ink);
      paint(ctx, cap, '#ef6a3b', ink, 3);
      oval(ctx, 0, -1, 42, 8, '#ffc646');
      for (let i = -2; i <= 2; i++) oval(ctx, i * 20, 11, 4, 3, '#fff6d9');
      mark(ctx, arrow, 0, 0, vx > 0 ? -0.97 : 0.97 + Math.PI, 1.34, '#fff', '#893431');
      ctx.restore();
    }
    if (level.gate) {
      level.gate.forEach(([x, y], i) => {
        ctx.save();
        ctx.translate(x, y);
        const tint = i ? '#50eeff' : '#e7a2ff';
        oval(ctx, 0, 0, 35, 35, '#342058', '#fff', 3.5);
        oval(ctx, 0, 0, 31, 31, i ? '#2963a2' : '#8c35c2', tint, 4);
        ctx.rotate((i ? -1 : 1) * t * 2);
        for (let a = 0; a < 3; a++) {
          ctx.rotate(TAU / 3);
          const swirl = new Path2D();
          swirl.moveTo(1, 2);
          swirl.quadraticCurveTo(22, 23, 25, -10);
          paint(ctx, swirl, null, tint, 4);
          mark(ctx, shine, 33, -9, t, 0.66, '#fff');
        }
        ctx.restore();
      });
    }
    for (const thorn of level.thorns || []) {
      const { x, y } = position(thorn, s.time);
      if (thorn[2]) {
        ctx.fillStyle = '#82163860';
        ctx.fillRect(thorn[0] - thorn[2], y - 1.5, thorn[2] * 2, 3);
      }
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < 9; i++) mark(ctx, blade, 0, 0, i * TAU / 9 + t, 1, '#ff4161', '#812247');
      oval(ctx, 0, 0, 17, 17, '#bd2049', '#812247');
      for (const a of [-0.78, 0.78]) {
        ctx.rotate(a);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-9, -2, 18, 4);
        ctx.rotate(-a);
      }
      ctx.restore();
    }
  }

  function ropeArt(t) {
    s.ropes.forEach((r, i) => {
      const attached = r.state === 'tied';
      const waiting = r.state === 'waiting';
      const active = attached && hover === i;
      const rail = new Path2D();
      rail.moveTo(r.x, r.y);
      if (waiting) {
        ctx.setLineDash([8, 7]);
        oval(ctx, r.x, r.y, r.radius, r.radius, '#3bff7a11', '#14845b', 3);
        ctx.setLineDash([]);
        mark(ctx, shine, r.x + r.radius * sin(t), r.y + r.radius * cos(t), t, 0.9, '#fff', '#14845b');
      } else if (attached) {
        for (const p of spans(r)) rail.lineTo(p.x, p.y);
      } else if (r.remnant && r.remnant.age < 0.22 && !still) {
        const k = 1 - r.remnant.age / 0.22;
        rail.lineTo(r.x + (r.remnant.x - r.x) * k, r.y + (r.remnant.y - r.y) * k);
      }
      paint(ctx, rail, null, '#68334b', active ? 11 : 9);
      paint(ctx, rail, null, active ? '#fff' : '#ffbd4b', 5);
      ctx.setLineDash([3, 8]);
      paint(ctx, rail, null, '#ffec97', 5);
      ctx.setLineDash([]);
      if (!attached && !waiting) {
        oval(ctx, r.x, r.y, 8, 8, '#824e50', '#552e4b');
        oval(ctx, r.x, r.y - 2, 3, 3, '#ffd06a');
        return;
      }
      oval(ctx, r.x, r.y + 2, 21, 21, '#68334b', ink);
      oval(ctx, r.x, r.y, 21, 21, waiting ? '#61fca2' : '#ffcd66', ink);
      oval(ctx, r.x, r.y, 16.5, 16.5, active ? '#275588' : ink);
      ctx.font = '21px Bungee, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.fillText(String(i + 1), r.x, r.y + 1);
    });
  }

  function render() {
    // Di menu dan saat jeda semua benda diam. Gambar ulang bila ukuran berubah.
    if (shell.state !== 'playing' && frame && frame.width === canvas.width && frame.height === canvas.height) return;
    frame = { width: canvas.width, height: canvas.height };
    if (!scene) scene = background();
    const t = still ? 0 : elapsed;
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.drawImage(scene, 0, 0, W, H);
    if (!still) {
      for (let i = 0; i < 14; i++) {
        const x = ((i * 89 + 14 * t) % (W + 20)) - 10;
        const y = H - ((i * 151 + 15 * t) % H);
        mark(ctx, shine, x, y, 0, 0.42 + 0.2 * sin(t * 2 + i), '#fff8be');
      }
    }
    equipment(t);
    flower(landing || position(s.level.flower, s.time), t);
    ropeArt(t);
    for (const p of forecast) oval(ctx, p.x, p.y, 3.6, 3.6, '#fff', '#33568083', 2);
    s.level.stars.forEach(([x, y], i) => {
      if (s.taken[i]) return;
      halo(ctx, x, y, 31, '#ffe73c');
      const a = 0.17 * sin(t * 3 + i);
      mark(ctx, seed, x, y, a, 1, '#ffd52d', '#9f4909');
      mark(ctx, seed, x, y - 1.5, a, 0.68, '#fff99d');
      mark(ctx, shine, x - 11, y - 10, t, 0.7, '#fff');
    });
    if (!s.result) skin.draw(ctx, skin, s.x, s.y, clamp(s.vx / 760, -0.55, 0.55), t, trail);
    if (shell.level === 1 && s.ropes[0].state === 'tied' && shell.state === 'playing') {
      const dx = 18 * sin(t * 4);
      const path = new Path2D();
      path.moveTo(174 + dx, 132);
      path.lineTo(303 + dx, 132);
      ctx.setLineDash([8, 7]);
      paint(ctx, path, null, '#1c3e5b', 4);
      ctx.setLineDash([]);
      mark(ctx, arrow, 307 + dx, 132, 0, 1.15, '#fff', ink);
      ctx.fillStyle = ink;
      ctx.font = 'bold 19px Lexend, sans-serif';
      ctx.fillText('Usap', 362, 137);
    }
    if (slash.length > 1) {
      const swish = new Path2D();
      swish.moveTo(slash[0].x, slash[0].y);
      for (const p of slash) swish.lineTo(p.x, p.y);
      paint(ctx, swish, null, '#116fbd94', 9);
      paint(ctx, swish, null, '#fff', 4);
    }
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, (0.58 - p.age) * 4);
      if (p.glyph) mark(ctx, shine, p.x, p.y, t * 5, 0.95, p.paint);
      else oval(ctx, p.x, p.y, 3.6, 3.6, p.paint);
    }
    if (!still) {
      for (const rp of ripples) {
        const k = rp.age / rp.maxAge;
        const rad = rp.r + (rp.maxR - rp.r) * (1 - (1 - k) * (1 - k));
        ctx.globalAlpha = Math.max(0, (1 - k) * 0.85);
        oval(ctx, rp.x, rp.y, rad, rad, null, rp.color, 3.2 * (1 - k) + 0.8);
      }
      for (const pt of petals) {
        ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.maxAge);
        mark(ctx, petal, pt.x, pt.y, pt.rot, 0.42, pt.color, '#892f66');
      }
      for (const pop of popups) {
        const a = Math.min(1, (1 - pop.age / pop.maxAge) * 1.8);
        ctx.globalAlpha = a;
        ctx.font = '700 15px Lexend, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1b2b4a';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
    }
    ctx.globalAlpha = 1;
    if (s.level.boss) {
      ctx.fillStyle = 'rgba(26, 38, 72, 0.62)';
      ctx.fillRect(W * 0.5 - 66, 12, 132, 22);
      ctx.font = '700 11px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe580';
      ctx.fillText('★ UJIAN BABAK ' + (Math.min(4, Math.floor((shell.level - 1) / 10)) + 1), W * 0.5, 23);
    }
    ctx.restore();
  }

  /* ---------- AI ---------- */

  /** Coba satu rencana di salinan taman: [[waktu potong, tali], ...]. Tali yang belum terikat ditunggu. */
  function rehearse(plan) {
    const copy = { ...s, taken: s.taken.slice(), ropes: s.ropes.map(r => ({ ...r })) };
    const from = s.time;
    let next = 0;
    while (!copy.result && copy.time < from + 9) {
      if (next < plan.length && copy.time >= plan[next][0] && cut(copy, plan[next][1])) next++;
      step(copy, 1 / 180);
    }
    return copy.result === 'bloom' ? 1 + copy.taken.filter(Boolean).length : 0;
  }

  // Membayangkan beberapa rencana tiap langkah. Yang terbaik dijalankan, dengan waktu potong yang meleset sesuai tingkatnya.
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    if (brain.s !== s) brain = { s, plan: null, stars: 0, wait: 0.7 + (1 - ai.skill) * (3 + ai.rand() * 3), rash: ai.rand() < (1 - ai.skill) * 0.75 };
    if (s.result) return;
    const left = [];
    s.ropes.forEach((rope, i) => { if (rope.state !== 'cut') left.push(i); });
    if (!left.length) return;
    const started = left.length < s.ropes.length;
    const wanted = ai.level === 'hard' ? 3 : ai.level === 'medium' ? 2 : 1;
    if (brain.stars < wanted) {
      for (let n = ai.level === 'hard' ? 4 : 2; n > 0; n--) {
        const order = left.slice().sort((a, b) => a - b);
        if (order.length > 1 && ai.rand() < 0.4) order.push(order.shift());
        let time = s.time + brain.wait * (started ? 0 : 1) + (ai.rand() < 0.3 ? 0 : ai.rand() * 1.8);
        const plan = order.map((rope, i) => [time += i ? 0.2 + ai.rand() * 2.1 : 0, rope]);
        const stars = brain.rash ? wanted : rehearse(plan); // kadang memotong tanpa membayangkan dulu
        if (stars > brain.stars || !brain.plan) Object.assign(brain, { plan, stars });
      }
    }
    brain.wait -= dt;
    if (!brain.plan || (brain.wait > 0 && !started)) return;
    // Belum ada rencana yang sampai ke bunga: pikir lagi sebentar selama embun masih diam.
    if (!brain.stars && !started && brain.wait > -3) return;
    const [time, rope] = brain.plan[0];
    if (brain.slip === undefined) brain.slip = (ai.rand() + ai.rand() - 0.7) * (1 - ai.skill) * 0.5;
    if (s.time < time + brain.slip || s.ropes[rope].state !== 'tied') return;
    snip(rope);
    // Sesudah memotong, sisa rencana dinilai ulang dari keadaan sebenarnya.
    const plan = brain.plan.slice(1);
    Object.assign(brain, { plan: plan.length ? plan : null, slip: undefined, stars: plan.length ? rehearse(plan) : 0 });
  });

  shell.ready();
  shell.loop(update, render);
})();
