/* Homepage: kabinet game dari Supis.games, rekor tersimpan, dan tiket "terakhir main". */
(function () {
  'use strict';

  const Supis = window.Supis;
  const { el, games, ui } = Supis;

  // Kabinet yang ditempeli stiker "Baru". Hapus id-nya di sini kalau gamenya sudah tidak baru lagi.
  const NEW_GAMES = ['block-puzzle', 'mini-racing', 'endless-runner'];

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

  const SCENES = {
    snake: snakeScene,
    tictactoe: ticTacToeScene,
    'space-shooter': shooterScene,
    'flappy-bird': flappyScene,
    sudoku: sudokuScene,
    'block-puzzle': blockScene,
    'mini-racing': racingScene,
    'endless-runner': runnerScene,
  };

  /* ---------- Panel kontrol kabinet: tiap game punya susunan tombol sendiri ---------- */

  const STICK = '<path d="M34 18V4" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><ellipse cx="34" cy="20" rx="14" ry="4" fill="var(--ink)"/><circle cx="34" cy="0" r="9" fill="var(--coin)" stroke="var(--ink)" stroke-width="2.500"/>';

  function buttons(list) {
    return list
      .map(([x, color]) => '<ellipse cx="' + x + '" cy="17" rx="11" ry="6" fill="var(--ink)"/><ellipse cx="' + x + '" cy="13" rx="11" ry="6" fill="' + color + '" stroke="var(--ink)" stroke-width="2"/>')
      .join('');
  }

  const PANELS = {
    snake: STICK + buttons([[162, 'var(--coral)']]),
    tictactoe: buttons([[84, 'var(--surface)'], [116, 'var(--aqua)']]),
    'space-shooter': STICK + buttons([[136, 'var(--coin)'], [166, 'var(--coral)']]),
    'flappy-bird': buttons([[100, 'var(--coral)']]),
    sudoku: buttons([[52, 'var(--surface)'], [84, 'var(--surface)'], [116, 'var(--surface)'], [148, 'var(--coin)']]),
    'block-puzzle': '<ellipse cx="66" cy="17" rx="17" ry="6" fill="var(--ink)"/><path d="M52 15a14 12 0 0 1 28 0z" fill="var(--aqua)" stroke="var(--ink)" stroke-width="2.500"/>' + buttons([[134, 'var(--coin)']]),
    'mini-racing': '<path d="M100 22V8" stroke="var(--ink)" stroke-width="8"/><path d="M76 5h48" stroke="var(--ink)" stroke-width="5"/><ellipse cx="100" cy="5" rx="25" ry="9" fill="none" stroke="var(--ink)" stroke-width="8"/><ellipse cx="100" cy="5" rx="25" ry="9" fill="none" stroke="var(--coin)" stroke-width="4"/>' + buttons([[40, 'var(--surface)'], [160, 'var(--coral)']]),
    'endless-runner': buttons([[44, 'var(--coral)'], [156, 'var(--coin)']]) + '<g transform="translate(66 0)">' + STICK + '</g>',
  };

  /* ---------- Kabinet ---------- */

  // Stiker guntingan tangan, ujung-ujungnya sengaja tidak rata.
  const STICKER = '<svg viewBox="0 0 100 74" aria-hidden="true" focusable="false"><path d="m50 3 8 11 13-8 1 13 17-3-6 12 14 5-12 8 9 10-15 1 3 13-15-5-5 11-11-9-10 9-5-11-15 5 2-13-17-1 10-10L2 33l14-5-7-13 18 3 2-12 13 8z" fill="var(--coin)" stroke="var(--ink)" stroke-width="4" stroke-linejoin="round"/></svg>';

  function records(game) {
    return el(
      'dl',
      { class: 'cab-records' },
      game.scores.map((item) => {
        let value = ui.best(item);
        const empty = !value;
        if (empty) value = game.scores.length === 1 ? 'Belum ada' : [el('span', { 'aria-hidden': 'true' }, '-'), el('span', { class: 'visually-hidden' }, 'belum ada')];
        return el('div', {}, [el('dt', {}, item.label), el('dd', { class: empty && 'is-empty' }, value)]);
      })
    );
  }

  function cabinet(game) {
    const scene = SCENES[game.id] ? SCENES[game.id]() : '<rect ' + WIDE + ' fill="var(--game-tint)"/>';
    return el('li', { class: 'cab', 'data-game': game.id }, [
      el('h2', { class: 'cab-marquee' }, game.title),
      el('div', { class: 'cab-screen', html: svg(scene) + (NEW_GAMES.includes(game.id) ? '<span class="cab-new">' + STICKER + '<span>Baru</span></span>' : '') }),
      el('div', { class: 'cab-panel', html: svg(PANELS[game.id] || STICK, '0 0 200 26') }),
      el('div', { class: 'cab-base' }, [
        el('p', { class: 'cab-tagline' }, game.tagline),
        records(game),
        el('a', { class: 'btn btn-primary cab-play', href: 'games/' + game.id + '.html' }, ['Play', el('span', { class: 'visually-hidden' }, ' ' + game.title)]),
      ]),
    ]);
  }

  /* ---------- Terakhir main ---------- */

  const ticket = document.getElementById('last-played');

  function lastPlayed() {
    const history = Supis.account ? Supis.account.history() : [];
    return history.find((entry) => games.some((game) => game.id === entry.game));
  }

  function renderTicket() {
    const entry = lastPlayed();
    ticket.hidden = !entry;
    if (!entry) return;
    const score = ui.score(entry);
    const outcome = [ui.mode(entry), !(score && entry.result === 'over') && ui.result(entry), score && score.label + ' ' + score.value].filter(Boolean).join(', ');
    ticket.dataset.game = entry.game;
    ticket.replaceChildren(
      el('div', { class: 'ticket-scene', html: SCENES[entry.game] ? svg(SCENES[entry.game]()) : '' }),
      el('div', { class: 'ticket-body' }, [
        el('h2', { id: 'ticket-title' }, [el('span', {}, 'Terakhir main'), ' ', el('b', {}, ui.title(entry.game))]),
        el('p', {}, outcome),
        el('p', { class: 'ticket-when' }, ui.day(entry.at) + ', ' + ui.clock(entry.at)),
      ]),
      el('div', { class: 'ticket-actions' }, [
        el('a', { class: 'btn btn-primary', href: 'games/' + entry.game + '.html' }, 'Main lagi'),
        el('a', { class: 'ticket-history', href: 'akun.html#riwayat' }, 'Lihat riwayat'),
      ])
    );
  }

  /* ---------- Tampilkan ---------- */

  const list = document.getElementById('game-list');
  list.append(...games.map(cabinet));

  function render() {
    // Hanya rekornya yang diganti, jadi fokus keyboard di tombol Play tidak hilang.
    games.forEach((game, index) => list.children[index].querySelector('.cab-records').replaceWith(records(game)));
    renderTicket();
    document.getElementById('login-hint').hidden = !(Supis.account && Supis.account.enabled && !Supis.account.user);
  }

  render();
  document.addEventListener('supis:account', render); // masuk, keluar, atau riwayat baru dari server
  // Kembali dengan tombol Back bisa memakai halaman dari cache, jadi rekornya dibaca ulang.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) render();
  });
})();
