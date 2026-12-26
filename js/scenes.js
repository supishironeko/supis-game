/* Gambar kabinet tiap game: adegan di layar dan susunan tombol di panelnya.
   Dipakai beranda (js/main.js) dan halaman masuk (js/login-page.js). */
(function () {
  'use strict';

  const Supis = window.Supis;

  /* ---------- Ilustrasi layar ----------
     Kanvas gambar 200x150. Latar digambar lebih lebar (x -120 sampai 320) supaya layar kabinet
     yang lebar tetap terisi. Elemen .mv bergerak sedikit saat kabinet disorot (css/homepage.css). */

  const WIDE = 'x="-120" y="-75" width="440" height="300"';

  function svg(content, viewBox) {
    return '<svg viewBox="' + (viewBox || '0 0 200 150') + '" aria-hidden="true" focusable="false">' + content + '</svg>';
  }

  /** Ulangi potongan gambar untuk tiap [x, y]. */
  function at(points, draw) {
    return points.map(([x, y]) => '<g transform="translate(' + x + ' ' + y + ')">' + draw + '</g>').join('');
  }

  function snakeScene() {
    return (
      '<defs><pattern id="sc-snake" width="50" height="50" patternUnits="userSpaceOnUse">' +
      '<path d="M0 0h25v25H0zM25 25h25v25H25z" fill="var(--surface)" opacity=".65"/></pattern></defs>' +
      '<rect ' + WIDE + ' fill="var(--game-tint)"/><rect ' + WIDE + ' fill="url(#sc-snake)"/>' +
      '<circle cx="162.500" cy="37.500" r="9" fill="var(--coral)"/><path d="M162 29q1-6 7-7" fill="none" stroke="var(--game-deep)" stroke-width="3" stroke-linecap="round"/>' +
      '<g fill="none" stroke="var(--game-deep)" stroke-width="19" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M37.500 62.500v50h50v-75"/></g>' +
      '<g class="mv"><path d="M87.500 37.500h25" stroke="var(--game-deep)" stroke-width="19" stroke-linecap="round"/>' +
      '<circle cx="112.500" cy="37.500" r="12.500" fill="var(--game-deep)"/>' +
      '<circle cx="115.500" cy="32.500" r="3" fill="var(--surface)"/><circle cx="115.500" cy="42.500" r="3" fill="var(--surface)"/></g>'
    );
  }

  function ticTacToeScene() {
    const x = '<path d="m-10-10 20 20m0-20-20 20" stroke="var(--game-deep)" stroke-width="7" stroke-linecap="round"/>';
    const o = '<circle r="11" fill="none" stroke="var(--ink)" stroke-width="7"/>';
    return (
      '<rect ' + WIDE + ' fill="var(--game-tint)"/>' +
      '<path d="M79 12v126M121 12v126M37 54h126M37 96h126" stroke="var(--game)" stroke-width="5" stroke-linecap="round"/>' +
      at([[58, 33], [100, 75], [142, 33]], x) +
      at([[100, 33], [142, 75]], o) +
      '<g transform="translate(58 117)"><g class="mv">' + x + '</g></g>'
    );
  }

  function shooterScene() {
    const drone = (color) =>
      '<path d="M0-9 15-3 9 8H-9l-6-11z" fill="' + color + '"/><path d="M-15-3-21 6M15-3l6 9" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cy="0" r="3.500" fill="var(--carpet-deep)"/>';
    const stars = [[-90, 30], [-60, 100], [-30, 60], [14, 74], [40, 120], [66, 92], [158, 86], [182, 128], [140, 12], [22, 12], [230, 40], [262, 96], [296, 66]];
    return (
      '<rect ' + WIDE + ' fill="var(--carpet)"/>' +
      at(stars, '<rect width="2.500" height="2.500" fill="var(--aqua)" opacity=".8"/>') +
      at([[48, 26], [100, 26], [152, 26]], drone('var(--coral)')) +
      at([[74, 54], [126, 54]], drone('var(--aqua)')) +
      '<path class="mv" d="M100 82v13" stroke="var(--coin)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="m100 102 8 18 18 12v6H74v-6l18-12z" fill="var(--surface)"/><path d="m100 112 5 13H95z" fill="var(--game)"/>' +
      '<path d="M88 138h7v6h-7zM105 138h7v6h-7z" fill="var(--coin)"/>'
    );
  }

  function flappyScene() {
    // Tiang kertas bergaris dan burung layang-layang, sama seperti di gamenya (js/games/flappy-bird.js).
    const pole = (x, tip, dir) => {
      let stripes = '';
      for (let y = 26; y < 110; y += 28) stripes += '<path d="M0 ' + y + 'h30v14H0z" fill="var(--coral)"/>';
      return (
        '<g transform="translate(' + x + ' ' + tip + ') scale(1 ' + dir + ')"><path d="M0 7q0-7 7-7h16q7 0 7 7v113H0z" fill="var(--surface)"/>' + stripes +
        '<path d="M0 11V7q0-7 7-7h16q7 0 7 7v4z" fill="var(--coral)"/><path d="M0 120V7q0-7 7-7h16q7 0 7 7v113" fill="none" stroke="var(--ink)" stroke-width="2.500"/></g>'
      );
    };
    const gap = (x, top, bottom) => pole(x, top, -1) + pole(x, bottom, 1);
    return (
      '<rect ' + WIDE + ' fill="var(--game)"/><rect x="-120" y="70" width="440" height="160" fill="var(--surface)" opacity=".28"/>' +
      '<path d="M-120 128q40-36 80-14t80-10 80 12 80-14 120 26v40h-440z" fill="var(--game-deep)" opacity=".55"/>' +
      gap(-50, 50, 118) + gap(26, 30, 100) + gap(144, 50, 118) + gap(236, 30, 96) +
      '<path d="M-120 137h440v88h-440z" fill="var(--carpet)"/><path d="M-120 138h440" stroke="var(--aqua)" stroke-width="4"/>' +
      '<g transform="translate(100 72)"><g class="mv"><path d="m-12-4-23-7 12 11-12 8 23-3z" fill="var(--ink)"/><path d="m17-7 12 6-11 3z" fill="var(--coin)"/>' +
      '<path d="M20-2C16-17-4-17-15-3l-5 4C-8 17 14 15 20-2z" fill="var(--ink)"/><path d="M19 1C8 5-8 5-19 1-8 16 13 14 19 1z" fill="var(--surface)"/>' +
      '<path d="M20-3C14-1 10 1 8 5c5 4 11 0 12-8z" fill="var(--coral)"/><circle cx="11" cy="-5" r="3.600" fill="var(--surface)"/><circle cx="12" cy="-5" r="1.800" fill="var(--ink)"/>' +
      '<path d="M9-1C5-11-9-23-23-25-19-13-13-3-4 2z" fill="var(--game-deep)"/></g></g>'
    );
  }

  function sudokuScene() {
    // Sebagian papan yang diperbesar. Tiap kotak 25x25, kuncinya 'kolom,baris'.
    const digits = { '0,-3': 4, '5,-3': 9, '2,-2': 7, '7,-2': 5, '1,7': 9, '4,7': 3, '6,8': 2, '3,8': 6, '1,0': 5, '4,0': 2, '6,0': 9, '0,1': 7, '3,1': 4, '7,1': 3, '2,2': 1, '5,2': 6, '6,2': 8, '0,3': 3, '1,4': 2, '3,4': 5, '6,4': 4, '2,5': 8, '5,5': 1, '7,5': 6, '0,-1': 8, '3,-1': 1, '1,6': 1, '5,6': 7, '-2,0': 6, '-3,1': 8, '-1,3': 4, '9,0': 1, '8,2': 7, '9,4': 8 };
    const text = Object.entries(digits)
      .map(([cell, digit]) => {
        const [col, row] = cell.split(',');
        return '<text x="' + (col * 25 + 12.5) + '" y="' + (row * 25 + 18.5) + '">' + digit + '</text>';
      })
      .join('');
    return (
      '<defs><pattern id="sc-sudoku" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0v25" fill="none" stroke="var(--line)" stroke-width="1.500"/></pattern>' +
      '<pattern id="sc-sudoku-box" width="75" height="75" patternUnits="userSpaceOnUse"><path d="M75 0H0v75" fill="none" stroke="var(--ink)" stroke-width="4"/></pattern></defs>' +
      '<rect ' + WIDE + ' fill="var(--surface)"/>' +
      '<path d="M-120 75h440v25h-440zM100-75h25v300h-25z" fill="var(--game-tint)"/>' +
      '<rect ' + WIDE + ' fill="url(#sc-sudoku)"/><rect ' + WIDE + ' fill="url(#sc-sudoku-box)"/>' +
      '<rect x="100" y="75" width="25" height="25" fill="var(--game)"/>' +
      '<g font-size="17" font-weight="500" text-anchor="middle" fill="var(--ink)">' + text + '</g>' +
      '<text class="mv" x="112.500" y="93.500" font-size="17" font-weight="700" text-anchor="middle" fill="var(--game-on)">7</text>'
    );
  }

  function blockScene() {
    // Papan 8x8 dan ubin tegel seperti di js/games/block-puzzle.js. Baris keenam kurang tiga kotak, dan balok biru sedang dibawa ke sana.
    const SIZE = 17;
    // Warna ubin meminjam warna game lain dari tokens.css lewat data-game.
    const tile = (from) =>
      '<g data-game="' + from + '"><rect x=".5" y=".5" width="16" height="16" rx="2.500" fill="var(--game)"/><path d="M8.500 3.500 10 7l3.500 1.500L10 10l-1.500 3.500L7 10 3.500 8.500 7 7z" fill="var(--game-deep)" opacity=".55"/>' +
      '<path d="M2 11.500V4q0-2 2-2h8" fill="none" stroke="var(--surface)" stroke-width="1.500" stroke-linecap="round" opacity=".6"/><path d="M1 14.500h15v0q0 2-2.500 2h-10Q1 16.500 1 14.500z" fill="var(--game-deep)" opacity=".7"/></g>';
    const glaze = { o: 'block-puzzle', b: 'space-shooter', t: 'endless-runner', p: 'sudoku', r: 'tictactoe', l: 'mini-racing' };
    const rows = ['........', '.tt.....', '.t....pp', '......pp', 'r.......', 'rot...bb', 'roo..lll', 'poott.l.'];
    const board = rows.map((row, y) => [...row].map((key, x) => at([[x * SIZE, y * SIZE]], glaze[key] ? tile(glaze[key]) : '<rect x="1" y="1" width="15" height="15" rx="2.500" fill="var(--game)" opacity=".3"/>')).join('')).join('');
    const piece = [0, 1, 2].map((x) => [x * SIZE, 0]);
    return (
      '<defs><pattern id="sc-block" width="26" height="26" patternUnits="userSpaceOnUse"><path d="m13 6 7 7-7 7-7-7z" fill="var(--game-deep)" opacity=".22"/></pattern></defs>' +
      '<rect ' + WIDE + ' fill="var(--game)"/><rect ' + WIDE + ' fill="url(#sc-block)"/>' +
      '<rect x="26" y="2" width="148" height="148" rx="8" fill="var(--game-on)"/><rect x="28.500" y="3.500" width="143" height="143" rx="6" fill="var(--game-tint)"/>' +
      '<g transform="translate(32 7)">' + board +
      '<g transform="translate(51 85)">' + at(piece, '<rect x="1.500" y="1.500" width="14" height="14" rx="2.500" fill="none" stroke="var(--game-deep)" stroke-width="2"/>') + '</g>' +
      '<g transform="translate(51 85)"><g class="mv"><g transform="translate(-3 5)" opacity=".3">' + at(piece, '<rect width="17" height="17" rx="2.500" fill="var(--game-on)"/>') + '</g>' + at(piece, tile(glaze.b)) + '</g></g></g>'
    );
  }

  function racingScene() {
    // Jalan pesisir tiga jalur dan mobil hijau, bentuknya sama dengan di js/games/mini-racing.js. Nitronya sedang menyala.
    const wheel = '<circle r="11" fill="var(--ink)"/><circle r="5.500" fill="var(--line)"/><circle r="2" fill="var(--ink-soft)"/>';
    const cone = '<path d="M-4-26h8l6 22h-20z" fill="var(--coral)"/><path d="M-6.200-18H6.200L8-11H-8z" fill="var(--surface)"/><path d="M-14-5h28v5h-28z" fill="var(--coral)"/>';
    const palm = '<path d="M-4 0q3-40 12-78l5 1Q6-38 5 0z" fill="var(--game-deep)"/><path d="M10-78q-16-22-36-14 18 0 36 14zq20-22 36-6-18-6-36 6zq-26-6-36 16 16-14 36-16zq26-2 32 22-12-18-32-22zq-2-26 12-32-6 14-12 32z" fill="var(--game-deep)"/>';
    return (
      '<rect ' + WIDE + ' fill="var(--aqua)" /><rect ' + WIDE + ' fill="var(--surface)" opacity=".35"/><circle cx="146" cy="24" r="13" fill="var(--coin)"/>' +
      '<g transform="translate(48 0)"><path d="M-170 70h50q70-6 106-40 6-8 14-8t14 8q36 34 106 40l60-22 140 22v10h-490z" fill="var(--ink-soft)" opacity=".5"/><path d="M-20 36q8-14 20-14t20 14l-9 6-6-6-6 7-6-7-5 5z" fill="var(--surface)" opacity=".7"/></g>' +
      '<path d="M-120 62h440v20h-440z" fill="var(--carpet)" opacity=".55"/>' +
      '<path d="M-120 82q30-22 70-12t70-6 72 8 74-14 68 10 86-4v26h-440z" fill="var(--game)"/><path d="M-40 82q30-10 60-8M60 84q40-14 80-12M170 84q30-12 60-10" fill="none" stroke="var(--game-deep)" stroke-width="1.500" opacity=".5"/>' +
      at([[-70, 86], [176, 86], [282, 86]], '<g transform="scale(.5)">' + palm + '</g>') +
      '<path d="M-120 86h440v140h-440z" fill="var(--ink-soft)"/><path d="M-120 88h440" stroke="var(--surface)" stroke-width="5"/><path d="M-120 88h440" stroke="var(--ink)" stroke-width="5" stroke-dasharray="14 14"/>' +
      '<path d="M-120 106h440" stroke="var(--surface)" stroke-width="2.500" stroke-dasharray="18 14"/><path d="M-120 133h440" stroke="var(--surface)" stroke-width="3" stroke-dasharray="24 18"/>' +
      '<g transform="translate(170 126) scale(.8)">' + cone + '</g><g transform="translate(-58 104) scale(.6)">' + cone + '</g><g transform="translate(262 104) scale(.6)">' + cone + '</g>' +
      '<path d="M-10 98h26M-26 108h30M-8 120h18" stroke="var(--surface)" stroke-width="2.500" stroke-linecap="round" opacity=".7"/>' +
      '<ellipse cx="92" cy="127" rx="50" ry="4" fill="var(--ink)" opacity=".45"/>' +
      '<g transform="translate(92 127) scale(.95)"><g class="mv"><path d="M-50-19-82-13l32 6z" fill="var(--coral)"/><path d="m-50-16-17 3 17 3z" fill="var(--coin)"/>' +
      '<path d="M-57-43h20l-2 5h-17zM-50-38h5l4 7h-6z" fill="var(--ink)"/>' +
      '<path d="M-50-12l-1-14q1-4 6-5l14-2 12-12q3-3 8-3H9q5 0 9 3l13 12 14 4q6 2 6 9l-1 8q0 3-4 3h-92q-4 0-4-3z" fill="var(--game)" stroke="var(--ink)" stroke-width="2.500" stroke-linejoin="round"/>' +
      '<path d="M-50.500-18H50l-.5 6q0 3-4 3h-92q-4 0-4-3z" fill="var(--game-deep)" opacity=".5"/><path d="M-4-33H8L3-9H-9z" fill="var(--surface)"/>' +
      '<path d="m-25-33 9-9.500q2-1.500 5-1.500h8v11zM1-33v-11h8q3 0 5 1.500L24.500-33z" fill="var(--carpet)"/><path d="m42-28.500 7 3 1.500 5.500L41-22z" fill="var(--coin)"/>' +
      at([[-30, -9], [31, -9]], wheel) + '</g></g>'
    );
  }

  function runnerScene() {
    // Raka si kurir di pasar kampung sore hari, dilihat dari belakang seperti di js/games/endless-runner.js.
    const stall = (dir, stripe) =>
      '<g transform="scale(' + dir + ' 1)"><path d="M-14-4h40v38h-40z" fill="var(--coin-deep)"/><path d="M-14-4h40v38h-40z" fill="var(--surface)" opacity=".55"/><path d="M-14 20h40v14h-40z" fill="var(--ink)" opacity=".22"/><path d="M-6 6h12v11H-6z" fill="var(--coin)"/>' +
      '<path d="M-18-16h42l8 17h-50z" fill="var(--surface)"/><path d="M-11-16h7l1 17h-8zM4-16h7l4 17H7zM18-16h6l8 17h-9z" fill="' + stripe + '"/></g>';
    const coin = '<ellipse rx="5" ry="6" fill="var(--coin)" stroke="var(--coin-deep)" stroke-width="1.500"/>';
    const flags = [[-92, 12], [-72, 17], [-52, 21], [-32, 25], [-12, 28], [8, 30], [28, 32], [48, 33], [68, 34], [88, 34.5], [108, 34.5], [128, 34], [148, 33], [168, 32], [188, 30], [208, 28], [228, 25], [248, 21], [268, 17], [288, 12]];
    const tints = ['var(--coral)', 'var(--coin)', 'var(--aqua)', 'var(--surface)'];
    return (
      '<rect ' + WIDE + ' fill="var(--carpet)"/><path d="M-120 22h440v60h-440z" fill="var(--game-deep)"/><path d="M-120 42h440v40h-440z" fill="var(--coin)" opacity=".75"/><circle cx="100" cy="52" r="13" fill="var(--surface)" opacity=".85"/>' +
      '<path d="M-120 62q60-16 110-6t70 0 80-2 80 2 100 4v20h-440z" fill="var(--game-deep)"/>' +
      '<path d="M-120 60h440v180h-440z" fill="var(--coin-deep)"/><path d="M-120 60h440v180h-440z" fill="var(--surface)" opacity=".6"/>' +
      '<path d="M91 58h18l118 172H-27z" fill="var(--surface)"/><path d="M92 58h16l102 172H-10z" fill="var(--game)"/><path d="M93 58h14l94 172H-1z" fill="var(--ink-soft)"/>' +
      '<path d="M97.700 58 66 230M102.300 58 134 230" stroke="var(--surface)" stroke-width="2" stroke-dasharray="14 9"/>' +
      '<g transform="translate(76 52) scale(.42)">' + stall(1, 'var(--coin)') + '</g><g transform="translate(124 52) scale(.42)">' + stall(-1, 'var(--coral)') + '</g>' +
      '<g transform="translate(55 60) scale(.8)">' + stall(1, 'var(--coral)') + '</g><g transform="translate(145 60) scale(.8)">' + stall(-1, 'var(--game)') + '</g>' +
      '<g transform="translate(12 74) scale(1.5)">' + stall(1, 'var(--game)') + '</g><g transform="translate(188 74) scale(1.5)">' + stall(-1, 'var(--coral)') + '</g>' +
      '<path d="M-60 100v140M260 100v140M-120 8q110 27 220 27T320 8" fill="none" stroke="var(--ink)" stroke-width="1.500"/>' +
      flags.map(([x, y], index) => '<path d="M' + (x - 5) + ' ' + y + 'h10l-5 9z" fill="' + tints[index % 4] + '"/>').join('') +
      '<g transform="translate(88 76) scale(.5)">' + coin + '</g><g transform="translate(80 91) scale(.75)">' + coin + '</g><g transform="translate(68 113) scale(1.05)">' + coin + '</g>' +
      '<g transform="translate(114 80) scale(.5)"><path d="M-14-22h28V0h-28z" fill="var(--coral)" stroke="var(--ink)" stroke-width="2"/><path d="M-17-34h34v7h-34z" fill="var(--surface)" stroke="var(--ink)" stroke-width="2"/><path d="M-12-27v6M12-27v6" stroke="var(--ink)" stroke-width="2"/><circle cx="-9" cy="1" r="4" fill="var(--ink)"/><circle cx="9" cy="1" r="4" fill="var(--ink)"/></g>' +
      '<ellipse cx="100" cy="143" rx="15" ry="3.500" fill="var(--ink)" opacity=".4"/>' +
      '<g transform="translate(100 142) scale(.84)"><g class="mv"><path d="M-5-24-6-3M5-24l4 9-3 7" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M-10-1h7M3-6h7" stroke="var(--coral)" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="m-10-46-5 11 4 8M10-46l6 9-1 7" fill="none" stroke="var(--surface)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M-9-50H9v27H-9z" fill="var(--ink)"/><rect x="-12" y="-52" width="24" height="24" rx="4" fill="var(--game)" stroke="var(--ink)" stroke-width="2"/><path d="M0-51v22M-11-41h22" stroke="var(--surface)" stroke-width="4"/><path d="M3-37h6v5H3z" fill="var(--coral)"/>' +
      '<path d="M0-71q4 1 19 15-19 8-38 0Q-4-70 0-71z" fill="var(--coin)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/><path d="M-9-62q9 4 18 0" fill="none" stroke="var(--coral)" stroke-width="2.500"/></g></g>'
    );
  }

  function fruitScene() {
    // Peti buah di bawah tenda pasar dan burung biru pembawa buah, sama seperti di js/games/fruit-merge.js.
    // Rambutan di paruhnya tepat di atas rambutan yang sama.
    const shine = (r) => '<path d="M' + -r * 0.6 + ' ' + -r * 0.2 + 'q' + r * 0.1 + ' ' + -r * 0.4 + ' ' + r * 0.5 + ' ' + -r * 0.5 + '" fill="none" stroke="var(--surface)" stroke-width="' + r * 0.16 + '" stroke-linecap="round" opacity=".75"/>';
    const spikes = Array.from({ length: 14 }, (_, i) => '<path d="M-2.500-10h5L0-15z" transform="rotate(' + i * 25.7 + ')"/>').join('');
    const rambutan = '<g fill="var(--bad)" stroke="var(--ink)" stroke-width="1">' + spikes + '</g><circle r="11" fill="var(--coral)"/>' + shine(11);
    const melon =
      '<g data-game="snake"><circle r="30" fill="var(--game)"/><path d="M-9-28.500q-9 28 0 57M9-28.500q9 28 0 57M-24-18q-6 18 0 36M24-18q6 18 0 36" fill="none" stroke="var(--game-deep)" stroke-width="7"/><circle r="30" fill="none" stroke="var(--ink)" stroke-width="2.500"/></g>' + shine(30);
    const mango = '<circle r="24" fill="var(--coin)"/><path d="M4-23.500a24 24 0 0 1 0 47q14-22 0-47z" fill="var(--coral)"/><circle r="24" fill="none" stroke="var(--ink)" stroke-width="2.500"/><path d="M0-23q4-10 14-9-2 9-14 9z" fill="var(--ok)" stroke="var(--ink)" stroke-width="1.500"/>' + shine(24);
    const orange = '<g data-game="block-puzzle"><circle r="13.500" fill="var(--game)" stroke="var(--ink)" stroke-width="2"/><path d="M0-13q1-6 8-5-1 5-8 5z" fill="var(--ok)"/></g>' + shine(13.5);
    const mangosteen = '<g data-game="sudoku"><circle r="12" fill="var(--game-deep)" stroke="var(--ink)" stroke-width="2"/><path d="M-9-8q4-5 9-1 5-4 9 1-4 5-9 2-5 3-9-2z" fill="var(--ok)"/></g>' + shine(12);
    const grape = '<g data-game="space-shooter"><circle r="8.500" fill="var(--game-deep)" stroke="var(--ink)" stroke-width="2"/></g>' + shine(8.5);
    const post = '<path d="M-7 0q0-5 5-5h4q5 0 5 5v180H-7z" fill="var(--coin-deep)" stroke="var(--ink)" stroke-width="2.500"/><circle cy="10" r="2" fill="var(--ink)"/>';
    return (
      '<defs><pattern id="sc-fruit" width="44" height="100" patternUnits="userSpaceOnUse" x="-10"><path d="M0 0h22v90q0 10-11 10T0 90z" fill="var(--game)"/><path d="M22 0h22v90q0 10-11 10t-11-10z" fill="var(--surface)"/></pattern></defs>' +
      '<rect ' + WIDE + ' fill="var(--game-tint)"/><path d="M-120 96q10-26 34-22 14-20 36-6 24-8 34 14h232q8-22 32-16 14-16 36-4 26-4 36 20v150h-440z" fill="var(--game)" opacity=".35"/>' +
      '<rect x="27" y="50" width="146" height="180" fill="var(--coin-deep)"/><rect x="27" y="50" width="146" height="180" fill="var(--surface)" opacity=".68"/>' +
      '<path d="M27 72h146M27 98h146M27 124h146" stroke="var(--coin-deep)" stroke-width="1.500" opacity=".6"/><path d="M34 56h132" stroke="var(--game)" stroke-width="2" stroke-dasharray="6 4"/>' +
      '<g transform="translate(-120 -84)"><rect width="440" height="100" fill="url(#sc-fruit)"/></g>' +
      '<path d="M98 54v16" stroke="var(--game-deep)" stroke-width="2.500" stroke-dasharray="1 5" stroke-linecap="round"/>' +
      at([[64, 108]], melon) + at([[118, 114]], mango) + at([[154, 126]], mangosteen) + at([[152, 97]], orange) + at([[43, 74]], grape) + at([[98, 84]], rambutan) +
      '<g transform="translate(98 40)"><g class="mv">' + rambutan + '</g></g>' +
      '<g transform="translate(98 20)" stroke="var(--ink)" stroke-width="1.500" stroke-linejoin="round"><path d="M-3 7v5M4 7v5" stroke-width="2.500"/><path d="m-12 1-12-3 5 5-4 4 12 0z" fill="var(--aqua)"/><path d="m14-3 9 3-9 4z" fill="var(--coin)"/>' +
      '<g data-game="flappy-bird"><path d="M16-1C15-10 4-11-1-7-6-4-13-2-14 3-13 11 3 12 10 8c4-2 6-5 6-9z" fill="var(--game)"/><path d="M0 0c-2-9-10-14-19-14 1 9 6 16 14 18z" fill="var(--game-deep)"/></g><circle cx="10" cy="-3" r="2.200" fill="var(--ink)" stroke="none"/></g>' +
      '<g transform="translate(-120 138)"><path d="M147-1h146v90H147z" fill="var(--coin-deep)" stroke="var(--ink)" stroke-width="2.500"/></g>' +
      at([[27, 44], [173, 44]], post)
    );
  }

  function towerScene() {
    // Menara isometrik dan lantai yang tergantung di tali derek, sama seperti di js/games/tower-stack.js.
    const W = 36;
    const D = 19;
    const H = 14;
    const slope = (D / W).toFixed(3);
    const windows = (light) => [5, 16, 27].map((x) => '<path d="M' + x + ' 3.500h6v7h-6z" fill="' + light + '"/>').join('');
    /** Satu lantai, titik nolnya di tengah atap. */
    const floor = (wall, roof) =>
      '<path d="M' + -W + ' 0 0 ' + D + 'v' + H + 'L' + -W + ' ' + H + 'z" fill="' + wall + '"/><path d="M' + W + ' 0 0 ' + D + 'v' + H + 'L' + W + ' ' + H + 'z" fill="' + wall + '"/>' +
      '<path d="M' + W + ' 0 0 ' + D + 'v' + H + 'L' + W + ' ' + H + 'z" fill="var(--ink)" opacity=".24"/>' +
      '<g transform="matrix(1 ' + slope + ' 0 1 ' + -W + ' 0)">' + windows('var(--carpet)') + '</g><g transform="matrix(1 -' + slope + ' 0 1 0 ' + D + ')">' + windows('var(--coin)') + '</g>' +
      '<path d="M0 ' + -D + 'L' + W + ' 0 0 ' + D + ' ' + -W + ' 0z" fill="' + roof + '"/><path d="M' + -W + ' 0 0 ' + D + 'v' + H + 'M0 ' + D + 'L' + W + ' 0" fill="none" stroke="var(--ink)" stroke-width="1" opacity=".35"/>' +
      '<path d="M0 ' + -D + 'L' + W + ' 0v' + H + 'L0 ' + (D + H) + ' ' + -W + ' ' + H + 'V0z" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>';
    const walls = ['var(--game-tint)', 'var(--coral)', 'var(--surface)', 'var(--coin)', 'var(--aqua)', 'var(--game-tint)', 'var(--coral)', 'var(--surface)'];
    const tower = walls.map((wall, i) => '<g transform="translate(100 ' + (188 - i * H) + ')">' + floor(wall, 'var(--game)') + '</g>').join('');
    const cloud = '<path d="M-22 6a7 7 0 0 1 3-13q2-9 12-8 5-7 13-2 8 0 8 8 8 1 7 8 0 7-7 7z" fill="var(--surface)"/>';
    const house = '<path d="M-13 0h26v14h-26z" fill="var(--surface)"/><path d="M-17 1 0-11 17 1z" fill="var(--coral)"/><path d="M-3 5h6v9h-6z" fill="var(--carpet)"/>';
    return (
      '<g data-game="flappy-bird"><rect ' + WIDE + ' fill="var(--game)"/><rect ' + WIDE + ' fill="var(--surface)" opacity=".45"/></g>' +
      '<path d="M-120 128l54-30 30 16 26-58q5-6 10 0l30 62h180l32-50 24 32 56-18v160h-440z" fill="var(--game)" opacity=".55"/>' +
      '<g data-game="snake"><path d="M-120 124q50-22 110-8t110 0 110 2 110-8v130h-440z" fill="var(--game)"/><path d="M-120 140q70-12 150-2t150-4 140 6v100h-440z" fill="var(--game-deep)" opacity=".35"/></g>' +
      at([[36, 36], [-62, 58], [262, 50]], cloud) + '<g transform="translate(172 66) scale(.8)">' + cloud + '</g>' +
      at([[22, 128], [178, 124], [-52, 126], [258, 126]], house) + tower +
      '<g transform="translate(66 36)"><g class="mv"><path d="M0-14V-90" stroke="var(--ink)" stroke-width="2.500"/><path d="M0-14-36 0M0-14 36 0" stroke="var(--ink)" stroke-width="1.500"/><circle cy="-15" r="4" fill="var(--coin)" stroke="var(--ink)" stroke-width="2"/>' + floor('var(--coin)', 'var(--game)') + '<path d="M0-15-36 0M0-15 36 0M0-15V19" stroke="var(--ink)" stroke-width="1.500"/></g></g>'
    );
  }

  // Layar kabinet baru. Semua bentuk digambar langsung di SVG, tanpa gambar eksternal.
  const glint = '<path d="M-5 0Q0-1 0-6Q1 0 5 0Q0 1 0 6Q-1 0-5 0" fill="#fff9c7"/>';

  function orbitScene() {
    const paints = ['#ff557c', '#3de8dd', '#ffd053', '#bb8aff'];
    const ball = (n) =>
      '<circle r="10" fill="' + paints[n] + '" stroke="#160d46" stroke-width="1.8"/>' +
      '<path d="M-8 3Q0 9 8-1Q7 9 0 9Q-7 9-8 3" fill="#190857" opacity=".35"/>' +
      '<ellipse cx="-3" cy="-4" rx="4" ry="2.4" fill="white" opacity=".8"/>';
    const balls = [2, 2, 0, 1, 1, 3, 0, 0, 2, 1, 3, 3, 1, 2, 2, 0].map((color, i) => {
      const angle = 2.86 + i * .225;
      return at([[100 + 88 * Math.cos(angle), 79 + 58 * Math.sin(angle)]], ball(color));
    }).join('');
    return `
      <rect ${WIDE} fill="#170f41"/>
      <path d="M-120 142Q38-11 149 41T320-38V-75H-120" fill="#30216d"/>
      <path d="M-120 181Q40 60 200 95T320 36V225H-120" fill="#24165d"/>
      <g fill="#a57afb" opacity=".7"><circle cx="-54" cy="43" r="27"/><ellipse cx="-54" cy="43" rx="43" ry="9" transform="rotate(-20 -54 43)" fill="none" stroke="#d0bcff" stroke-width="4"/><circle cx="272" cy="123" r="44"/></g>
      ${at([[-93,110],[-6,24],[24,125],[58,57],[128,130],[206,51],[238,111],[285,22],[27,4]],glint)}
      <ellipse cx="100" cy="79" rx="88" ry="58" fill="none" stroke="#5d458d" stroke-width="8"/>
      <ellipse cx="100" cy="79" rx="88" ry="58" fill="none" stroke="#b7a3ff" stroke-width="1.5" stroke-dasharray="4 4"/>
      ${balls}
      <g transform="translate(94 94) rotate(32)" stroke="#100e32" stroke-linejoin="round" stroke-width="2">
        <path d="M0 32-33 3-40-18 0-5 40-18 33 3Z" fill="#2fbfdd"/>
        <path d="M-39-16-18-1 0 22 18-1 39-16 0-3" fill="#90fff9"/>
        <path d="M-8-15-7-26 0-32 7-26 8-15M-7 14 0 35 7 14" fill="#ffdb76"/>
        <circle r="20" fill="#404cab"/><circle r="14" fill="#ffdb76"/>${ball(1)}
      </g>
      <g transform="translate(120 55)"><g class="mv">${ball(0)}</g></g>`;
  }

  function seaScene() {
    const fry = '<path d="M-10 0Q-4-9 5-3L11-6 10 0 11 6 5 3Q-4 9-10 0" fill="#ffdf59" stroke="#073653" stroke-width="1.5"/><circle cx="-5" cy="-1" r="1.6" fill="#073653"/>';
    const reef = '<path d="M0 10Q9-17 1-50M4-10Q-17-11-18-32M5-23Q24-24 23-41" stroke="#fa696e" stroke-width="9" stroke-linecap="round" fill="none"/>';
    return `
      <rect ${WIDE} fill="#056b94"/>
      <path d="M-120 16Q-30 28 55 11T226 19L320 2V-75H-120" fill="#29cbd4"/>
      <path d="M20-1H101L-10 151H-59ZM134 4H165L70 146H0ZM245 0H310L209 122H125Z" fill="#74fcf7" opacity=".18"/>
      <path d="M-120 68Q-65 55-5 98T132 114Q235 69 320 83V230H-120" fill="#07517c"/>
      ${at([[-60,132],[30,155],[196,150],[288,140]],reef)}
      <path d="M-120 109Q-55 101 26 138T172 137Q262 100 320 134V230H-120" fill="#072c54"/>
      <g fill="none" stroke="#a2ffff" stroke-width="2" opacity=".7">${at([[15,48],[140,26],[79,119],[250,68],[-29,81]],'<circle r="5"/><circle cx="6" cy="-11" r="2"/>')}</g>
      ${at([[149,72],[183,54],[178,94],[235,37],[-77,78]], fry)}
      <g class="mv">
        <g transform="translate(86 78) rotate(-8)" stroke="#0b2242" stroke-width="3" stroke-linejoin="round">
          <path d="M-26 0Q-66-37-61-7Q-69 39-26 0M-25-9Q-20-44 8-33L14-17" fill="#ff6740"/>
          <path d="M-37-6C-6-39 40-38 42-1C42 37-9 41-37 6Z" fill="#ff9632"/>
          <path d="M-23-13Q-14 0-23 14L-14 20Q-4 2-15-19M0-25Q11-10 4 13L14 10Q20-8 10-26" fill="#fff5c2" stroke="none"/>
          <path d="M-22 14Q13 39 36 10Q18 7-22 14" fill="#ffdfa2" stroke="none"/>
          <path d="M-2 2Q-37-6-20 14Q-11 19-2 2" fill="#ff6438"/>
          <circle cx="24" cy="-6" r="11" fill="white"/><circle cx="27" cy="-5" r="6" fill="#0b2242"/><circle cx="25" cy="-8" r="2.6" fill="white" stroke="none"/>
          <path d="M24 10Q29 16 36 9" stroke-linecap="round" fill="none"/>
        </g>
      </g>`;
  }

  function dewScene() {
    const star = '<path d="M0-11 4-4 12-3 6 3 7 11 0 7-7 11-6 3-12-3-4-4Z" fill="#ffce4c" stroke="#884d28" stroke-width="1.6"/>';
    const leaf = '<path d="M0 0Q-33-34-45-17Q-33 8 0 0M0 0Q25-34 40-27Q32 2 0 0" fill="#45cf8e" stroke="#10515e" stroke-width="2.5"/>';
    const petals = Array.from({ length: 8 }, (_, i) => '<ellipse cy="-17" rx="10" ry="14" transform="rotate(' + i * 45 + ')" fill="#ff7a92" stroke="#682957" stroke-width="2"/>').join('');
    return `
      <rect ${WIDE} fill="#96e6ee"/>
      <circle cx="51" cy="30" r="45" fill="#fff1ac"/>
      <path d="M-120 90Q-20 59 32 78Q83 32 160 72Q246 18 320 68V225H-120" fill="#e9ffec"/>
      <path d="M-120 19Q-29 107 10 94Q46 137 140 117Q202 91 224 63Q273 32 320 74V225H-120" fill="#63cbb2"/>
      <path d="M-120 87Q-43 86 2 116T141 137Q240 99 320 113V225H-120" fill="#216476"/>
      ${at([[-40,129],[25,145],[177,148],[269,111]], leaf)}
      <path d="M22-22 82 49 124-16" stroke="#563338" stroke-width="5" fill="none"/>
      <path d="M22-22 82 49 124-16" stroke="#f9ce75" stroke-width="2.8" stroke-dasharray="5 2" fill="none"/>
      ${at([[31,91],[145,49]], star)}
      <g transform="translate(107 132)">${petals}<circle r="14" fill="#ffdf60" stroke="#682957" stroke-width="2.5"/><path d="M-7-3v3 M7-3v3 M-3 4Q0 7 3 4" stroke="#472746" stroke-linecap="round" stroke-width="3" fill="none"/></g>
      <g class="mv"><g transform="translate(82 49)">
        <path d="M0-26C6-14 22-10 22 2A22 21 0 0 1-22 2C-22-10-6-14 0-26" fill="#48ccff" stroke="#213256" stroke-width="3"/>
        <path d="M-16 4Q0 17 18 4Q0 33-16 4" fill="#a8f5ff"/>
        <path d="M-8-2v4M8-2v4M-3 4Q0 8 3 4" fill="none" stroke="#213256" stroke-linecap="round" stroke-width="3.5"/>
        <ellipse cx="-10" cy="-9" rx="5" ry="3" transform="rotate(-30 -10 -9)" fill="#fff"/>
      </g></g>
      ${at([[51,58],[109,85],[175,80],[-22,54],[233,46]], glint)}`;
  }

  function prismaScene() {
    // Katedral kaca patri neon: bata kristal berkilau, bola energi, dan pelontar magenta-cyan.
    const row = (y, cols) =>
      cols.map((c, i) =>
        '<rect x="' + (22 + i * 32) + '" y="' + y + '" width="28" height="14" rx="3" fill="' + c + '" stroke="#0f0726" stroke-width="1.6"/>' +
        '<path d="M' + (25 + i * 32) + ' ' + (y + 3) + 'h22" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>'
      ).join('');
    return `
      <rect ${WIDE} fill="#0e0821"/>
      <path d="M-120 150 200-40H320V225H-120Z" fill="#1e0f42"/>
      <path d="M-120 120H320M-60-75-110 225M20-75-10 225M100-75V225M180-75 210 225M260-75 310 225" stroke="#ff4fd8" stroke-width="1" opacity=".2"/>
      ${row(16, ['#ff4fd8', '#3cf2ff', '#ffd147', '#3cf2ff', '#ff4fd8'])}
      ${row(34, ['#9f6bff', '#ff4fd8', '#ff6e4a', '#ff4fd8', '#9f6bff'])}
      ${row(52, ['#3cf2ff', '#ffd147', '#ff4fd8', '#ffd147', '#3cf2ff'])}
      <path d="M100 124 134 72" stroke="#3cf2ff" stroke-width="3" stroke-dasharray="5 5" opacity=".75"/>
      <g class="mv"><circle cx="136" cy="70" r="8" fill="#fff6d6" stroke="#3cf2ff" stroke-width="2.5"/><circle cx="134" cy="68" r="2.5" fill="#fff"/></g>
      <rect x="64" y="126" width="72" height="12" rx="6" fill="#ff4fd8" stroke="#0f0726" stroke-width="2"/>
      <rect x="74" y="129" width="52" height="4" rx="2" fill="#3cf2ff"/>
      ${at([[40, 88], [164, 96], [24, 114], [178, 36]], glint)}`;
  }

  function gemaScene() {
    // Peta rimba bioluminesens dengan jalur batu berliku, dua menara cahaya, dan kumbang bayangan.
    const tower = (x, y, top) =>
      '<g transform="translate(' + x + ' ' + y + ')">' +
      '<circle r="17" fill="#1e4a38" stroke="#081c14" stroke-width="2"/>' +
      '<path d="M-9 8-7-10H7L9 8Z" fill="#5b3e2b" stroke="#081c14" stroke-width="1.8"/>' +
      '<circle cy="-12" r="8" fill="' + top + '" stroke="#081c14" stroke-width="1.8"/>' +
      '<circle cx="-2" cy="-14" r="2.5" fill="#fff" opacity=".8"/></g>';
    const bug = (x, y) =>
      '<g transform="translate(' + x + ' ' + y + ')"><ellipse rx="9" ry="7" fill="#9c4aff" stroke="#081c14" stroke-width="1.8"/>' +
      '<circle cx="4" cy="-2" r="2" fill="#ffd94a"/><circle cx="4" cy="2" r="2" fill="#ffd94a"/></g>';
    return `
      <rect ${WIDE} fill="#0e261d"/>
      <circle cx="-40" cy="40" r="52" fill="#163b2d"/><circle cx="240" cy="110" r="64" fill="#163b2d"/>
      <path d="M-90 42H62Q84 42 84 64V94Q84 116 106 116H270" fill="none" stroke="#3c2f24" stroke-width="32" stroke-linecap="round"/>
      <path d="M-90 42H62Q84 42 84 64V94Q84 116 106 116H270" fill="none" stroke="#c8a878" stroke-width="24" stroke-linecap="round"/>
      <path d="M-90 42H62Q84 42 84 64V94Q84 116 106 116H270" fill="none" stroke="#e4cfa0" stroke-width="2" stroke-dasharray="8 8"/>
      ${tower(46, 94, '#3cf2c2')}
      ${tower(144, 62, '#ffb838')}
      <path d="M144 50 96 108" stroke="#ffe57a" stroke-width="3.5" stroke-linecap="round"/>
      <g class="mv">${bug(32, 42)}${bug(96, 114)}${bug(158, 116)}</g>
      <circle cx="192" cy="116" r="14" fill="#2ec27e" stroke="#081c14" stroke-width="2.5"/>
      <circle cx="192" cy="116" r="6" fill="#d9ffed"/>
      ${at([[18, 16], [116, 22], [182, 32], [16, 134], [248, 42]], glint)}`;
  }

  function pantulScene() {
    // Kuil batu pasir & pirus dengan monolit bernomor dan rentetan bola memantul.
    const block = (x, y, c, n) =>
      '<g transform="translate(' + x + ' ' + y + ')"><rect x="-15" y="-14" width="30" height="28" rx="4" fill="' + c + '" stroke="#133c55" stroke-width="2"/>' +
      '<text y="6" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">' + n + '</text></g>';
    return `
      <rect ${WIDE} fill="#f4e2bf"/>
      <path d="M-120 112Q30 90 120 116T320 100V225H-120Z" fill="#e6c68e"/>
      <path d="M-120 8H320M-120 142H320" stroke="#133c55" stroke-width="4"/>
      <path d="M100 132 152 68 84 36" fill="none" stroke="#133c55" stroke-width="2.5" stroke-dasharray="5 5"/>
      ${block(48, 40, '#d95d39', '12')}
      ${block(88, 40, '#2a9d8f', '8')}
      ${block(128, 40, '#e59029', '6')}
      ${block(158, 72, '#133c55', '15')}
      <polygon points="34,86 64,86 34,56" fill="#e59029" stroke="#133c55" stroke-width="2"/>
      <g class="mv"><circle cx="122" cy="105" r="7" fill="#24d4c6" stroke="#133c55" stroke-width="2"/>
      <circle cx="136" cy="88" r="7" fill="#24d4c6" stroke="#133c55" stroke-width="2"/>
      <circle cx="149" cy="71" r="7" fill="#ffd147" stroke="#133c55" stroke-width="2"/></g>
      <circle cx="100" cy="134" r="13" fill="#e59029" stroke="#133c55" stroke-width="2.5"/>
      <circle cx="100" cy="134" r="5" fill="#fff7dc"/>`;
  }

  function kartuScene() {
    // Meja kolase kertas krem dengan 6 kartu retro, dua kartu terbuka menampilkan simbol koi & lampion.
    const back = (x, y) =>
      '<g transform="translate(' + x + ' ' + y + ')"><rect x="-21" y="-27" width="42" height="54" rx="6" fill="#1d3557" stroke="#3c1518" stroke-width="2.2"/>' +
      '<rect x="-15" y="-21" width="30" height="42" rx="3" fill="none" stroke="#f4d35e" stroke-width="1.5" stroke-dasharray="4 3"/>' +
      '<circle r="6" fill="#d94c5b"/></g>';
    const front = (x, y, art) =>
      '<g transform="translate(' + x + ' ' + y + ')"><rect x="-21" y="-27" width="42" height="54" rx="6" fill="#fffaf0" stroke="#8f1d2b" stroke-width="2.4"/>' +
      art + '</g>';
    const lantern = '<ellipse cy="2" rx="11" ry="14" fill="#e63946" stroke="#3c1518" stroke-width="1.6"/><path d="M-6-12H6M-5 16H5M0-16v4" stroke="#f4d35e" stroke-width="2.5" stroke-linecap="round"/>';
    const starArt = '<path d="M0-13 4-4 14-3 6 4 8 14 0 8-8 14-6 4-14-3-4-4Z" fill="#f4a261" stroke="#3c1518" stroke-width="1.6"/>';
    return `
      <rect ${WIDE} fill="#faf0dc"/>
      <path d="M-120 0H320M-120 30H320M-120 60H320M-120 90H320M-120 120H320" stroke="#e2ceb0" stroke-width="1"/>
      ${back(46, 44)}
      ${front(100, 44, lantern)}
      ${back(154, 44)}
      ${back(46, 108)}
      ${back(100, 108)}
      <g class="mv">${front(154, 108, lantern)}</g>
      <g transform="translate(100 76)">${starArt}</g>
      ${at([[126, 26], [178, 84], [24, 78]], glint)}`;
  }

  function awanScene() {
    // Langit pastel-ke-senja dengan awan pijakan, jamur pegas, bintang langit, dan maskot Piko melompat.
    const pad = (x, y, c) =>
      '<g transform="translate(' + x + ' ' + y + ')"><rect x="-24" y="-6" width="48" height="12" rx="6" fill="' + c + '" stroke="#0e3a66" stroke-width="2"/></g>';
    const star = '<path d="M0-9 3-3 9-2 4 2 5 9 0 5-5 9-4 2-9-2-3-3Z" fill="#ffd64a" stroke="#7a4400" stroke-width="1.4"/>';
    return `
      <rect ${WIDE} fill="#5cb8ff"/>
      <rect x="-120" y="70" width="440" height="160" fill="#a8e2ff" opacity=".75"/>
      <circle cx="164" cy="28" r="22" fill="#fff4b8" opacity=".9"/>
      <path d="M-120 132Q-50 112 20 130T160 124T320 134V225H-120Z" fill="#ffffff" opacity=".85"/>
      ${pad(46, 118, '#ffffff')}
      ${pad(150, 92, '#7ef0b5')}
      ${pad(72, 58, '#ffffff')}
      ${pad(146, 36, '#ffd166')}
      ${at([[46, 86], [146, 18]], star)}
      <path d="M104 114Q106 88 100 68" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 5" stroke-linecap="round"/>
      <g class="mv"><g transform="translate(100 60)">
        <path d="M-16 6Q-18-16 0-18Q18-16 16 6Q16 16 0 16Q-16 16-16 6Z" fill="#ffffff" stroke="#0e3a66" stroke-width="2.5"/>
        <circle cx="-6" cy="-2" r="2.6" fill="#0e3a66"/><circle cx="6" cy="-2" r="2.6" fill="#0e3a66"/>
        <circle cx="-10" cy="3" r="3" fill="#ff8fab" opacity=".7"/><circle cx="10" cy="3" r="3" fill="#ff8fab" opacity=".7"/>
        <path d="M-3 4Q0 8 3 4" fill="none" stroke="#0e3a66" stroke-width="2" stroke-linecap="round"/>
      </g></g>
      ${at([[22, 34], [182, 66], [24, 138]], glint)}`;
  }

  function tambangScene() {
    return `
      <rect ${WIDE} fill="#1d130c"/>
      <path d="M-120 34H320V225H-120Z" fill="#2c1d13"/>
      <path d="M-120 34H320" stroke="#8a5a2b" stroke-width="6"/>
      <path d="M100 30L132 94" stroke="#d8a24a" stroke-width="3"/>
      <circle cx="100" cy="30" r="10" fill="#c78b30" stroke="#140c06" stroke-width="2"/>
      <polygon points="48,108 64,96 76,112 60,126 42,118" fill="#ffd147" stroke="#613a00" stroke-width="2"/>
      <polygon points="154,68 168,78 160,94 144,86" fill="#4ce3ff" stroke="#0d3d54" stroke-width="2"/>
      <circle cx="62" cy="70" r="13" fill="#6b5b52" stroke="#1e1612" stroke-width="2"/>
      <rect x="148" y="106" width="22" height="26" rx="3" fill="#d93829" stroke="#300a06" stroke-width="2"/>
      <g class="mv"><g transform="translate(132 96) rotate(-25)">
        <path d="M-10 0L-14 14L-4 18M10 0L14 14L4 18" fill="none" stroke="#ffd147" stroke-width="3.5" stroke-linecap="round"/>
        <circle cy="12" r="8" fill="#ffca28" stroke="#613a00" stroke-width="2"/>
      </g></g>
      ${at([[56, 108], [158, 78], [134, 110]], glint)}`;
  }

  function permataScene() {
    const colors = ['#ff4d6d', '#2ec4b6', '#4ea8de', '#ffd166', '#b565f7'];
    let grid = '';
    const map = [0, 1, 2, 3, 4, 2, 3, 0, 1, 2, 1, 0, 0, 0, 4, 4, 2, 1, 3, 2];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const x = 44 + c * 28, y = 26 + r * 30;
        const col = colors[map[r * 5 + c]];
        const inner = '<polygon points="0,-10 10,0 0,10 -10,0" fill="' + col + '" stroke="#0f1226" stroke-width="1.8"/><polygon points="0,-6 5,0 0,4 -5,0" fill="#fff" opacity=".45"/>';
        grid += '<g transform="translate(' + x + ' ' + y + ')">' + (r === 2 && c === 2 ? '<g class="mv">' + inner + '</g>' : inner) + '</g>';
      }
    }
    return `
      <rect ${WIDE} fill="#12162b"/>
      <rect x="24" y="10" width="152" height="130" rx="10" fill="#1e2445" stroke="#d9a441" stroke-width="3"/>
      ${grid}
      ${at([[72, 86], [100, 86], [128, 86]], glint)}`;
  }

  function sihirScene() {
    const cols = ['#ff5c8a', '#38e4ae', '#4cc9f0', '#ffd166', '#b57bff'];
    let bubs = '';
    const rows = [[0, 0, 1, 2, 2, 3, 4], [0, 1, 1, 2, 3, 3], [4, 2, 2, 3, 4, 1, 0]];
    rows.forEach((row, r) => {
      row.forEach((ci, c) => {
        const x = 34 + c * 22 + (r % 2 ? 11 : 0), y = 24 + r * 20;
        bubs += '<circle cx="' + x + '" cy="' + y + '" r="10.5" fill="' + cols[ci] + '" stroke="#0c1d2b" stroke-width="1.6"/>' +
                '<circle cx="' + (x - 3) + '" cy="' + (y - 3) + '" r="3" fill="#fff" opacity=".7"/>';
      });
    });
    return `
      <rect ${WIDE} fill="#102536"/>
      <path d="M-120 110Q40 70 140 105T320 90V225H-120Z" fill="#18384d"/>
      ${bubs}
      <path d="M100 132L144 76" stroke="#8ff7e8" stroke-width="2.5" stroke-dasharray="5 5"/>
      <g class="mv"><circle cx="130" cy="94" r="10.5" fill="#4cc9f0" stroke="#0c1d2b" stroke-width="1.8"/><circle cx="127" cy="91" r="3" fill="#fff" opacity=".75"/></g>
      <path d="M84 148Q82 126 100 126Q118 126 116 148Z" fill="#c98e32" stroke="#0c1d2b" stroke-width="2.2"/>
      ${at([[40, 96], [168, 84]], glint)}`;
  }

  function panahScene() {
    return `
      <rect ${WIDE} fill="#f7e4c6"/>
      <path d="M-120 116Q20 96 120 118T320 106V225H-120Z" fill="#d9b27c"/>
      <path d="M36 128Q18 96 36 64" fill="none" stroke="#7a3e1d" stroke-width="5" stroke-linecap="round"/>
      <path d="M36 64L30 96L36 128" fill="none" stroke="#fff7e6" stroke-width="1.8"/>
      <path d="M40 94Q102 44 156 76" fill="none" stroke="#b54426" stroke-width="2" stroke-dasharray="4 4"/>
      <g transform="translate(160 78)">
        <circle r="24" fill="#fff" stroke="#4a1d0b" stroke-width="2.5"/>
        <circle r="17" fill="#e04f3a"/>
        <circle r="10" fill="#fff"/>
        <circle r="5" fill="#ffd147"/>
      </g>
      <g class="mv"><g transform="translate(116 64) rotate(12)">
        <path d="M-22 0H18" stroke="#5c2c12" stroke-width="3" stroke-linecap="round"/>
        <polygon points="22,0 13,-5 13,5" fill="#d94426"/>
        <path d="M-22 0L-28-5M-22 0L-28 5" stroke="#fff" stroke-width="2.5"/>
      </g></g>
      ${at([[90, 32], [134, 40], [70, 50]], '<ellipse rx="5" ry="2.5" transform="rotate(-20)" fill="#d94426"/>')}`;
  }

  function kokiScene() {
    return `
      <rect ${WIDE} fill="#2d1911"/>
      <path d="M-120 96H320V225H-120Z" fill="#63361e"/>
      <path d="M-120 96H320" stroke="#f0a830" stroke-width="4"/>
      <circle cx="54" cy="54" r="20" fill="#ffd1a9" stroke="#1e0d06" stroke-width="2.2"/>
      <circle cx="48" cy="51" r="2.5" fill="#1e0d06"/><circle cx="60" cy="51" r="2.5" fill="#1e0d06"/>
      <path d="M48 60Q54 65 60 60" fill="none" stroke="#1e0d06" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="82" y="24" width="60" height="36" rx="8" fill="#fffaf0" stroke="#1e0d06" stroke-width="2"/>
      <circle cx="102" cy="42" r="9" fill="#f5e6c8" stroke="#8a5a2b" stroke-width="1.5"/>
      <path d="M118 48L134 32" stroke="#7a3210" stroke-width="5" stroke-linecap="round"/>
      <g class="mv"><g transform="translate(114 120)">
        <ellipse rx="32" ry="11" fill="#fffaf0" stroke="#1e0d06" stroke-width="2.2"/>
        <ellipse cy="-3" rx="18" ry="7" fill="#fff" stroke="#d4c3a3" stroke-width="1.5"/>
        <path d="M-16-4L12-12M-12 2L16-6" stroke="#b84214" stroke-width="5" stroke-linecap="round"/>
        <circle cx="-12" cy="2" r="4.5" fill="#ff3b30"/>
      </g></g>
      <circle cx="48" cy="18" r="6" fill="#ffd147"/><circle cx="100" cy="14" r="6" fill="#ffd147"/><circle cx="152" cy="18" r="6" fill="#ffd147"/>`;
  }

  function ranjauScene() {
    let tiles = '';
    const nums = ['1', '', '1', '2', '', '1', 'F', '2', '3', '1', '', '1', '1', 'M', '1'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 5; c++) {
        const x = 34 + c * 28, y = 32 + r * 30, v = nums[r * 5 + c];
        const open = v !== '' && v !== 'F' && v !== 'M';
        tiles += '<rect x="' + (x - 12) + '" y="' + (y - 12) + '" width="24" height="24" rx="4" fill="' + (open ? '#173f5f' : '#256085') + '" stroke="#081a2b" stroke-width="1.8"/>';
        if (open) tiles += '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#70f5d8">' + v + '</text>';
        if (v === 'F') tiles += '<path d="M' + (x - 3) + ' ' + (y + 7) + 'V' + (y - 7) + 'L' + (x + 7) + ' ' + (y - 3) + 'L' + (x - 3) + ' ' + (y + 1) + '" fill="#ff595e" stroke="#fff" stroke-width="1.4"/>';
        if (v === 'M') tiles += '<g class="mv"><circle cx="' + x + '" cy="' + y + '" r="7" fill="#ff595e" stroke="#081a2b" stroke-width="1.8"/></g>';
      }
    }
    return `
      <rect ${WIDE} fill="#0a2036"/>
      <circle cx="100" cy="75" r="66" fill="none" stroke="#2ec4b6" stroke-width="1.5" opacity=".35"/>
      <circle cx="100" cy="75" r="42" fill="none" stroke="#2ec4b6" stroke-width="1.5" opacity=".45"/>
      ${tiles}`;
  }

  function labirinScene() {
    return `
      <rect ${WIDE} fill="#081426"/>
      <path d="M22 20H178V130H22Z" fill="none" stroke="#2ce8a2" stroke-width="5" rx="6"/>
      <path d="M56 20V68M144 20V68M56 96H144M100 50V96" stroke="#2ce8a2" stroke-width="5" stroke-linecap="round"/>
      ${at([[38, 42], [38, 68], [38, 96], [76, 42], [124, 42], [162, 74], [162, 112]], '<circle r="3.5" fill="#ffd95a"/>')}
      <g class="mv"><g transform="translate(80 112)">
        <circle r="12" fill="#ffe156" stroke="#081426" stroke-width="2"/>
        <circle cx="4" cy="-3" r="2.2" fill="#081426"/>
        <circle r="17" fill="none" stroke="#ffe156" stroke-width="1.5" opacity=".5"/>
      </g></g>
      <g transform="translate(142 112)">
        <path d="M-11 10V-2A11 11 0 0 1 11-2V10L5 6L0 10L-5 6Z" fill="#ff5470" stroke="#081426" stroke-width="2"/>
        <circle cx="-4" cy="-2" r="2.5" fill="#fff"/><circle cx="4" cy="-2" r="2.5" fill="#fff"/>
      </g>`;
  }

  function golfScene() {
    return `
      <rect ${WIDE} fill="#1ea4c4"/>
      <path d="M-100 40Q-40 34 0 42T100 38T220 42" fill="none" stroke="#7ae5f5" stroke-width="2" opacity=".5"/>
      <path d="M28 118Q22 60 54 34Q102 12 156 32Q180 56 172 116Q158 136 100 136Q40 136 28 118Z" fill="#f7dca4" stroke="#0e4d5e" stroke-width="2.5"/>
      <path d="M36 112Q32 64 60 42Q102 22 148 40Q170 60 162 110Q150 126 100 126Q48 126 36 112Z" fill="#52c445" stroke="#1d6e15" stroke-width="3"/>
      <circle cx="136" cy="56" r="8" fill="#102914"/>
      <path d="M136 56V22L158 30L136 38" fill="#ff4d4d" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
      <path d="M68 106L124 66" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 5"/>
      <g class="mv"><circle cx="68" cy="106" r="7" fill="#ffffff" stroke="#102914" stroke-width="2"/></g>`;
  }

  function jatuhScene() {
    const sq = (x, y, c) => '<rect x="' + x + '" y="' + y + '" width="18" height="18" rx="3" fill="' + c + '" stroke="#0c1020" stroke-width="1.8"/>' +
      '<path d="M' + (x + 3) + ' ' + (y + 3) + 'h12" stroke="#fff" stroke-width="1.5" opacity=".55"/>';
    return `
      <rect ${WIDE} fill="#101421"/>
      <rect x="44" y="6" width="112" height="138" rx="6" fill="#171d30" stroke="#4d80ff" stroke-width="2.5"/>
      ${sq(48, 122, '#ff5470')}${sq(66, 122, '#ff5470')}${sq(84, 122, '#ffd147')}${sq(102, 122, '#38e4ae')}${sq(138, 122, '#b565f7')}
      ${sq(48, 104, '#ff5470')}${sq(84, 104, '#ffd147')}${sq(102, 104, '#38e4ae')}${sq(120, 104, '#38e4ae')}${sq(138, 104, '#b565f7')}
      ${sq(84, 86, '#ffd147')}${sq(138, 86, '#b565f7')}
      <g class="mv">${sq(84, 34, '#3cd2ff')}${sq(102, 34, '#3cd2ff')}${sq(120, 34, '#3cd2ff')}${sq(102, 52, '#3cd2ff')}</g>`;
  }

  function serbuScene() {
    const foe = (x, y) => '<polygon points="' + x + ',' + (y - 9) + ' ' + (x + 9) + ',' + y + ' ' + x + ',' + (y + 9) + ' ' + (x - 9) + ',' + y + '" fill="#ff477e" stroke="#19081f" stroke-width="2"/>';
    return `
      <rect ${WIDE} fill="#160a21"/>
      <circle cx="100" cy="75" r="54" fill="none" stroke="#ff477e" stroke-width="1.5" stroke-dasharray="6 6" opacity=".45"/>
      ${foe(40, 36)}${foe(162, 42)}${foe(44, 114)}${foe(158, 110)}${foe(100, 24)}
      <path d="M100 75L152 46M100 75L48 40" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>
      <g class="mv"><g transform="translate(100 75)">
        <circle r="28" fill="none" stroke="#3cf2ff" stroke-width="2.5" opacity=".7"/>
        <circle cx="28" cy="0" r="5" fill="#ffd166"/><circle cx="-28" cy="0" r="5" fill="#ffd166"/>
        <circle r="13" fill="#3cf2ff" stroke="#160a21" stroke-width="2.5"/>
        <circle r="5" fill="#fff"/>
      </g></g>
      ${at([[70, 96], [130, 92], [116, 46]], glint)}`;
  }

  const SCENES = {
    'tambang-kilau': tambangScene,
    'pusaran-permata': permataScene,
    'gelembung-sihir': sihirScene,
    'panah-angin': panahScene,
    'koki-kilat': kokiScene,
    'taktik-ranjau': ranjauScene,
    'labirin-cahaya': labirinScene,
    'golf-mini': golfScene,
    'jatuh-warna': jatuhScene,
    'serbu-bintang': serbuScene,
    'benteng-prisma': prismaScene,
    'menara-gema': gemaScene,
    'laga-pantul': pantulScene,
    'kilat-kartu': kartuScene,
    'lompat-awan': awanScene,
    'orbit-rona': orbitScene,
    'raja-palung': seaScene,
    'embun-langit': dewScene,
    snake: snakeScene,
    tictactoe: ticTacToeScene,
    'space-shooter': shooterScene,
    'flappy-bird': flappyScene,
    sudoku: sudokuScene,
    'block-puzzle': blockScene,
    'mini-racing': racingScene,
    'endless-runner': runnerScene,
    'fruit-merge': fruitScene,
    'tower-stack': towerScene,
  };

  /* ---------- Panel kontrol kabinet: tiap game punya susunan tombol sendiri ---------- */

  const STICK = '<path d="M34 18V4" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><ellipse cx="34" cy="20" rx="14" ry="4" fill="var(--ink)"/><circle cx="34" cy="0" r="9" fill="var(--coin)" stroke="var(--ink)" stroke-width="2.500"/>';

  function buttons(list) {
    return list
      .map(([x, color]) => '<ellipse cx="' + x + '" cy="17" rx="11" ry="6" fill="var(--ink)"/><ellipse cx="' + x + '" cy="13" rx="11" ry="6" fill="' + color + '" stroke="var(--ink)" stroke-width="2"/>')
      .join('');
  }

  const PANELS = {
    'tambang-kilau': buttons([[74, '#f0a828'], [126, 'var(--coral)']]),
    'pusaran-permata': STICK + buttons([[134, '#9d5cff'], [166, 'var(--coin)']]),
    'gelembung-sihir': STICK + buttons([[134, '#38d6c4'], [166, 'var(--coral)']]),
    'panah-angin': STICK + buttons([[134, '#e0643a'], [166, 'var(--coin)']]),
    'koki-kilat': buttons([[46, '#fff'], [82, '#ff7b3b'], [118, '#ffd147'], [154, '#38d6c4']]),
    'taktik-ranjau': buttons([[62, '#2ea8d9'], [100, 'var(--coral)'], [138, 'var(--coin)']]),
    'labirin-cahaya': STICK + buttons([[150, '#3ee8a5']]),
    'golf-mini': STICK + buttons([[146, '#58c94b']]),
    'jatuh-warna': STICK + buttons([[126, '#4d80ff'], [156, 'var(--coin)']]),
    'serbu-bintang': STICK + buttons([[136, '#f24b78'], [166, '#3cf2ff']]),
    'benteng-prisma': '<ellipse cx="64" cy="18" rx="22" ry="6" fill="var(--ink)"/><rect x="44" y="9" width="40" height="9" rx="4.5" fill="#ff4fd8" stroke="var(--ink)" stroke-width="2.2"/>' + buttons([[136, '#3cf2ff'], [168, 'var(--coin)']]),
    'menara-gema': buttons([[48, '#2ec27e'], [82, '#3cf2ff'], [116, '#ffb838'], [152, 'var(--coral)']]),
    'laga-pantul': STICK + buttons([[134, '#24d4c6'], [166, 'var(--coin)']]),
    'kilat-kartu': buttons([[60, '#d94c5b'], [100, 'var(--surface)'], [140, 'var(--coin)']]),
    'lompat-awan': STICK + buttons([[140, '#38a8f5'], [170, 'var(--coin)']]),
    'orbit-rona': STICK + buttons([[124, '#3de8dd'], [150, '#ff557c'], [176, 'var(--coin)']]),
    'raja-palung': STICK + buttons([[142, 'var(--surface)'], [172, 'var(--coral)']]),
    'embun-langit': buttons([[66, '#48ccff'], [100, 'var(--surface)'], [134, '#ff7a92']]),
    snake: STICK + buttons([[162, 'var(--coral)']]),
    tictactoe: buttons([[84, 'var(--surface)'], [116, 'var(--aqua)']]),
    'space-shooter': STICK + buttons([[136, 'var(--coin)'], [166, 'var(--coral)']]),
    'flappy-bird': buttons([[100, 'var(--coral)']]),
    sudoku: buttons([[52, 'var(--surface)'], [84, 'var(--surface)'], [116, 'var(--surface)'], [148, 'var(--coin)']]),
    'block-puzzle': '<ellipse cx="66" cy="17" rx="17" ry="6" fill="var(--ink)"/><path d="M52 15a14 12 0 0 1 28 0z" fill="var(--aqua)" stroke="var(--ink)" stroke-width="2.500"/>' + buttons([[134, 'var(--coin)']]),
    'mini-racing': '<path d="M100 22V8" stroke="var(--ink)" stroke-width="8"/><path d="M76 5h48" stroke="var(--ink)" stroke-width="5"/><ellipse cx="100" cy="5" rx="25" ry="9" fill="none" stroke="var(--ink)" stroke-width="8"/><ellipse cx="100" cy="5" rx="25" ry="9" fill="none" stroke="var(--coin)" stroke-width="4"/>' + buttons([[40, 'var(--surface)'], [160, 'var(--coral)']]),
    'endless-runner': buttons([[44, 'var(--coral)'], [156, 'var(--coin)']]) + '<g transform="translate(66 0)">' + STICK + '</g>',
    // Kenop putar untuk membidik dan tombol untuk menjatuhkan.
    'fruit-merge': '<ellipse cx="64" cy="18" rx="20" ry="6" fill="var(--ink)"/><path d="M46 7v8q0 5 18 5t18-5V7z" fill="var(--surface)" stroke="var(--ink)" stroke-width="2.500"/><ellipse cx="64" cy="7" rx="18" ry="5" fill="var(--surface)" stroke="var(--ink)" stroke-width="2.500"/><path d="M64 7l8-3" stroke="var(--coral)" stroke-width="3" stroke-linecap="round"/>' + buttons([[136, 'var(--coin)']]),
    'tower-stack': '<ellipse cx="100" cy="18" rx="30" ry="7" fill="var(--ink)"/><ellipse cx="100" cy="11" rx="28" ry="9" fill="var(--coin)" stroke="var(--ink)" stroke-width="2.500"/>',
  };

  Supis.scenes = {
    /** Adegan layar satu game sebagai SVG. Game tanpa adegan memakai latar polos. */
    screen: (id) => svg(SCENES[id] ? SCENES[id]() : '<rect ' + WIDE + ' fill="var(--game-tint)"/>'),
    /** Panel kontrol kabinetnya. */
    panel: (id) => svg(PANELS[id] || STICK, '0 0 200 26'),
    /** Dipanggil js/scenes/<id>.js. screen: fungsi yang mengembalikan isi SVG 200x150, panel: isi SVG 200x26. */
    define(id, { screen, panel }) {
      SCENES[id] = screen;
      PANELS[id] = panel;
    },
    kit: { WIDE, STICK, at, buttons },
  };
})();
