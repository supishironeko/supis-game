/* Menara Gema - Tactical Bioluminescent Forest Tower Defense (50 level, 5 babak, 3 kesulitan).
   Logika permainan dipisah di bagian atas supaya dapat diuji langsung lewat Node VM. */
(function () {
  'use strict';

  const W = 480;
  const MAP_H = 565;
  const H = 680;
  const PAD_RADIUS = 26;
  const STORM_COOLDOWN = 18;
  const RESONANCE_MAX = 100;
  const RESONANCE_MIN_MANUAL = 60;
  const RESONANCE_DURATION = 7.5;
  const TAU = Math.PI * 2;

  const DIFFICULTIES = {
    easy: {
      id: 'easy',
      label: 'Santai',
      manaBonus: 45,
      hpMult: 0.8,
      speedMult: 0.92,
      lives: 15,
      scoreMult: 0.9,
    },
    normal: {
      id: 'normal',
      label: 'Normal',
      manaBonus: 0,
      hpMult: 1.0,
      speedMult: 1.0,
      lives: 10,
      scoreMult: 1.0,
    },
    hard: {
      id: 'hard',
      label: 'Tantangan',
      manaBonus: -10,
      hpMult: 1.25,
      speedMult: 1.08,
      lives: 7,
      scoreMult: 1.35,
    },
  };

  const TOWER_KEYS = ['seed', 'ice', 'thunder', 'beam'];

  const TOWERS = {
    seed: {
      id: 'seed',
      name: 'Ketapel Biji',
      short: 'Ketapel',
      role: 'Cepat',
      color: '#7ae861',
      accent: '#dcffb8',
      cost: [50, 55, 85],
      damage: [18, 32, 54],
      rate: [2.15, 2.55, 3.05],
      range: [122, 136, 152],
      projSpeed: 450,
      splash: [0, 0, 0],
      slow: [0, 0, 0],
      slowDur: [0, 0, 0],
      pierce: [0, 0, 0],
      sound: 'gema-seed',
    },
    ice: {
      id: 'ice',
      name: 'Lentera Es',
      short: 'Lentera',
      role: 'Beku 45%',
      color: '#5ce1ff',
      accent: '#e3fbff',
      cost: [75, 70, 105],
      damage: [14, 25, 42],
      rate: [1.28, 1.48, 1.7],
      range: [118, 132, 146],
      projSpeed: 370,
      splash: [48, 58, 70],
      slow: [0.45, 0.5, 0.55],
      slowDur: [2.5, 2.9, 3.3],
      pierce: [0, 0, 0],
      sound: 'gema-ice',
    },
    thunder: {
      id: 'thunder',
      name: 'Meriam Guntur',
      short: 'Guntur',
      role: 'Area Kuat',
      color: '#ff9d3b',
      accent: '#fff0ad',
      cost: [105, 95, 135],
      damage: [48, 86, 148],
      rate: [0.8, 0.9, 1.02],
      range: [126, 140, 154],
      projSpeed: 315,
      splash: [66, 78, 92],
      slow: [0, 0, 0],
      slowDur: [0, 0, 0],
      pierce: [0, 0, 0],
      sound: 'gema-boom',
    },
    beam: {
      id: 'beam',
      name: 'Menara Sinar',
      short: 'Sinar',
      role: 'Laser Bos',
      color: '#d878ff',
      accent: '#fbe3ff',
      cost: [130, 120, 165],
      damage: [72, 128, 224],
      rate: [0.96, 1.1, 1.24],
      range: [172, 190, 210],
      projSpeed: 0,
      splash: [0, 0, 0],
      slow: [0, 0, 0],
      slowDur: [0, 0, 0],
      pierce: [1, 2, 3],
      sound: 'gema-beam',
    },
  };

  const ENEMIES = {
    beetle: {
      id: 'beetle',
      name: 'Kumbang Lincah',
      hp: 40,
      speed: 80,
      mana: 11,
      score: 25,
      leak: 1,
      radius: 10,
      armor: 0,
      maxSlow: 0.6,
      color: '#ff6e54',
      accent: '#ffd089',
    },
    slime: {
      id: 'slime',
      name: 'Lendir Rimba',
      hp: 84,
      speed: 52,
      mana: 15,
      score: 35,
      leak: 1,
      radius: 12.5,
      armor: 0,
      maxSlow: 0.6,
      color: '#4de88c',
      accent: '#d6ffe6',
    },
    golem: {
      id: 'golem',
      name: 'Golem Batu',
      hp: 250,
      speed: 33,
      mana: 28,
      score: 75,
      leak: 2,
      radius: 15.5,
      armor: 0.14,
      maxSlow: 0.5,
      color: '#9aa8b8',
      accent: '#ffe078',
    },
    healer: {
      id: 'healer',
      name: 'Kunang Penyembuh',
      hp: 112,
      speed: 47,
      mana: 22,
      score: 60,
      leak: 1,
      radius: 12,
      armor: 0,
      maxSlow: 0.55,
      healPeriod: 2.5,
      healRadius: 76,
      healPct: 0.13,
      color: '#93ff66',
      accent: '#ffffc2',
    },
    boss: {
      id: 'boss',
      name: 'Raja Gelombang',
      hp: 720,
      speed: 27,
      mana: 85,
      score: 240,
      leak: 4,
      radius: 20,
      armor: 0.12,
      maxSlow: 0.32,
      color: '#ff427b',
      accent: '#ffdf6b',
    },
    titan: {
      id: 'titan',
      name: 'Titan Gema',
      hp: 1120,
      speed: 23,
      mana: 140,
      score: 420,
      leak: 5,
      radius: 24,
      armor: 0.15,
      maxSlow: 0.28,
      color: '#ff3898',
      accent: '#ffe76b',
    },
  };

  /* Helper ringkas menyusun gelombang musuh: [type, count, interval, pathIndex, startDelay] */
  function wv(groups) {
    return groups.map(([type, count, interval, path, delay]) => ({
      type,
      count,
      interval: interval || 0.9,
      path: path || 0,
      delay: delay || 0,
    }));
  }

  /* Helper cermin horizontal agar variasi lintasan rimba tetap presisi & bebas tumpang tindih */
  function mirrorMap(src) {
    return {
      paths: src.paths.map((p) => p.map(([x, y]) => [W - x, y])),
      pads: src.pads.map(([x, y]) => [W - x, y]),
    };
  }

  /* Topologi rimba bercabang & berliku untuk Babak 2–5 */
  const MAPS = {
    forkRiver: {
      paths: [
        [[40, 80], [200, 80], [200, 210], [80, 210], [80, 380], [240, 380], [240, 518]],
        [[440, 80], [280, 80], [280, 210], [400, 210], [400, 380], [240, 380], [240, 518]],
      ],
      pads: [
        [135, 145], [345, 145], [140, 295], [240, 295], [340, 295],
        [150, 455], [330, 455], [40, 295], [440, 295],
      ],
    },
    hourglass: {
      paths: [
        [[44, 72], [176, 176], [240, 268], [100, 392], [240, 512]],
        [[436, 72], [304, 176], [240, 268], [380, 392], [240, 512]],
      ],
      pads: [
        [240, 128], [84, 198], [396, 198], [140, 286], [340, 286],
        [240, 376], [84, 480], [396, 480], [240, 446],
      ],
    },
    spiralGate: {
      paths: [
        [[44, 72], [436, 72], [436, 440], [120, 440], [120, 160], [352, 160], [352, 344], [216, 344], [216, 518]],
      ],
      pads: [
        [240, 116], [394, 248], [394, 386], [284, 252], [168, 252],
        [72, 248], [72, 386], [140, 502], [320, 502],
      ],
    },
    twinCanyon: {
      paths: [
        [[46, 68], [46, 200], [190, 200], [190, 326], [62, 326], [62, 462], [240, 516]],
        [[434, 68], [286, 68], [286, 178], [422, 178], [422, 342], [290, 342], [290, 462], [240, 516]],
      ],
      pads: [
        [118, 132], [238, 128], [356, 122], [122, 264], [240, 264],
        [356, 260], [175, 404], [362, 412], [240, 406],
      ],
    },
    diamondGrove: {
      paths: [
        [[180, 66], [60, 148], [60, 280], [156, 280], [60, 400], [240, 518]],
        [[300, 66], [420, 148], [420, 280], [324, 280], [420, 400], [240, 518]],
      ],
      pads: [
        [240, 140], [148, 206], [332, 206], [240, 276], [156, 356],
        [324, 356], [240, 424], [84, 492], [396, 492],
      ],
    },
    terraceSteps: {
      paths: [
        [[42, 72], [430, 72], [430, 178], [52, 178], [52, 290], [430, 290], [430, 404], [52, 404], [52, 518], [426, 518]],
      ],
      pads: [
        [136, 125], [344, 125], [136, 234], [240, 234], [344, 234],
        [136, 347], [344, 347], [150, 461], [330, 461],
      ],
    },
    twinSerpent: {
      paths: [
        [[52, 66], [192, 66], [192, 186], [52, 186], [52, 316], [192, 316], [192, 468], [240, 516]],
        [[428, 66], [288, 66], [288, 186], [428, 186], [428, 316], [288, 316], [288, 468], [240, 516]],
      ],
      pads: [
        [122, 126], [240, 126], [358, 126], [122, 250], [240, 250],
        [358, 250], [116, 402], [240, 396], [364, 402],
      ],
    },
    crossBridge: {
      paths: [
        [[44, 76], [344, 76], [344, 240], [136, 240], [136, 416], [240, 518]],
        [[436, 152], [436, 336], [62, 336], [62, 476], [240, 518]],
      ],
      pads: [
        [190, 156], [276, 156], [74, 188], [390, 210], [240, 288],
        [360, 288], [240, 392], [354, 424], [368, 498],
      ],
    },
    sanctumRing: {
      paths: [
        [[46, 244], [46, 72], [434, 72], [434, 224], [328, 224], [328, 434], [240, 516]],
        [[434, 304], [434, 474], [46, 474], [46, 330], [152, 330], [152, 434], [240, 516]],
      ],
      pads: [
        [146, 148], [240, 148], [334, 148], [148, 250], [240, 250],
        [240, 336], [240, 418], [98, 402], [382, 396],
      ],
    },
    citadelCore: {
      paths: [
        [[44, 68], [206, 68], [206, 162], [68, 162], [68, 276], [206, 276], [206, 392], [88, 392], [88, 506], [240, 506]],
        [[436, 68], [274, 68], [274, 162], [412, 162], [412, 276], [274, 276], [274, 392], [392, 392], [392, 506], [240, 506]],
      ],
      pads: [
        [136, 115], [344, 115], [240, 120], [136, 219], [344, 219],
        [240, 224], [144, 334], [336, 334], [240, 444],
      ],
    },
  };

  /* Helper menyusun gelombang seimbang untuk Babak 2–5 berdasarkan jalur tunggal/ganda & tipe Bos */
  function makeWaves(levelNum, dual, isBoss, theme) {
    const tier = Math.floor((levelNum - 1) / 10); // 0..4
    const fastIv = Math.max(0.32, 0.48 - tier * 0.03);
    const medIv = Math.max(0.50, 0.74 - tier * 0.04);
    const heavyIv = Math.max(1.28, 1.78 - tier * 0.09);
    const cSwarm = 8 + tier * 2 + (levelNum % 3);
    const cSlime = 7 + tier + (levelNum % 2);
    const cGolem = 3 + tier + (theme === 'golem' ? 1 : 0);
    const cHeal = 2 + Math.min(4, tier + (theme === 'healer' ? 1 : 0));

    if (!dual) {
      const list = [
        wv([['slime', cSlime + 2, medIv, 0, 0], ['beetle', Math.round(cSwarm * 0.7), fastIv + 0.06, 0, 2.4]]),
        wv([['beetle', cSwarm + 3, fastIv, 0, 0], ['healer', cHeal, 1.45, 0, 1.4]]),
        wv([['golem', cGolem, heavyIv, 0, 0], ['slime', cSlime, medIv, 0, 2.0], ['healer', cHeal, 1.45, 0, 1.2]]),
        wv([['beetle', cSwarm + 5, fastIv, 0, 0], ['golem', cGolem + 1, heavyIv, 0, 2.8], ['healer', cHeal, 1.4, 0, 3.2]]),
        wv([['golem', cGolem + 2, heavyIv - 0.08, 0, 0], ['healer', cHeal + 1, 1.35, 0, 1.0], ['slime', cSlime + 2, medIv, 0, 3.6]]),
      ];
      if (isBoss) {
        list.push(wv([['boss', 1, 2.2, 0, 0], ['golem', cGolem, heavyIv, 0, 1.6], ['healer', cHeal + 1, 1.35, 0, 2.0]]));
        const bossGroups = [['titan', 1, 2.6, 0, 0], ['golem', cGolem + 1, heavyIv, 0, 2.0], ['healer', cHeal + 1, 1.35, 0, 1.4]];
        if (tier >= 3) bossGroups.push(['boss', 1, 2.4, 0, 3.6]);
        list.push(wv(bossGroups));
      } else if (tier >= 2) {
        list.push(wv([['boss', 1, 2.4, 0, 0], ['beetle', cSwarm, fastIv, 0, 1.8], ['healer', cHeal, 1.4, 0, 2.4]]));
      }
      return list;
    }

    const halfSwarm = Math.max(5, Math.ceil((cSwarm + 2) * 0.58));
    const halfSlime = Math.max(5, Math.ceil((cSlime + 2) * 0.56));
    const halfGolem = Math.max(2, Math.ceil((cGolem + 1) * 0.55));
    const list = [
      wv([['slime', halfSlime, medIv, 0, 0], ['slime', halfSlime, medIv, 1, 0.4]]),
      wv([['beetle', halfSwarm, fastIv, 0, 0], ['beetle', halfSwarm, fastIv, 1, 0.4], ['healer', Math.max(2, cHeal - 1), 1.5, 0, 1.5]]),
      wv([['golem', halfGolem, heavyIv, 0, 0], ['golem', halfGolem, heavyIv, 1, 0.6], ['healer', cHeal, 1.45, 1, 1.2]]),
      wv([['beetle', halfSwarm + 2, fastIv, 0, 0], ['slime', halfSlime, medIv, 1, 0.4], ['golem', halfGolem, heavyIv, 1, 2.6], ['healer', cHeal, 1.4, 0, 1.8]]),
      wv([['golem', halfGolem + 1, heavyIv, 0, 0], ['golem', halfGolem + 1, heavyIv, 1, 0.7], ['healer', cHeal, 1.35, 0, 1.2], ['beetle', halfSwarm, fastIv, 1, 3.2]]),
    ];
    if (isBoss) {
      list.push(wv([['boss', 1, 2.2, 0, 0], ['golem', halfGolem + 1, heavyIv, 1, 0.8], ['healer', cHeal, 1.35, 0, 1.5]]));
      if (levelNum >= 40) {
        list.push(wv([['titan', 1, 2.6, 0, 0], ['boss', 1, 2.4, 1, 2.4], ['golem', halfGolem, heavyIv, 0, 2.6], ['healer', cHeal + 1, 1.35, 1, 1.6]]));
      } else {
        list.push(wv([['titan', 1, 2.6, 0, 0], ['golem', halfGolem + 1, heavyIv, 1, 1.2], ['healer', cHeal + 1, 1.35, 0, 1.6], ['beetle', halfSwarm, fastIv, 1, 3.0]]));
      }
    } else if (tier >= 2) {
      list.push(wv([['boss', 1, 2.3, 0, 0], ['slime', halfSlime + 1, medIv, 1, 0.6], ['healer', cHeal, 1.4, 0, 1.5], ['golem', halfGolem, heavyIv, 1, 2.5]]));
    }
    return list;
  }

  /* 50 Level Peta Rimba Buatan Tangan dalam 5 Babak (Bos Raksasa di Lv 10, 20, 30, 40, 50) */
  const campaign = [
    /* ===== BABAK 1: RIMBA LUMUT (Lv 1–10) ===== */
    {
      level: 1,
      name: 'Gerbang Lumut',
      goal: 'Bangun pertahanan awal di tikungan lumut pertama.',
      startMana: 135,
      paths: [
        [[36, 95], [385, 95], [385, 250], [95, 250], [95, 415], [415, 415], [415, 518]],
      ],
      pads: [
        [140, 168], [275, 168], [200, 328], [325, 328],
        [175, 488], [315, 488], [438, 175], [44, 330],
      ],
      waves: [
        wv([['slime', 6, 1.05, 0, 0]]),
        wv([['beetle', 8, 0.72, 0, 0], ['slime', 4, 0.95, 0, 2.2]]),
        wv([['slime', 7, 0.85, 0, 0], ['beetle', 6, 0.65, 0, 3.0]]),
        wv([['slime', 6, 0.8, 0, 0], ['beetle', 8, 0.58, 0, 2.5], ['slime', 4, 0.75, 0, 5.5]]),
      ],
    },
    {
      level: 2,
      name: 'Alur Kunang',
      goal: 'Hentikan kawanan Kumbang Lincah di lembah kunang.',
      startMana: 145,
      paths: [
        [[60, 62], [60, 480], [210, 480], [210, 130], [360, 130], [360, 480], [442, 480]],
      ],
      pads: [
        [135, 145], [135, 270], [135, 395], [285, 215],
        [285, 345], [285, 470], [425, 200], [425, 340],
      ],
      waves: [
        wv([['beetle', 8, 0.75, 0, 0]]),
        wv([['slime', 6, 0.9, 0, 0], ['beetle', 7, 0.62, 0, 2.8]]),
        wv([['beetle', 10, 0.55, 0, 0], ['slime', 6, 0.82, 0, 3.5]]),
        wv([['slime', 7, 0.75, 0, 0], ['beetle', 12, 0.5, 0, 2.6]]),
      ],
    },
    {
      level: 3,
      name: 'Jembatan Akar',
      goal: 'Padukan Lentera Es dan Ketapel di jembatan akar yang berkelok.',
      startMana: 155,
      paths: [
        [[42, 74], [420, 118], [62, 232], [420, 348], [62, 462], [418, 520]],
      ],
      pads: [
        [235, 142], [352, 210], [172, 315], [262, 345],
        [142, 386], [358, 434], [220, 522], [95, 138],
      ],
      waves: [
        wv([['slime', 7, 0.9, 0, 0], ['beetle', 5, 0.7, 0, 3.0]]),
        wv([['beetle', 10, 0.58, 0, 0], ['slime', 6, 0.82, 0, 3.0]]),
        wv([['slime', 8, 0.75, 0, 0], ['golem', 2, 2.4, 0, 3.2]]),
        wv([['beetle', 10, 0.52, 0, 0], ['slime', 7, 0.75, 0, 2.4], ['golem', 3, 2.2, 0, 5.0]]),
      ],
    },
    {
      level: 4,
      name: 'Lembah Gema',
      goal: 'Tahan laju Golem Batu pertama yang memasuki lembah.',
      startMana: 165,
      paths: [
        [[432, 85], [75, 85], [75, 495], [408, 495], [408, 220], [188, 220], [188, 365], [305, 365]],
      ],
      pads: [
        [240, 152], [356, 152], [132, 290], [295, 290],
        [135, 432], [295, 432], [352, 295], [450, 355],
      ],
      waves: [
        wv([['slime', 8, 0.85, 0, 0]]),
        wv([['golem', 2, 2.4, 0, 0], ['beetle', 8, 0.62, 0, 2.2]]),
        wv([['slime', 8, 0.78, 0, 0], ['golem', 3, 2.1, 0, 2.5]]),
        wv([['beetle', 10, 0.52, 0, 0], ['golem', 3, 2.0, 0, 2.8], ['slime', 6, 0.72, 0, 5.5]]),
        wv([['golem', 5, 1.85, 0, 0], ['beetle', 10, 0.5, 0, 3.0]]),
      ],
    },
    {
      level: 5,
      name: 'Simpang Dua Akar',
      goal: 'Jaga pertemuan dua jalur akar dari serbuan serentak.',
      startMana: 175,
      paths: [
        [[45, 76], [155, 76], [155, 255], [240, 290], [240, 518]],
        [[435, 76], [325, 76], [325, 255], [240, 290], [240, 518]],
      ],
      pads: [
        [88, 165], [240, 160], [392, 165], [160, 365],
        [320, 365], [160, 465], [320, 465], [88, 285], [392, 285],
      ],
      waves: [
        wv([['slime', 5, 0.9, 0, 0], ['slime', 5, 0.9, 1, 0.4]]),
        wv([['beetle', 7, 0.62, 0, 0], ['beetle', 7, 0.62, 1, 0.6]]),
        wv([['golem', 2, 2.2, 0, 0], ['slime', 6, 0.8, 1, 0.5], ['beetle', 6, 0.6, 0, 3.5]]),
        wv([['slime', 6, 0.78, 0, 0], ['golem', 3, 2.0, 1, 0.6], ['beetle', 8, 0.54, 0, 3.2]]),
        wv([['golem', 3, 1.9, 0, 0], ['golem', 3, 1.9, 1, 0.9], ['beetle', 8, 0.5, 0, 4.0]]),
      ],
    },
    {
      level: 6,
      name: 'Pusaran Embun',
      goal: 'Manfaatkan menara di pusat pusaran untuk menembak dua sisi jalur.',
      startMana: 185,
      paths: [
        [[40, 72], [430, 72], [430, 510], [55, 510], [55, 168], [340, 168], [340, 412], [152, 412], [152, 285], [245, 285]],
      ],
      pads: [
        [165, 120], [315, 120], [385, 280], [385, 458],
        [210, 460], [104, 340], [248, 224], [248, 355],
      ],
      waves: [
        wv([['slime', 8, 0.82, 0, 0], ['beetle', 6, 0.6, 0, 3.2]]),
        wv([['healer', 2, 2.0, 0, 0.6], ['slime', 8, 0.78, 0, 0]]),
        wv([['golem', 3, 2.0, 0, 0], ['healer', 3, 1.8, 0, 1.2], ['beetle', 8, 0.55, 0, 4.2]]),
        wv([['beetle', 12, 0.48, 0, 0], ['golem', 4, 1.9, 0, 3.0], ['healer', 3, 1.8, 0, 4.0]]),
        wv([['golem', 5, 1.7, 0, 0], ['healer', 4, 1.6, 0, 1.0], ['slime', 8, 0.7, 0, 5.0]]),
      ],
    },
    {
      level: 7,
      name: 'Tebing Jamur',
      goal: 'Gunakan Meriam Guntur untuk memecah gerombolan rapat di tebing.',
      startMana: 190,
      paths: [
        [[40, 78], [412, 78], [412, 185], [68, 185], [68, 295], [412, 295], [412, 405], [68, 405], [68, 515], [420, 515]],
      ],
      pads: [
        [165, 132], [305, 132], [175, 240], [315, 240],
        [165, 350], [305, 350], [175, 460], [315, 460],
      ],
      waves: [
        wv([['beetle', 12, 0.46, 0, 0]]),
        wv([['slime', 10, 0.65, 0, 0], ['healer', 2, 2.0, 0, 1.5]]),
        wv([['beetle', 14, 0.42, 0, 0], ['golem', 3, 1.9, 0, 3.2]]),
        wv([['slime', 12, 0.58, 0, 0], ['healer', 4, 1.5, 0, 1.2], ['golem', 4, 1.8, 0, 4.0]]),
        wv([['beetle', 16, 0.38, 0, 0], ['golem', 5, 1.65, 0, 3.5], ['healer', 4, 1.6, 0, 4.2]]),
      ],
    },
    {
      level: 8,
      name: 'Rawa Bercahaya',
      goal: 'Tumbangkan Kunang Penyembuh sebelum memulihkan pasukan rawa.',
      startMana: 200,
      paths: [
        [[45, 70], [45, 235], [185, 235], [185, 385], [95, 385], [95, 515], [240, 515]],
        [[435, 70], [435, 235], [295, 235], [295, 385], [385, 385], [385, 515], [240, 515]],
      ],
      pads: [
        [122, 150], [240, 145], [358, 150], [108, 310],
        [240, 305], [372, 310], [168, 452], [312, 452], [240, 448],
      ],
      waves: [
        wv([['slime', 6, 0.82, 0, 0], ['healer', 2, 1.8, 0, 1.0], ['slime', 6, 0.82, 1, 0.4]]),
        wv([['beetle', 8, 0.52, 0, 0], ['beetle', 8, 0.52, 1, 0.5], ['healer', 2, 1.8, 1, 1.5]]),
        wv([['golem', 3, 2.0, 0, 0], ['healer', 3, 1.6, 0, 0.8], ['slime', 8, 0.72, 1, 0.5]]),
        wv([['golem', 3, 1.8, 0, 0], ['golem', 3, 1.8, 1, 0.6], ['healer', 3, 1.6, 1, 1.4]]),
        wv([['beetle', 10, 0.45, 0, 0], ['golem', 4, 1.7, 1, 0.5], ['healer', 4, 1.5, 0, 1.5], ['golem', 3, 1.7, 0, 3.5]]),
      ],
    },
    {
      level: 9,
      name: 'Cincin Zamrud',
      goal: 'Kuasai pulau zamrud dan kalahkan Raja Gelombang pertama!',
      startMana: 210,
      paths: [
        [[42, 115], [398, 115], [398, 425], [82, 425], [82, 200], [310, 200], [310, 340], [175, 340], [175, 516], [425, 516]],
      ],
      pads: [
        [155, 158], [295, 158], [354, 270], [242, 270],
        [128, 275], [255, 382], [95, 474], [305, 474], [442, 270],
      ],
      waves: [
        wv([['slime', 9, 0.76, 0, 0], ['beetle', 6, 0.55, 0, 3.0]]),
        wv([['golem', 3, 1.9, 0, 0], ['healer', 3, 1.6, 0, 1.0]]),
        wv([['beetle', 14, 0.44, 0, 0], ['slime', 8, 0.68, 0, 3.2]]),
        wv([['golem', 5, 1.75, 0, 0], ['healer', 4, 1.5, 0, 1.2]]),
        wv([['slime', 10, 0.6, 0, 0], ['beetle', 12, 0.44, 0, 2.8], ['golem', 3, 1.7, 0, 5.2]]),
        wv([['boss', 1, 2.5, 0, 0], ['healer', 4, 1.6, 0, 1.4], ['slime', 8, 0.7, 0, 3.0]]),
      ],
    },
    {
      level: 10,
      name: 'Lorong Petir',
      goal: 'BOS BABAK 1: Siapkan Menara Sinar untuk menumbangkan Titan Gema pertama di lorong diagonal!',
      startMana: 230,
      paths: [
        [[46, 68], [420, 175], [60, 282], [420, 390], [65, 510]],
      ],
      pads: [
        [268, 72], [140, 175], [315, 250], [160, 358],
        [325, 458], [210, 516], [62, 180], [424, 285],
      ],
      waves: [
        wv([['beetle', 14, 0.45, 0, 0]]),
        wv([['slime', 10, 0.68, 0, 0], ['golem', 3, 1.9, 0, 2.6]]),
        wv([['beetle', 14, 0.42, 0, 0], ['healer', 4, 1.5, 0, 1.2], ['golem', 3, 1.8, 0, 4.0]]),
        wv([['golem', 5, 1.65, 0, 0], ['slime', 10, 0.62, 0, 2.5]]),
        wv([['beetle', 16, 0.38, 0, 0], ['healer', 4, 1.5, 0, 2.0], ['golem', 4, 1.6, 0, 4.5]]),
        wv([['titan', 1, 2.5, 0, 0], ['beetle', 10, 0.45, 0, 1.6], ['healer', 3, 1.6, 0, 3.0]]),
      ],
    },
    /* ===== BABAK 2: LEMBAH KRISTAL (Lv 11–20) ===== */
    {
      level: 11,
      name: 'Gerbang Kembar',
      goal: 'Bagi pertahanan di dua jalur kembar sebelum gerbang inti jebol.',
      startMana: 225,
      paths: [
        [[85, 62], [85, 210], [180, 210], [180, 360], [85, 360], [85, 495], [240, 495]],
        [[395, 62], [395, 210], [300, 210], [300, 360], [395, 360], [395, 495], [240, 495]],
      ],
      pads: [
        [155, 130], [240, 128], [325, 130], [110, 285],
        [240, 285], [370, 285], [165, 428], [315, 428], [240, 428],
      ],
      waves: [
        wv([['slime', 7, 0.78, 0, 0], ['slime', 7, 0.78, 1, 0.4]]),
        wv([['beetle', 9, 0.48, 0, 0], ['beetle', 9, 0.48, 1, 0.4]]),
        wv([['golem', 3, 1.85, 0, 0], ['golem', 3, 1.85, 1, 0.6], ['healer', 3, 1.6, 0, 1.4]]),
        wv([['slime', 8, 0.66, 0, 0], ['healer', 3, 1.5, 1, 0.5], ['golem', 4, 1.7, 1, 2.0]]),
        wv([['beetle', 12, 0.4, 0, 0], ['golem', 4, 1.65, 1, 0.6], ['healer', 4, 1.5, 0, 1.8]]),
        wv([['boss', 1, 2.2, 0, 0], ['golem', 4, 1.65, 1, 0.8], ['healer', 4, 1.5, 0, 1.5]]),
      ],
    },
    {
      level: 12,
      name: 'Taman Kristal',
      goal: 'Pecahkan formasi lapis baja Golem dan Kunang Penyembuh di taman kristal.',
      startMana: 230,
      paths: [
        [[48, 76], [210, 76], [210, 220], [72, 220], [72, 365], [245, 365], [245, 140], [408, 140], [408, 498], [150, 498]],
      ],
      pads: [
        [135, 148], [325, 76], [145, 292], [328, 225],
        [328, 345], [328, 435], [175, 432], [85, 455], [446, 315],
      ],
      waves: [
        wv([['slime', 10, 0.72, 0, 0], ['healer', 3, 1.6, 0, 1.2]]),
        wv([['golem', 4, 1.8, 0, 0], ['beetle', 12, 0.44, 0, 2.5]]),
        wv([['golem', 5, 1.65, 0, 0], ['healer', 4, 1.45, 0, 1.0], ['slime', 8, 0.65, 0, 4.0]]),
        wv([['beetle', 18, 0.36, 0, 0], ['golem', 4, 1.6, 0, 3.2]]),
        wv([['golem', 6, 1.55, 0, 0], ['healer', 5, 1.35, 0, 1.0]]),
        wv([['boss', 1, 2.4, 0, 0], ['golem', 4, 1.6, 0, 2.2], ['healer', 4, 1.4, 0, 1.2]]),
      ],
    },
    {
      level: 13,
      name: 'Benteng Akar Tua',
      goal: 'Tahan serangan bertubi-tubi menuju benteng akar paling kuno.',
      startMana: 240,
      paths: [
        [[44, 72], [428, 72], [428, 200], [74, 200], [74, 330], [428, 330], [428, 510], [250, 510], [250, 420], [74, 420], [74, 516]],
      ],
      pads: [
        [170, 136], [310, 136], [170, 265], [310, 265],
        [150, 375], [342, 412], [160, 468], [342, 466], [452, 265],
      ],
      waves: [
        wv([['beetle', 15, 0.4, 0, 0], ['slime', 8, 0.65, 0, 3.0]]),
        wv([['golem', 5, 1.65, 0, 0], ['healer', 4, 1.45, 0, 1.2]]),
        wv([['slime', 14, 0.52, 0, 0], ['beetle', 14, 0.38, 0, 3.2]]),
        wv([['golem', 6, 1.5, 0, 0], ['healer', 5, 1.35, 0, 1.0], ['beetle', 10, 0.42, 0, 5.0]]),
        wv([['boss', 1, 2.5, 0, 0], ['slime', 12, 0.56, 0, 1.8]]),
        wv([['boss', 1, 2.5, 0, 0], ['golem', 5, 1.55, 0, 1.6], ['healer', 5, 1.35, 0, 2.4]]),
      ],
    },
    {
      level: 14,
      name: 'Persimpangan Senja',
      goal: 'Pusatkan daya tembak di persimpangan silang senja yang membara.',
      startMana: 250,
      paths: [
        [[46, 70], [46, 175], [240, 285], [420, 395], [420, 510], [240, 510]],
        [[434, 70], [434, 175], [240, 285], [60, 395], [60, 510], [240, 510]],
      ],
      pads: [
        [148, 125], [240, 165], [332, 125], [115, 285],
        [365, 285], [240, 395], [152, 445], [328, 445], [240, 455],
      ],
      waves: [
        wv([['slime', 8, 0.7, 0, 0], ['slime', 8, 0.7, 1, 0.4]]),
        wv([['beetle', 12, 0.42, 0, 0], ['beetle', 12, 0.42, 1, 0.4]]),
        wv([['golem', 4, 1.7, 0, 0], ['healer', 3, 1.5, 0, 1.0], ['golem', 4, 1.7, 1, 0.6]]),
        wv([['slime', 10, 0.58, 0, 0], ['healer', 4, 1.4, 1, 0.5], ['beetle', 12, 0.4, 1, 2.4]]),
        wv([['golem', 5, 1.55, 0, 0], ['golem', 5, 1.55, 1, 0.6], ['healer', 4, 1.4, 0, 1.5]]),
        wv([['boss', 1, 2.4, 0, 0], ['slime', 10, 0.55, 1, 0.8], ['healer', 4, 1.4, 0, 1.6]]),
        wv([['boss', 1, 2.4, 0, 0], ['boss', 1, 2.4, 1, 2.6], ['beetle', 12, 0.42, 0, 1.2], ['healer', 4, 1.4, 1, 2.0]]),
      ],
    },
    {
      level: 15,
      name: 'Jantung Rimba',
      goal: 'Pertahankan Jantung Rimba dari serbuan dua Raja Gelombang serentak.',
      startMana: 270,
      paths: [
        [[44, 66], [210, 66], [210, 168], [66, 168], [66, 368], [178, 368], [178, 505], [240, 505]],
        [[436, 66], [270, 66], [270, 168], [414, 168], [414, 368], [302, 368], [302, 505], [240, 505]],
      ],
      pads: [
        [128, 118], [352, 118], [148, 250], [240, 232],
        [332, 250], [240, 326], [112, 438], [240, 432], [368, 438],
      ],
      waves: [
        wv([['slime', 9, 0.68, 0, 0], ['slime', 9, 0.68, 1, 0.3]]),
        wv([['beetle', 13, 0.4, 0, 0], ['beetle', 13, 0.4, 1, 0.4], ['healer', 3, 1.5, 0, 1.5]]),
        wv([['golem', 5, 1.6, 0, 0], ['golem', 5, 1.6, 1, 0.6], ['healer', 4, 1.4, 1, 1.2]]),
        wv([['beetle', 15, 0.36, 0, 0], ['golem', 4, 1.55, 1, 0.6], ['healer', 4, 1.35, 0, 1.4], ['slime', 8, 0.6, 1, 3.0]]),
        wv([['boss', 1, 2.2, 0, 0], ['golem', 5, 1.5, 1, 0.8], ['healer', 4, 1.4, 0, 1.5]]),
        wv([['golem', 6, 1.45, 0, 0], ['boss', 1, 2.2, 1, 0.8], ['healer', 5, 1.35, 1, 1.6]]),
        wv([['boss', 1, 2.4, 0, 0], ['boss', 1, 2.4, 1, 2.4], ['golem', 4, 1.6, 0, 2.0], ['golem', 4, 1.6, 1, 2.8], ['healer', 5, 1.35, 0, 1.5]]),
      ],
    },
  ];

  /* Bangun Lv 16–50 secara terstruktur dalam Babak 2–5 dengan lintasan unik & Bos Raksasa di Lv 20, 30, 40, 50 */
  const EXTRA_LEVEL_SPECS = [
    // Sisa Babak 2: Lembah Kristal (Lv 16–20)
    [16, 'Muara Bercabang', 'Kuasai pulau tengah saat dua aliran rimba bertemu di muara.', 275, MAPS.forkRiver, false, 'swarm'],
    [17, 'Jam Pasir Lumut', 'Pusatkan Meriam Guntur di leher jam pasir tempat dua jalur bersilang.', 280, MAPS.hourglass, false, 'golem'],
    [18, 'Lingkar Pakis', 'Susun menara berlapis di dalam pusaran pakis raksasa.', 285, MAPS.spiralGate, false, 'healer'],
    [19, 'Ngarai Kembar', 'Jaga kedua tebing ngarai asimetris agar kawanan cepat tak lolos.', 290, MAPS.twinCanyon, false, 'swarm'],
    [20, 'Kubu Titan Batu', 'BOS BABAK 2: Patahkan barisan Golem dan tumbangkan Titan Batu raksasa!', 310, MAPS.diamondGrove, true, 'golem'],

    // Babak 3: Hutan Bercabang (Lv 21–30)
    [21, 'Teras Embun', 'Rangkai kombo Gelombang Gema di empat teras rimba bertingkat.', 295, MAPS.terraceSteps, false, 'swarm'],
    [22, 'Ular Kembar', 'Hentikan dua arus monster sejajar sebelum menyatu di gerbang selatan.', 300, MAPS.twinSerpent, false, 'healer'],
    [23, 'Jembatan Silang', 'Manfaatkan titik persilangan jembatan akar untuk jangkauan ganda.', 305, MAPS.crossBridge, false, 'golem'],
    [24, 'Cincin Suci', 'Lindungi gerbang inti dari dua arah yang mengitari cincin hutan suci.', 310, MAPS.sanctumRing, false, 'swarm'],
    [25, 'Benteng Gema', 'Pertahankan koridor kembar dari gelombang Kunang Penyembuh rapat.', 315, MAPS.citadelCore, false, 'healer'],
    [26, 'Aliran Zamrud', 'Balik arah strategi di muara cermin dengan perpaduan Es dan Sinar.', 320, mirrorMap(MAPS.forkRiver), false, 'golem'],
    [27, 'Lembah Jam Pasir', 'Gunakan Badai Gema tepat saat rombongan berkumpul di simpul tengah.', 325, mirrorMap(MAPS.hourglass), false, 'swarm'],
    [28, 'Pusaran Akar', 'Kunci lintasan spiral terbalik dengan Ketapel dan Lentera Es.', 330, mirrorMap(MAPS.spiralGate), false, 'healer'],
    [29, 'Jurang Berliku', 'Tutup celah dua jurang berliku menjelang ujian Titan Babak 3.', 335, mirrorMap(MAPS.twinCanyon), false, 'golem'],
    [30, 'Tahta Titan Rimba', 'BOS BABAK 3: Hadapi Titan Rimba raksasa bersama kawalan Kunang Penyembuh!', 355, MAPS.citadelCore, true, 'healer'],

    // Babak 4: Ngarai Petir (Lv 31–40)
    [31, 'Pulau Berlian', 'Pecah serbuan dua sayap yang mengapit pulau berlian bercahaya.', 335, mirrorMap(MAPS.diamondGrove), false, 'swarm'],
    [32, 'Tangga Halilintar', 'Bangun rantai Meriam Guntur sepanjang lima jenjang tangga ngarai.', 340, mirrorMap(MAPS.terraceSteps), false, 'golem'],
    [33, 'Lorong Ular Petir', 'Redam kecepatan Kumbang Lincah di lorong kembar yang sempit.', 345, mirrorMap(MAPS.twinSerpent), false, 'swarm'],
    [34, 'Simpang Kilat', 'Dominasi dua jembatan petir dengan tembakan laser menembus barisan.', 350, mirrorMap(MAPS.crossBridge), false, 'healer'],
    [35, 'Lingkar Halilintar', 'Jaga cincin luar dan dalam dari gempuran Golem Batu berlapis.', 355, mirrorMap(MAPS.sanctumRing), false, 'golem'],
    [36, 'Delta Bercahaya', 'Aktifkan Gelombang Gema berulang kali di delta sungai kunang.', 360, MAPS.forkRiver, false, 'swarm'],
    [37, 'Simpul Petir', 'Runtuhkan barisan bos pengintai di simpul jam pasir yang membara.', 365, MAPS.hourglass, false, 'golem'],
    [38, 'Keong Kristal', 'Padatkan pertahanan inti di dalam keong kristal raksasa.', 370, MAPS.spiralGate, false, 'healer'],
    [39, 'Tebing Guntur', 'Lewati ujian dua tebing guntur sebelum Titan Halilintar bangkit.', 375, MAPS.twinCanyon, false, 'swarm'],
    [40, 'Kawah Titan Petir', 'BOS BABAK 4: Hancurkan Titan Petir dan Raja Gelombang yang menyerang bersamaan!', 395, MAPS.sanctumRing, true, 'golem'],

    // Babak 5: Jantung Purba (Lv 41–50)
    [41, 'Gerbang Purba', 'Awali babak puncak di gerbang berlian purba dengan serangan serentak.', 380, MAPS.diamondGrove, false, 'swarm'],
    [42, 'Teras Cakrawala', 'Tahan banjir monster di teras langit dengan seluruh menara Lv 3.', 385, MAPS.terraceSteps, false, 'healer'],
    [43, 'Naga Kembar', 'Hancurkan dua barisan lapis baja yang melata di jalur naga kembar.', 390, MAPS.twinSerpent, false, 'golem'],
    [44, 'Jembatan Bintang', 'Kuasai simpul jembatan bintang dan biarkan Gelombang Gema menyapu lawan.', 395, MAPS.crossBridge, false, 'swarm'],
    [45, 'Mahkota Rimba', 'Pertahankan cincin mahkota dari serbuan kombinasi tercepat.', 400, MAPS.sanctumRing, false, 'healer'],
    [46, 'Kubu Akar Agung', 'Jaga benteng akar agung dari kawanan Golem dan Raja pengawal.', 405, mirrorMap(MAPS.citadelCore), false, 'golem'],
    [47, 'Pusaran Langit', 'Kunci pusaran langit purba dengan kombinasi Lentera Es dan Sinar.', 410, mirrorMap(MAPS.spiralGate), false, 'swarm'],
    [48, 'Simpang Abadi', 'Patahkan gempuran dua arah di persimpangan abadi tanpa kebobolan.', 415, mirrorMap(MAPS.hourglass), false, 'healer'],
    [49, 'Ambang Jantung', 'Tahan barisan pengawal terakhir di gerbang menuju Maharaja Titan.', 425, mirrorMap(MAPS.diamondGrove), false, 'golem'],
    [50, 'Maharaja Rimba Gema', 'BOS AKHIR BABAK 5: Pertahankan Jantung Purba dari Maharaja Titan Gema dan raih kejayaan!', 455, MAPS.citadelCore, true, 'golem'],
  ];

  for (const [lvNum, name, goal, startMana, geom, isBoss, theme] of EXTRA_LEVEL_SPECS) {
    campaign.push({
      level: lvNum,
      name,
      goal,
      startMana,
      paths: geom.paths,
      pads: geom.pads,
      waves: makeWaves(lvNum, geom.paths.length > 1, isBoss, theme),
    });
  }

  /* ---------- Geometri jalur polyline ---------- */

  function compilePath(points) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      segs.push({ x1, y1, x2, y2, len, start: total, end: total + len, dx: len ? (x2 - x1) / len : 0, dy: len ? (y2 - y1) / len : 0 });
      total += len;
    }
    return { points, segs, length: total };
  }

  function samplePath(compiled, dist) {
    if (dist <= 0) {
      const s = compiled.segs[0];
      return { x: s.x1, y: s.y1, angle: Math.atan2(s.dy, s.dx) };
    }
    if (dist >= compiled.length) {
      const s = compiled.segs[compiled.segs.length - 1];
      return { x: s.x2, y: s.y2, angle: Math.atan2(s.dy, s.dx) };
    }
    for (let i = 0; i < compiled.segs.length; i++) {
      const s = compiled.segs[i];
      if (dist <= s.end) {
        const local = dist - s.start;
        return { x: s.x1 + s.dx * local, y: s.y1 + s.dy * local, angle: Math.atan2(s.dy, s.dx) };
      }
    }
    const last = compiled.segs[compiled.segs.length - 1];
    return { x: last.x2, y: last.y2, angle: Math.atan2(last.dy, last.dx) };
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    let t = lenSq ? ((px - x1) * vx + (py - y1) * vy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + vx * t), py - (y1 + vy * t));
  }

  /* ---------- Simulasi Inti Permainan ---------- */

  function createSession(levelNum, diffId, onEvent) {
    const levelIndex = Math.max(0, Math.min(campaign.length - 1, (levelNum || 1) - 1));
    const levelDef = campaign[levelIndex];
    const diff = DIFFICULTIES[diffId] || DIFFICULTIES.normal;
    const emit = onEvent || (() => {});

    const paths = levelDef.paths.map(compilePath);
    const gate = paths[0].points[paths[0].points.length - 1];
    const pads = levelDef.pads.map(([x, y], index) => ({
      index,
      x,
      y,
      tower: null,
    }));

    let nextEnemyId = 1;
    const session = {
      levelDef,
      level: levelDef.level,
      diff,
      paths,
      gate: { x: gate[0], y: gate[1] },
      pads,
      selectedPad: 0,
      mana: Math.max(60, levelDef.startMana + diff.manaBonus),
      score: 0,
      lives: diff.lives,
      maxLives: diff.lives,
      speedMult: 1,
      waveIndex: -1, // -1 berarti belum mulai gelombang 1
      totalWaves: levelDef.waves.length,
      waveCountdown: 5.5,
      spawners: [],
      enemies: [],
      projectiles: [],
      beams: [],
      rings: [],
      particles: [],
      floatTexts: [],
      stormCooldown: 0,
      stormFlash: 0,
      killStreak: 0,
      bestStreak: 0,
      resonance: 0,
      resonanceTimer: 0,
      resonanceCount: 0,
      gateFlash: 0,
      shake: 0,
      time: 0,
      done: false,
      outcome: null,
      kills: 0,
      builtCount: 0,
    };

    function hpScale() {
      return (1 + (levelDef.level - 1) * 0.052) * diff.hpMult;
    }

    function addFloat(x, y, text, color) {
      session.floatTexts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
    }

    function addRing(x, y, maxR, color, width) {
      session.rings.push({ x, y, r: 6, maxR, color, width: width || 2.5, life: 0.36, maxLife: 0.36 });
    }

    function spawnParticles(x, y, count, color, speed, size, kind) {
      for (let i = 0; i < count; i++) {
        const a = (i / Math.max(1, count)) * TAU + ((session.time * 17 + i * 1.37) % 0.9);
        const sp = speed * (0.45 + ((i * 0.37) % 0.7));
        session.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: size || 3,
          color,
          kind: kind || 'dot',
          rot: a,
          life: 0.35 + (i % 3) * 0.12,
          maxLife: 0.35 + (i % 3) * 0.12,
        });
      }
    }

    function towerStats(type, lv) {
      const def = TOWERS[type];
      const idx = Math.max(0, Math.min(2, lv - 1));
      const rateBoost = session.resonanceTimer > 0 ? 1.38 : 1;
      return {
        damage: def.damage[idx],
        rate: def.rate[idx] * rateBoost,
        range: def.range[idx],
        splash: def.splash[idx],
        slow: def.slow[idx],
        slowDur: def.slowDur[idx],
        pierce: def.pierce[idx],
        upgradeCost: lv < 3 ? def.cost[lv] : 0,
      };
    }

    function buildTower(padIndex, type) {
      if (session.done) return false;
      const pad = session.pads[padIndex];
      const def = TOWERS[type];
      if (!pad || pad.tower || !def) return false;
      const cost = def.cost[0];
      if (session.mana < cost) {
        emit('error');
        return false;
      }
      session.mana -= cost;
      pad.tower = {
        type,
        level: 1,
        invested: cost,
        angle: -Math.PI / 2,
        cooldown: 0.15,
        recoil: 0,
        kills: 0,
      };
      session.selectedPad = padIndex;
      session.builtCount += 1;
      addRing(pad.x, pad.y, 34, def.color, 2.5);
      spawnParticles(pad.x, pad.y, 10, def.accent, 68, 3.2, 'build');
      addFloat(pad.x, pad.y - 18, '-' + cost, '#ffd875');
      emit('sound', 'gema-build');
      return true;
    }

    function upgradeTower(padIndex) {
      if (session.done) return false;
      const pad = session.pads[padIndex];
      if (!pad || !pad.tower || pad.tower.level >= 3) return false;
      const def = TOWERS[pad.tower.type];
      const cost = def.cost[pad.tower.level];
      if (session.mana < cost) {
        emit('error');
        return false;
      }
      session.mana -= cost;
      pad.tower.level += 1;
      pad.tower.invested += cost;
      addRing(pad.x, pad.y, 44, '#ffe785', 3);
      spawnParticles(pad.x, pad.y, 14, '#ffe785', 85, 3.6, 'crown');
      addFloat(pad.x, pad.y - 20, 'Lv ' + pad.tower.level + '!', '#a8ffcb');
      emit('sound', 'gema-up');
      return true;
    }

    function sellRefund(tower) {
      return Math.floor(tower.invested * 0.7);
    }

    function sellTower(padIndex) {
      if (session.done) return false;
      const pad = session.pads[padIndex];
      if (!pad || !pad.tower) return false;
      const refund = sellRefund(pad.tower);
      session.mana += refund;
      pad.tower = null;
      addRing(pad.x, pad.y, 30, '#ffd36b', 2);
      spawnParticles(pad.x, pad.y, 10, '#ffd36b', 62, 3, 'dot');
      addFloat(pad.x, pad.y - 18, '+' + refund + ' Mana', '#ffe484');
      emit('sound', 'gema-sell');
      return true;
    }

    function canCallWave() {
      if (session.done) return false;
      if (session.waveIndex >= session.totalWaves - 1) return false;
      // Boleh panggil lebih cepat bila sedang countdown atau tidak ada spawner aktif di gelombang sekarang
      return session.spawners.length === 0;
    }

    function launchNextWave(early) {
      if (session.done || session.waveIndex >= session.totalWaves - 1) return false;
      if (early && !canCallWave()) return false;
      let bonus = 0;
      if (early && session.waveCountdown > 0.2) {
        bonus = Math.round(12 + session.waveCountdown * 3.2);
        session.mana += bonus;
        session.score += Math.round(25 * diff.scoreMult);
        addFloat(W * 0.5, 58, 'Gelombang Cepat! +' + bonus + ' Mana', '#9dffcb');
      }
      session.waveIndex += 1;
      session.waveCountdown = 0;
      const waveDef = levelDef.waves[session.waveIndex];
      for (let i = 0; i < waveDef.length; i++) {
        const g = waveDef[i];
        session.spawners.push({
          type: g.type,
          remaining: g.count,
          interval: g.interval,
          path: Math.min(paths.length - 1, g.path),
          timer: g.delay,
        });
      }
      emit('wave', session.waveIndex + 1);
      if (early) emit('sound', 'click');
      return true;
    }

    function activateStorm() {
      if (session.done || session.stormCooldown > 0) return false;
      session.stormCooldown = STORM_COOLDOWN;
      session.stormFlash = 0.75;
      session.shake = 0.35;
      const dmg = Math.round(48 + levelDef.level * 15);
      addRing(W * 0.5, MAP_H * 0.48, 300, '#72ffbc', 6);
      addRing(W * 0.5, MAP_H * 0.48, 220, '#ffe37a', 4);
      for (let i = 0; i < session.enemies.length; i++) {
        const e = session.enemies[i];
        if (e.dead) continue;
        applySlow(e, 0.5, 3.2);
        damageEnemy(e, dmg, 'storm', null);
        spawnParticles(e.x, e.y, 6, '#96ffce', 75, 3.2, 'crown');
      }
      addFloat(W * 0.5, MAP_H * 0.42, 'BADAI GEMA!', '#fff2a6');
      emit('sound', 'gema-storm');
      return true;
    }

    function activateResonance(autoTriggered) {
      if (session.done || session.resonanceTimer > 0) return false;
      if (!autoTriggered && session.resonance < RESONANCE_MIN_MANUAL) return false;
      const ratio = Math.min(1, session.resonance / RESONANCE_MAX);
      session.resonanceTimer = autoTriggered ? RESONANCE_DURATION : 4.5 + 3.0 * ratio;
      session.resonance = 0;
      session.resonanceCount += 1;
      const manaGift = Math.round(12 + ratio * 10);
      session.mana += manaGift;
      session.score += Math.round(60 * diff.scoreMult);
      session.shake = Math.max(session.shake, 0.22);
      addRing(W * 0.5, MAP_H * 0.5, 240, '#ffe378', 4.5);
      for (let i = 0; i < session.pads.length; i++) {
        const pad = session.pads[i];
        if (pad.tower) {
          addRing(pad.x, pad.y, 52, '#ffe57f', 2.8);
          spawnParticles(pad.x, pad.y, 7, '#a8ffcb', 72, 3, 'crown');
        }
      }
      addFloat(W * 0.5, MAP_H * 0.34, 'GELOMBANG GEMA! +' + manaGift + ' Mana', '#ffe87c');
      emit('sound', 'gema-resonance');
      return true;
    }

    function toggleSpeed() {
      session.speedMult = session.speedMult === 1 ? 2 : 1;
      emit('sound', 'click');
      return session.speedMult;
    }

    function applySlow(enemy, amount, duration) {
      const def = ENEMIES[enemy.type];
      const clamped = Math.min(def.maxSlow, amount);
      if (clamped >= enemy.slowAmount || enemy.slowTimer <= 0) {
        enemy.slowAmount = Math.max(enemy.slowAmount, clamped);
      }
      enemy.slowTimer = Math.max(enemy.slowTimer, duration);
    }

    function damageEnemy(enemy, rawDamage, sourceType, tower) {
      if (enemy.dead) return;
      const def = ENEMIES[enemy.type];
      let dmg = rawDamage;
      if (sourceType === 'beam') {
        // Menara Sinar menembus armor & ekstra efektif terhadap Golem, Bos, dan Titan
        if (enemy.type === 'golem' || enemy.type === 'boss' || enemy.type === 'titan') dmg *= 1.28;
      } else if (def.armor > 0) {
        dmg *= 1 - def.armor;
      }
      enemy.hp -= dmg;
      enemy.hitFlash = 0.14;
      if (enemy.hp <= 0) {
        enemy.dead = true;
        session.kills += 1;
        session.killStreak += 1;
        if (session.killStreak > session.bestStreak) session.bestStreak = session.killStreak;
        const overdrive = session.resonanceTimer > 0;
        const bonusMana = overdrive ? Math.max(3, Math.round(def.mana * 0.25)) : 0;
        const totalMana = def.mana + bonusMana;
        session.mana += totalMana;
        const pts = Math.round(def.score * diff.scoreMult * (overdrive ? 1.5 : 1));
        session.score += pts;
        if (tower) tower.kills += 1;
        const isBig = enemy.type === 'boss' || enemy.type === 'titan';
        spawnParticles(enemy.x, enemy.y, isBig ? 26 : 9, def.accent, isBig ? 138 : 72, isBig ? 4.5 : 3, 'dot');
        addFloat(enemy.x, enemy.y - 10, '+' + totalMana + (overdrive ? '✦' : ''), overdrive ? '#a8ffcb' : '#ffe67d');
        if (isBig) {
          addRing(enemy.x, enemy.y, enemy.type === 'titan' ? 96 : 75, '#ffdf6b', 4.5);
          session.shake = Math.max(session.shake, 0.34);
        }
        if (!overdrive) {
          const gain =
            (enemy.type === 'titan' ? 40 : enemy.type === 'boss' ? 28 : enemy.type === 'golem' ? 14 : enemy.type === 'healer' ? 11 : 7) +
            Math.min(6, Math.floor(session.killStreak / 4));
          session.resonance = Math.min(RESONANCE_MAX, session.resonance + gain);
          if (session.resonance >= RESONANCE_MAX) {
            activateResonance(true);
          }
        }
      }
    }

    function spawnEnemy(type, pathIdx) {
      const def = ENEMIES[type];
      const compiled = paths[pathIdx];
      const maxHp = Math.round(def.hp * hpScale());
      const start = samplePath(compiled, 0);
      session.enemies.push({
        id: nextEnemyId++,
        type,
        pathIdx,
        dist: 0,
        progress: 0,
        x: start.x,
        y: start.y,
        angle: start.angle,
        hp: maxHp,
        maxHp,
        speed: def.speed * diff.speedMult,
        radius: def.radius,
        slowAmount: 0,
        slowTimer: 0,
        healTimer: def.healPeriod ? def.healPeriod * 0.65 : 0,
        hitFlash: 0,
        dead: false,
        escaped: false,
      });
    }

    function pickTarget(pad, stats) {
      let best = null;
      let bestScore = -1;
      const preferUnslowed = pad.tower.type === 'ice';
      for (let i = 0; i < session.enemies.length; i++) {
        const e = session.enemies[i];
        if (e.dead || e.escaped) continue;
        const d = Math.hypot(e.x - pad.x, e.y - pad.y);
        if (d > stats.range + e.radius * 0.4) continue;
        let score = e.progress;
        if (preferUnslowed && e.slowTimer <= 0.1) score += 2.0;
        if (pad.tower.type === 'beam' && (e.type === 'boss' || e.type === 'titan' || e.type === 'golem')) score += 0.35;
        if (score > bestScore) {
          bestScore = score;
          best = e;
        }
      }
      return best;
    }

    function fireTower(pad, target, stats) {
      const tower = pad.tower;
      const def = TOWERS[tower.type];
      tower.angle = Math.atan2(target.y - pad.y, target.x - pad.x);
      tower.cooldown = 1 / stats.rate;
      tower.recoil = 1;

      const muzzleX = pad.x + Math.cos(tower.angle) * 16;
      const muzzleY = pad.y + Math.sin(tower.angle) * 16;
      spawnParticles(muzzleX, muzzleY, 3, def.accent, 45, 2.3, 'crown');
      emit('shot', def.sound);

      if (tower.type === 'beam') {
        // Laser instan menembus target dan musuh di sepanjang garis sinar
        const dx = target.x - pad.x;
        const dy = target.y - pad.y;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist;
        const uy = dy / dist;
        const beamLen = Math.min(stats.range + 22, dist + 54);
        const endX = pad.x + ux * beamLen;
        const endY = pad.y + uy * beamLen;

        damageEnemy(target, stats.damage, 'beam', tower);
        spawnParticles(target.x, target.y, 6, def.accent, 68, 2.8, 'dot');

        // Bonus tembus ke musuh tambahan sepanjang garis sinar
        let extraHits = 0;
        for (let i = 0; i < session.enemies.length && extraHits < stats.pierce; i++) {
          const other = session.enemies[i];
          if (other === target || other.dead || other.escaped) continue;
          const segDist = distToSegment(other.x, other.y, muzzleX, muzzleY, endX, endY);
          if (segDist <= other.radius + 11) {
            damageEnemy(other, stats.damage * 0.65, 'beam', tower);
            spawnParticles(other.x, other.y, 4, def.color, 55, 2.5, 'dot');
            extraHits += 1;
          }
        }

        session.beams.push({
          x1: muzzleX,
          y1: muzzleY,
          x2: endX,
          y2: endY,
          color: def.color,
          accent: def.accent,
          width: 3 + tower.level * 1.1,
          life: 0.16,
          maxLife: 0.16,
        });
      } else {
        session.projectiles.push({
          type: tower.type,
          tower,
          x: muzzleX,
          y: muzzleY,
          tx: target.x,
          ty: target.y,
          target,
          speed: def.projSpeed,
          damage: stats.damage,
          splash: stats.splash,
          slow: stats.slow,
          slowDur: stats.slowDur,
          color: def.color,
          accent: def.accent,
          done: false,
        });
      }
    }

    function explodeProjectile(p) {
      p.done = true;
      if (p.splash > 0) {
        addRing(p.x, p.y, p.splash, p.color, p.type === 'thunder' ? 3.5 : 2.5);
        spawnParticles(p.x, p.y, p.type === 'thunder' ? 12 : 8, p.accent, p.type === 'thunder' ? 95 : 65, 3, 'dot');
        for (let i = 0; i < session.enemies.length; i++) {
          const e = session.enemies[i];
          if (e.dead || e.escaped) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d <= p.splash + e.radius) {
            const falloff = p.type === 'thunder' ? 1 - (d / (p.splash + e.radius + 1)) * 0.35 : 1;
            damageEnemy(e, p.damage * falloff, p.type, p.tower);
            if (p.slow > 0) applySlow(e, p.slow, p.slowDur);
          }
        }
      } else {
        if (p.target && !p.target.dead && !p.target.escaped) {
          damageEnemy(p.target, p.damage, p.type, p.tower);
        }
        spawnParticles(p.x, p.y, 4, p.accent, 52, 2.4, 'dot');
      }
    }

    function finishRound(won) {
      if (session.done) return;
      session.done = true;
      let stars = 0;
      if (won) {
        const lifeBonus = session.lives * 40;
        const manaBonus = Math.floor(session.mana * 1.5);
        session.score += Math.round((lifeBonus + manaBonus) * diff.scoreMult);
        if (session.lives >= session.maxLives) stars = 3;
        else if (session.lives / session.maxLives >= 0.7) stars = 2;
        else stars = 1;
      }
      session.score = Math.max(0, Math.round(session.score));
      session.outcome = {
        result: won ? 'win' : 'lose',
        stars,
        score: session.score,
        lives: session.lives,
        maxLives: session.maxLives,
        kills: session.kills,
      };
      emit('finish', session.outcome);
    }

    function stepOnce(dt) {
      if (session.done) return;
      session.time += dt;
      if (session.stormCooldown > 0) session.stormCooldown = Math.max(0, session.stormCooldown - dt);
      if (session.stormFlash > 0) session.stormFlash = Math.max(0, session.stormFlash - dt);
      if (session.resonanceTimer > 0) session.resonanceTimer = Math.max(0, session.resonanceTimer - dt);
      if (session.gateFlash > 0) session.gateFlash = Math.max(0, session.gateFlash - dt);
      if (session.shake > 0) session.shake = Math.max(0, session.shake - dt);

      // Gelombang & Spawner
      if (session.spawners.length > 0) {
        for (let i = session.spawners.length - 1; i >= 0; i--) {
          const sp = session.spawners[i];
          sp.timer -= dt;
          if (sp.timer <= 0) {
            spawnEnemy(sp.type, sp.path);
            sp.remaining -= 1;
            if (sp.remaining <= 0) session.spawners.splice(i, 1);
            else sp.timer += sp.interval;
          }
        }
      } else if (session.waveIndex < session.totalWaves - 1) {
        // Jika belum mulai atau gelombang sebelumnya sudah selesai keluar, hitung mundur
        if (session.waveIndex === -1 || session.enemies.length === 0) {
          session.waveCountdown -= dt;
          if (session.waveCountdown <= 0) {
            launchNextWave(false);
          }
        }
      }

      // Saat spawner habis & masih ada gelombang berikutnya & musuh masih ada di peta, siapkan countdown
      if (session.spawners.length === 0 && session.waveIndex >= 0 && session.waveIndex < session.totalWaves - 1 && session.waveCountdown <= 0 && session.enemies.length === 0) {
        session.waveCountdown = 6.5;
      }

      // Update musuh
      for (let i = 0; i < session.enemies.length; i++) {
        const e = session.enemies[i];
        if (e.dead || e.escaped) continue;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.slowTimer > 0) {
          e.slowTimer -= dt;
          if (e.slowTimer <= 0) {
            e.slowTimer = 0;
            e.slowAmount = 0;
          }
        }

        // Kunang Penyembuh memulihkan musuh sekitar
        const def = ENEMIES[e.type];
        if (def.healPeriod) {
          e.healTimer -= dt;
          if (e.healTimer <= 0) {
            e.healTimer = def.healPeriod;
            let healedAny = false;
            for (let j = 0; j < session.enemies.length; j++) {
              const ally = session.enemies[j];
              if (ally.dead || ally.escaped || ally.hp >= ally.maxHp) continue;
              if (Math.hypot(ally.x - e.x, ally.y - e.y) <= def.healRadius) {
                const amount = Math.min(48, Math.round(ally.maxHp * def.healPct));
                ally.hp = Math.min(ally.maxHp, ally.hp + amount);
                healedAny = true;
              }
            }
            if (healedAny) {
              addRing(e.x, e.y, def.healRadius, '#8eff6a', 2);
            }
          }
        }

        const compiled = paths[e.pathIdx];
        const curSpeed = e.speed * (1 - e.slowAmount);
        e.dist += curSpeed * dt;
        e.progress = e.dist / compiled.length;
        const pos = samplePath(compiled, e.dist);
        e.x = pos.x;
        e.y = pos.y;
        e.angle = pos.angle;

        if (e.dist >= compiled.length) {
          e.escaped = true;
          session.lives = Math.max(0, session.lives - def.leak);
          session.killStreak = 0;
          if (session.resonanceTimer <= 0) {
            session.resonance = Math.max(0, session.resonance - 35);
          }
          session.gateFlash = 0.45;
          session.shake = Math.max(session.shake, 0.25);
          addRing(session.gate.x, session.gate.y, 48, '#ff5263', 3.5);
          addFloat(session.gate.x, session.gate.y - 24, '-' + def.leak + ' Nyawa', '#ff7b89');
          emit('sound', 'gema-leak');
          if (session.lives <= 0) {
            finishRound(false);
            return;
          }
        }
      }

      // Bersihkan musuh yang mati/lolos
      for (let i = session.enemies.length - 1; i >= 0; i--) {
        if (session.enemies[i].dead || session.enemies[i].escaped) {
          session.enemies.splice(i, 1);
        }
      }

      // Update menara
      for (let i = 0; i < session.pads.length; i++) {
        const pad = session.pads[i];
        if (!pad.tower) continue;
        const t = pad.tower;
        if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 5.5);
        if (t.cooldown > 0) t.cooldown -= dt;
        const stats = towerStats(t.type, t.level);
        const target = pickTarget(pad, stats);
        if (target) {
          t.angle = Math.atan2(target.y - pad.y, target.x - pad.x);
          if (t.cooldown <= 0) {
            fireTower(pad, target, stats);
          }
        }
      }

      // Update proyektil
      for (let i = session.projectiles.length - 1; i >= 0; i--) {
        const p = session.projectiles[i];
        if (p.target && !p.target.dead && !p.target.escaped) {
          p.tx = p.target.x;
          p.ty = p.target.y;
        }
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const d = Math.hypot(dx, dy);
        const step = p.speed * dt;
        if (d <= step + 6) {
          p.x = p.tx;
          p.y = p.ty;
          explodeProjectile(p);
        } else {
          p.x += (dx / d) * step;
          p.y += (dy / d) * step;
        }
        if (p.done) session.projectiles.splice(i, 1);
      }

      // Bersihkan musuh yang mati akibat proyektil frame ini
      for (let i = session.enemies.length - 1; i >= 0; i--) {
        if (session.enemies[i].dead || session.enemies[i].escaped) {
          session.enemies.splice(i, 1);
        }
      }

      // Update efek visual sementara
      for (let i = session.beams.length - 1; i >= 0; i--) {
        session.beams[i].life -= dt;
        if (session.beams[i].life <= 0) session.beams.splice(i, 1);
      }
      for (let i = session.rings.length - 1; i >= 0; i--) {
        const r = session.rings[i];
        r.life -= dt;
        r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife));
        if (r.life <= 0) session.rings.splice(i, 1);
      }
      for (let i = session.particles.length - 1; i >= 0; i--) {
        const pt = session.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.rot += dt * 4;
        if (pt.life <= 0) session.particles.splice(i, 1);
      }
      for (let i = session.floatTexts.length - 1; i >= 0; i--) {
        const ft = session.floatTexts[i];
        ft.life -= dt;
        ft.y -= 26 * dt;
        if (ft.life <= 0) session.floatTexts.splice(i, 1);
      }

      // Cek kemenangan: semua gelombang sudah diluncurkan, spawner kosong, dan musuh habis
      if (
        !session.done &&
        session.waveIndex === session.totalWaves - 1 &&
        session.spawners.length === 0 &&
        session.enemies.length === 0 &&
        session.lives > 0
      ) {
        finishRound(true);
      }
    }

    function update(dt) {
      const steps = session.speedMult === 2 ? 2 : 1;
      for (let i = 0; i < steps && !session.done; i++) {
        stepOnce(dt);
      }
    }

    session.towerStats = towerStats;
    session.sellRefund = sellRefund;
    session.buildTower = buildTower;
    session.upgradeTower = upgradeTower;
    session.sellTower = sellTower;
    session.canCallWave = canCallWave;
    session.launchNextWave = launchNextWave;
    session.activateStorm = activateStorm;
    session.activateResonance = activateResonance;
    session.toggleSpeed = toggleSpeed;
    session.update = update;
    return session;
  }

  /* ---------- Antarmuka ---------- */

  const Supis = window.Supis;
  if (!Supis || typeof document === 'undefined') return;

  if (Supis.sound && Supis.sound.define) {
    Supis.sound.define({
      'gema-build': [['triangle', 330, 523, 0.08, 0.25, 0], ['sine', 659, 880, 0.12, 0.2, 0.05]],
      'gema-up': [['triangle', 440, 659, 0.09, 0.24, 0], ['triangle', 659, 988, 0.11, 0.22, 0.07], ['sine', 1319, 1568, 0.16, 0.18, 0.14]],
      'gema-sell': [['triangle', 740, 440, 0.08, 0.22, 0], ['sine', 520, 392, 0.11, 0.18, 0.06]],
      'gema-seed': [['triangle', 760, 420, 0.05, 0.15, 0]],
      'gema-ice': [['sine', 1240, 1780, 0.09, 0.14, 0], ['noise', 4600, 2600, 0.06, 0.12, 0.01]],
      'gema-boom': [['noise', 980, 150, 0.16, 0.28, 0], ['triangle', 175, 58, 0.17, 0.26, 0]],
      'gema-beam': [['sawtooth', 920, 1380, 0.1, 0.11, 0], ['sine', 1640, 1100, 0.12, 0.12, 0.01]],
      'gema-storm': [['noise', 650, 3100, 0.34, 0.26, 0], ['triangle', 260, 880, 0.28, 0.26, 0], ['sine', 1175, 1760, 0.3, 0.18, 0.16]],
      'gema-resonance': [['triangle', 523, 784, 0.1, 0.24, 0], ['sine', 784, 1175, 0.12, 0.22, 0.06], ['sine', 1175, 1760, 0.22, 0.2, 0.13]],
      'gema-leak': [['sawtooth', 240, 110, 0.2, 0.24, 0], ['noise', 1100, 260, 0.16, 0.26, 0]],
    });
  }

  let session = null;
  let hoverTowerIdx = -1;
  let hoverUpgrade = false;
  let lastShotAudio = 0;

  // Dekorasi rimba deterministik per level (pohon, batu lumut, jamur bercahaya, kunang)
  let foliage = [];
  let fireflies = [];

  function buildScenery(sess) {
    foliage = [];
    fireflies = [];
    let seed = sess.level * 1337 + 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 42; i++) {
      const x = 14 + rand() * (W - 28);
      const y = 44 + rand() * (MAP_H - 58);
      let clear = true;
      for (let p = 0; p < sess.paths.length && clear; p++) {
        const segs = sess.paths[p].segs;
        for (let s = 0; s < segs.length; s++) {
          if (distToSegment(x, y, segs[s].x1, segs[s].y1, segs[s].x2, segs[s].y2) < 34) {
            clear = false;
            break;
          }
        }
      }
      for (let k = 0; k < sess.pads.length && clear; k++) {
        if (Math.hypot(x - sess.pads[k].x, y - sess.pads[k].y) < 36) clear = false;
      }
      if (!clear) continue;
      foliage.push({
        x,
        y,
        r: 9 + rand() * 12,
        kind: rand() < 0.58 ? 'tree' : rand() < 0.84 ? 'mushroom' : 'fern',
        phase: rand() * TAU,
      });
    }

    for (let i = 0; i < 24; i++) {
      fireflies.push({
        x: rand() * W,
        y: 40 + rand() * (MAP_H - 50),
        r: 1.4 + rand() * 1.9,
        vx: (rand() - 0.5) * 14,
        vy: (rand() - 0.5) * 12,
        phase: rand() * TAU,
      });
    }
  }

  /* ---------- Tata Letak Tombol Panel Bawah (y: 565..680) ---------- */
  const BTN_RESONANCE = { x: 96, y: 571, w: 108, h: 30 };
  const BTN_STORM = { x: 208, y: 571, w: 102, h: 30 };
  const BTN_SPEED = { x: 314, y: 571, w: 54, h: 30 };
  const BTN_WAVE = { x: 372, y: 571, w: 100, h: 30 };

  const TOWER_CARDS = TOWER_KEYS.map((key, i) => ({
    key,
    x: 8 + i * 117,
    y: 608,
    w: 111,
    h: 65,
  }));

  const BTN_UPGRADE = { x: 214, y: 608, w: 138, h: 65 };
  const BTN_SELL = { x: 358, y: 608, w: 114, h: 65 };

  function inRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  function roundedRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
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

  const shell = Supis.mount({
    id: 'menara-gema',
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'wave', label: 'Gelombang', value: '1/4' },
    ],
    pausable: true,
    menuLabel: 'Kesulitan',
    intro: {
      title: 'Menara Gema',
      text: 'Bangun menara sihir, picu Gelombang Gema, dan lindungi Pohon Inti di 50 peta rimba bercahaya!',
    },
    options: [
      {
        id: 'diff',
        label: 'Kesulitan',
        value: 'normal',
        choices: [
          { value: 'easy', label: 'Santai' },
          { value: 'normal', label: 'Normal' },
          { value: 'hard', label: 'Tantangan' },
        ],
      },
    ],
    campaign,
    onStart({ options, level }) {
      startLevel(level, options.diff);
    },
    onReady() {
      previewLevel(shell.level, shell.options.diff);
    },
    onPause() {},
    onResume() {},
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Menara Gema');
  view.canvas.style.touchAction = 'none';

  function syncHud() {
    if (!session) return;
    shell.setHud('level', session.level + '/' + campaign.length);
    shell.setHud('score', session.score);
    const waveShown = Math.max(1, session.waveIndex + 1);
    shell.setHud('wave', waveShown + '/' + session.totalWaves);
  }

  function startLevel(levelNum, diffId) {
    hoverTowerIdx = -1;
    hoverUpgrade = false;
    session = createSession(levelNum, diffId, (ev, data) => {
      if (ev === 'sound') {
        Supis.sound.play(data);
      } else if (ev === 'shot') {
        const now = performance.now();
        if (now - lastShotAudio >= 65) {
          lastShotAudio = now;
          Supis.sound.play(data);
        }
      } else if (ev === 'error') {
        Supis.sound.play('error');
      } else if (ev === 'wave') {
        syncHud();
      } else if (ev === 'finish') {
        syncHud();
        const won = data.result === 'win';
        shell.finish({
          result: data.result,
          stars: data.stars,
          score: data.score,
          title: won ? 'Rimba Terjaga!' : 'Gerbang Jebol',
          message: won
            ? 'Level ' + session.level + ' tuntas dengan ' + data.lives + '/' + data.maxLives + ' nyawa tersisa dan skor ' + Supis.formatNumber(data.score) + '.'
            : 'Monster menembus Pohon Inti di gelombang ' + Math.max(1, session.waveIndex + 1) + '. Coba padukan Lentera Es dan Meriam Guntur!',
        });
      }
    });
    buildScenery(session);
    syncHud();
  }

  function previewLevel(levelNum, diffId) {
    hoverTowerIdx = -1;
    hoverUpgrade = false;
    session = createSession(levelNum, diffId);
    buildScenery(session);
    syncHud();
  }

  /* ---------- Kontrol Pointer & Sentuh ---------- */

  function handleTap(pt) {
    if (!session || shell.state !== 'playing' || session.done) return;

    // 1. Cek tombol baris atas panel
    if (inRect(pt, BTN_RESONANCE)) {
      session.activateResonance(false);
      return;
    }
    if (inRect(pt, BTN_STORM)) {
      session.activateStorm();
      return;
    }
    if (inRect(pt, BTN_SPEED)) {
      session.toggleSpeed();
      return;
    }
    if (inRect(pt, BTN_WAVE)) {
      session.launchNextWave(true);
      syncHud();
      return;
    }

    // 2. Cek tombol baris bawah panel (kontekstual tapak terpilih)
    if (pt.y >= MAP_H) {
      const pad = session.pads[session.selectedPad];
      if (!pad) return;
      if (!pad.tower) {
        for (let i = 0; i < TOWER_CARDS.length; i++) {
          if (inRect(pt, TOWER_CARDS[i])) {
            session.buildTower(session.selectedPad, TOWER_CARDS[i].key);
            return;
          }
        }
      } else {
        if (inRect(pt, BTN_UPGRADE)) {
          session.upgradeTower(session.selectedPad);
          return;
        }
        if (inRect(pt, BTN_SELL)) {
          session.sellTower(session.selectedPad);
          return;
        }
      }
      return;
    }

    // 3. Cek ketukan tapak bangunan di peta
    let bestIdx = -1;
    let bestDist = PAD_RADIUS + 8;
    for (let i = 0; i < session.pads.length; i++) {
      const p = session.pads[i];
      const d = Math.hypot(pt.x - p.x, pt.y - p.y);
      if (d <= bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      session.selectedPad = bestIdx;
      Supis.sound.play('click');
    }
  }

  view.canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    handleTap(view.toLogical(event));
  });

  view.canvas.addEventListener('pointermove', (event) => {
    if (!session || shell.state !== 'playing') return;
    const pt = view.toLogical(event);
    hoverTowerIdx = -1;
    hoverUpgrade = false;
    const pad = session.pads[session.selectedPad];
    if (pad && !pad.tower) {
      for (let i = 0; i < TOWER_CARDS.length; i++) {
        if (inRect(pt, TOWER_CARDS[i])) hoverTowerIdx = i;
      }
    } else if (pad && pad.tower) {
      hoverUpgrade = inRect(pt, BTN_UPGRADE);
    }
  });

  view.canvas.addEventListener('pointerleave', () => {
    hoverTowerIdx = -1;
    hoverUpgrade = false;
  });

  /* ---------- Kontrol Keyboard ---------- */

  shell.onKey((code, info) => {
    if (!session || session.done) return false;
    if (info.repeat) return false;

    if (code === 'ArrowRight' || code === 'Tab') {
      session.selectedPad = (session.selectedPad + 1) % session.pads.length;
      Supis.sound.play('click');
      return true;
    }
    if (code === 'ArrowLeft') {
      session.selectedPad = (session.selectedPad - 1 + session.pads.length) % session.pads.length;
      Supis.sound.play('click');
      return true;
    }
    if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3' || code === 'Digit4') {
      const idx = Number(code.charAt(5)) - 1;
      session.buildTower(session.selectedPad, TOWER_KEYS[idx]);
      return true;
    }
    if (code === 'KeyU') {
      session.upgradeTower(session.selectedPad);
      return true;
    }
    if (code === 'KeyS') {
      session.sellTower(session.selectedPad);
      return true;
    }
    if (code === 'Space') {
      session.activateStorm();
      return true;
    }
    if (code === 'KeyG') {
      session.activateResonance(false);
      return true;
    }
    if (code === 'KeyF') {
      session.toggleSpeed();
      return true;
    }
    if (code === 'KeyN') {
      session.launchNextWave(true);
      syncHud();
      return true;
    }
    return false;
  });

  /* ---------- Renderer Rimba Senja Bercahaya ---------- */

  function drawBackground(c, t) {
    // Lantai lumut zamrud gelap dengan gradien bercahaya lembut
    const bg = c.createLinearGradient(0, 0, 0, MAP_H);
    bg.addColorStop(0, '#0f241c');
    bg.addColorStop(0.5, '#143126');
    bg.addColorStop(1, '#17382b');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, MAP_H);

    // Semburat cahaya rimba halus
    const mist = c.createRadialGradient(W * 0.25, MAP_H * 0.22, 10, W * 0.25, MAP_H * 0.22, 210);
    mist.addColorStop(0, 'rgba(72, 232, 152, 0.11)');
    mist.addColorStop(1, 'rgba(72, 232, 152, 0)');
    c.fillStyle = mist;
    c.fillRect(0, 0, W, MAP_H);

    const mist2 = c.createRadialGradient(W * 0.78, MAP_H * 0.72, 10, W * 0.78, MAP_H * 0.72, 220);
    mist2.addColorStop(0, 'rgba(255, 209, 102, 0.09)');
    mist2.addColorStop(1, 'rgba(255, 209, 102, 0)');
    c.fillStyle = mist2;
    c.fillRect(0, 0, W, MAP_H);

    // Dekorasi rimba: pohon mini, jamur berpendar, pakis
    for (let i = 0; i < foliage.length; i++) {
      const f = foliage[i];
      if (f.kind === 'tree') {
        c.fillStyle = 'rgba(4, 15, 10, 0.36)';
        c.beginPath();
        c.arc(f.x + 2, f.y + 4, f.r, 0, TAU);
        c.fill();
        c.fillStyle = '#153b2b';
        c.beginPath();
        c.arc(f.x, f.y, f.r, 0, TAU);
        c.fill();
        c.fillStyle = '#1e523c';
        c.beginPath();
        c.arc(f.x - f.r * 0.22, f.y - f.r * 0.22, f.r * 0.68, 0, TAU);
        c.fill();
      } else if (f.kind === 'mushroom') {
        const glow = 0.45 + 0.35 * Math.sin(t * 2.2 + f.phase);
        c.fillStyle = 'rgba(98, 255, 198, ' + (glow * 0.35) + ')';
        c.beginPath();
        c.arc(f.x, f.y, f.r * 0.9, 0, TAU);
        c.fill();
        c.fillStyle = '#d4ffe8';
        c.fillRect(f.x - 1.5, f.y, 3, 5);
        c.fillStyle = '#4be8b8';
        c.beginPath();
        c.arc(f.x, f.y, 5.2, Math.PI, 0);
        c.closePath();
        c.fill();
      } else {
        c.strokeStyle = 'rgba(62, 168, 118, 0.45)';
        c.lineWidth = 1.6;
        for (let k = 0; k < 5; k++) {
          const a = f.phase + (k * TAU) / 5;
          c.beginPath();
          c.moveTo(f.x, f.y);
          c.lineTo(f.x + Math.cos(a) * f.r * 0.72, f.y + Math.sin(a) * f.r * 0.72);
          c.stroke();
        }
      }
    }
  }

  function drawPaths(c, sess, t) {
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';

    for (let p = 0; p < sess.paths.length; p++) {
      const pts = sess.paths[p].points;
      const trace = () => {
        c.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) c.moveTo(pts[i][0], pts[i][1]);
          else c.lineTo(pts[i][0], pts[i][1]);
        }
      };

      // Tepi lumut gelap
      trace();
      c.strokeStyle = '#091a13';
      c.lineWidth = 34;
      c.stroke();

      // Jalur batu hangat
      trace();
      c.strokeStyle = '#4b4538';
      c.lineWidth = 28;
      c.stroke();

      // Permukaan batu terang
      trace();
      c.strokeStyle = '#6b5f4b';
      c.lineWidth = 21;
      c.stroke();

      // Alur cahaya arah jalan
      trace();
      c.strokeStyle = 'rgba(255, 224, 140, 0.22)';
      c.lineWidth = 4;
      c.setLineDash([8, 14]);
      c.lineDashOffset = -t * 24;
      c.stroke();
      c.setLineDash([]);
    }

    // Gerbang Masuk Musuh di awal tiap jalur
    for (let p = 0; p < sess.paths.length; p++) {
      const start = sess.paths[p].points[0];
      const pulse = 1 + 0.12 * Math.sin(t * 4 + p);
      const grad = c.createRadialGradient(start[0], start[1], 3, start[0], start[1], 24 * pulse);
      grad.addColorStop(0, '#ff85b3');
      grad.addColorStop(0.5, '#8c2a6b');
      grad.addColorStop(1, 'rgba(140, 42, 107, 0)');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(start[0], start[1], 24 * pulse, 0, TAU);
      c.fill();

      c.strokeStyle = '#ffd1e3';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(start[0], start[1], 11 + Math.sin(t * 5) * 1.5, 0, TAU);
      c.stroke();
    }

    // Pohon / Gerbang Inti di akhir jalur
    const g = sess.gate;
    const hit = sess.gateFlash > 0;
    const glow = c.createRadialGradient(g.x, g.y, 4, g.x, g.y, 38);
    glow.addColorStop(0, hit ? 'rgba(255, 76, 98, 0.85)' : 'rgba(98, 255, 190, 0.72)');
    glow.addColorStop(1, 'rgba(98, 255, 190, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(g.x, g.y, 38, 0, TAU);
    c.fill();

    // Akar & mahkota kristal gerbang
    c.fillStyle = '#3c291b';
    c.strokeStyle = '#091b13';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(g.x, g.y, 18, 0, TAU);
    c.fill();
    c.stroke();

    c.fillStyle = hit ? '#ff5768' : '#45f0a8';
    c.beginPath();
    c.moveTo(g.x, g.y - 17);
    c.lineTo(g.x + 11, g.y - 2);
    c.lineTo(g.x, g.y + 13);
    c.lineTo(g.x - 11, g.y - 2);
    c.closePath();
    c.fill();
    c.strokeStyle = '#e3fff2';
    c.lineWidth = 1.6;
    c.stroke();

    c.fillStyle = '#ffffff';
    c.font = '700 11px Lexend, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(sess.lives), g.x, g.y - 1);

    c.restore();
  }

  function drawPadsAndTowers(c, sess, t) {
    const skin = Supis.skins && Supis.skins.data ? Supis.skins.data('menara-gema') : null;
    const selected = sess.pads[sess.selectedPad];

    // Lingkaran jangkauan tapak terpilih (digambar di bawah menara)
    if (selected) {
      let range = 0;
      let nextRange = 0;
      let color = '#6ef5b4';
      if (selected.tower) {
        const st = sess.towerStats(selected.tower.type, selected.tower.level);
        range = st.range;
        color = TOWERS[selected.tower.type].color;
        if (selected.tower.level < 3 && hoverUpgrade) {
          nextRange = sess.towerStats(selected.tower.type, selected.tower.level + 1).range;
        }
      } else {
        const previewKey = hoverTowerIdx >= 0 ? TOWER_KEYS[hoverTowerIdx] : TOWER_KEYS[0];
        range = TOWERS[previewKey].range[0];
        color = TOWERS[previewKey].color;
      }

      if (range > 0) {
        c.save();
        c.fillStyle = color + '1a';
        c.strokeStyle = color + 'aa';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(selected.x, selected.y, range, 0, TAU);
        c.fill();
        c.stroke();

        if (nextRange > range) {
          c.strokeStyle = '#ffe57f';
          c.setLineDash([6, 6]);
          c.beginPath();
          c.arc(selected.x, selected.y, nextRange, 0, TAU);
          c.stroke();
          c.setLineDash([]);
        }
        c.restore();
      }
    }

    // Gambar semua tapak & menara
    for (let i = 0; i < sess.pads.length; i++) {
      const pad = sess.pads[i];
      const isSel = i === sess.selectedPad;
      if (!pad.tower) {
        c.save();
        c.translate(pad.x, pad.y);
        // Tapak batu lumut bercahaya
        c.fillStyle = 'rgba(5, 16, 11, 0.42)';
        c.beginPath();
        c.arc(0, 3, 21, 0, TAU);
        c.fill();

        c.fillStyle = isSel ? '#245d43' : '#1b4031';
        c.strokeStyle = isSel ? '#ffe278' : '#4fa67c';
        c.lineWidth = isSel ? 2.6 : 1.6;
        c.beginPath();
        c.arc(0, 0, 20, 0, TAU);
        c.fill();
        c.stroke();

        // Tanda plus lembut
        c.strokeStyle = isSel ? '#fff3b8' : 'rgba(174, 245, 208, 0.65)';
        c.lineWidth = 2.4;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-6, 0);
        c.lineTo(6, 0);
        c.moveTo(0, -6);
        c.lineTo(0, 6);
        c.stroke();

        if (isSel) {
          const pulse = 23 + Math.sin(t * 6) * 2.2;
          c.strokeStyle = 'rgba(255, 232, 132, 0.85)';
          c.lineWidth = 1.6;
          c.beginPath();
          c.arc(0, 0, pulse, 0, TAU);
          c.stroke();
        }
        c.restore();
      } else if (skin) {
        if (sess.resonanceTimer > 0) {
          c.save();
          const pulse = Supis.reducedMotion ? 26 : 25 + Math.sin(t * 10 + i) * 3;
          c.strokeStyle = 'rgba(255, 232, 125, 0.85)';
          c.lineWidth = 2.4;
          c.beginPath();
          c.arc(pad.x, pad.y, pulse, 0, TAU);
          c.stroke();
          c.restore();
        }
        skin.drawTower(
          c,
          pad.x,
          pad.y,
          pad.tower.type,
          pad.tower.level,
          pad.tower.angle,
          pad.tower.recoil,
          t,
          isSel
        );
      }
    }
  }

  function drawEnemies(c, sess, t) {
    for (let i = 0; i < sess.enemies.length; i++) {
      const e = sess.enemies[i];
      const def = ENEMIES[e.type];
      c.save();
      c.translate(e.x, e.y);

      // Bayangan
      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.ellipse(0, e.radius * 0.65, e.radius * 0.9, e.radius * 0.45, 0, 0, TAU);
      c.fill();

      const wobble = Math.sin(t * 10 + e.id * 1.7);
      const fill = e.hitFlash > 0 ? '#ffffff' : e.slowTimer > 0 ? '#79e6ff' : def.color;

      if (e.type === 'beetle') {
        // Kumbang Lincah: badan oval berkaki bergerak cepat
        c.save();
        c.rotate(e.angle);
        c.strokeStyle = '#1b0b08';
        c.lineWidth = 1.6;
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(-3, s * 6);
          c.lineTo(-5 + wobble * 2, s * 11);
          c.moveTo(3, s * 6);
          c.lineTo(5 - wobble * 2, s * 11);
          c.stroke();
        }
        c.fillStyle = fill;
        c.beginPath();
        c.ellipse(0, 0, 10.5, 7.5, 0, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = def.accent;
        c.beginPath();
        c.arc(4, -2.5, 2, 0, TAU);
        c.arc(4, 2.5, 2, 0, TAU);
        c.fill();
        c.restore();
      } else if (e.type === 'slime') {
        // Lendir Rimba: tubuh kenyal berdenyut + mata lucu
        const sx = 1 + wobble * 0.08;
        const sy = 1 - wobble * 0.08;
        c.save();
        c.scale(sx, sy);
        c.fillStyle = fill;
        c.strokeStyle = '#092414';
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(0, 1, 11.5, Math.PI, 0);
        c.quadraticCurveTo(12, 10, 0, 10);
        c.quadraticCurveTo(-12, 10, -11.5, 1);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = '#072212';
        c.beginPath();
        c.arc(-3.8, 0, 2, 0, TAU);
        c.arc(3.8, 0, 2, 0, TAU);
        c.fill();
        c.fillStyle = def.accent;
        c.beginPath();
        c.arc(-4.5, -4, 2.5, 0, TAU);
        c.fill();
        c.restore();
      } else if (e.type === 'golem') {
        // Golem Batu: heksagon kekar berinti emas menyala
        c.save();
        c.translate(0, Math.abs(wobble) * -1.8);
        c.fillStyle = fill;
        c.strokeStyle = '#18212b';
        c.lineWidth = 2.2;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * TAU) / 6 + Math.PI / 6;
          const px = Math.cos(a) * 15;
          const py = Math.sin(a) * 14;
          if (k === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = def.accent;
        c.fillRect(-5, -3, 3.5, 3.5);
        c.fillRect(1.5, -3, 3.5, 3.5);
        c.beginPath();
        c.moveTo(0, 2);
        c.lineTo(4, 7);
        c.lineTo(0, 11);
        c.lineTo(-4, 7);
        c.closePath();
        c.fill();
        c.restore();
      } else if (e.type === 'healer') {
        // Kunang Penyembuh: sayap berpendar + simbol palang pemulih
        const flap = Math.sin(t * 16 + e.id) * 0.4;
        c.fillStyle = 'rgba(180, 255, 145, 0.42)';
        c.beginPath();
        c.ellipse(-9, -3, 7, 3.6, -0.4 + flap, 0, TAU);
        c.ellipse(9, -3, 7, 3.6, 0.4 - flap, 0, TAU);
        c.fill();
        c.fillStyle = fill;
        c.strokeStyle = '#14380c';
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(0, 0, 10.5, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = '#ffffff';
        c.fillRect(-1.8, -5.2, 3.6, 10.4);
        c.fillRect(-5.2, -1.8, 10.4, 3.6);
      } else {
        // Raja Gelombang atau Titan Gema (Bos raksasa bermahkota berduri)
        const isTitan = e.type === 'titan';
        const scale = isTitan ? 1.24 : 1;
        c.save();
        c.translate(0, Math.abs(wobble) * -2);
        c.scale(scale, scale);
        const aura = c.createRadialGradient(0, 0, 8, 0, 0, isTitan ? 32 : 28);
        aura.addColorStop(0, isTitan ? 'rgba(255, 215, 75, 0.65)' : 'rgba(255, 66, 123, 0.55)');
        aura.addColorStop(1, 'rgba(255, 66, 123, 0)');
        c.fillStyle = aura;
        c.beginPath();
        c.arc(0, 0, isTitan ? 32 : 28, 0, TAU);
        c.fill();

        if (isTitan) {
          c.strokeStyle = 'rgba(255, 231, 107, 0.72)';
          c.lineWidth = 1.8;
          c.beginPath();
          c.arc(0, 0, 23, t * 2, t * 2 + Math.PI * 1.3);
          c.stroke();
        }

        c.fillStyle = fill;
        c.strokeStyle = '#240511';
        c.lineWidth = 2.4;
        c.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? 20 : 15;
          const a = (k * TAU) / 10 - Math.PI / 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (k === 0) c.moveTo(px, py);
          else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.stroke();

        // Mahkota emas bos
        c.fillStyle = def.accent;
        c.beginPath();
        c.moveTo(-9, -12);
        c.lineTo(-10, -21);
        c.lineTo(-4, -16);
        c.lineTo(0, -24);
        c.lineTo(4, -16);
        c.lineTo(10, -21);
        c.lineTo(9, -12);
        c.closePath();
        c.fill();
        c.stroke();

        // Mata menyala
        c.fillStyle = '#fff5b8';
        c.beginPath();
        c.arc(-5.5, -2, 3.2, 0, TAU);
        c.arc(5.5, -2, 3.2, 0, TAU);
        c.fill();
        c.restore();
      }

      // Indikator kristal es saat melambat
      if (e.slowTimer > 0) {
        c.strokeStyle = '#b8f5ff';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(0, 0, e.radius + 3, 0, TAU);
        c.stroke();
      }

      // Bar HP jelas di atas musuh
      const isBossSize = e.type === 'boss' || e.type === 'titan';
      const bw = e.type === 'titan' ? 48 : e.type === 'boss' ? 40 : 24;
      const bh = isBossSize ? 5.5 : 4;
      const bx = -bw / 2;
      const by = -e.radius - (isBossSize ? 14 : 9);
      const pct = Math.max(0, Math.min(1, e.hp / e.maxHp));
      c.fillStyle = 'rgba(6, 16, 12, 0.82)';
      c.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      c.fillStyle = pct > 0.5 ? '#5ef295' : pct > 0.25 ? '#ffd24d' : '#ff5263';
      c.fillRect(bx, by, bw * pct, bh);

      c.restore();
    }
  }

  function drawCombatFx(c, sess) {
    const skin = Supis.skins && Supis.skins.data ? Supis.skins.data('menara-gema') : null;

    // Sinar Laser Menara Sinar
    for (let i = 0; i < sess.beams.length; i++) {
      const b = sess.beams[i];
      const alpha = Math.max(0, b.life / b.maxLife);
      c.save();
      c.globalAlpha = alpha;
      c.lineCap = 'round';
      c.strokeStyle = b.color;
      c.lineWidth = b.width * 2.2;
      c.beginPath();
      c.moveTo(b.x1, b.y1);
      c.lineTo(b.x2, b.y2);
      c.stroke();

      c.strokeStyle = b.accent;
      c.lineWidth = b.width * 0.85;
      c.stroke();
      c.restore();
    }

    // Proyektil
    for (let i = 0; i < sess.projectiles.length; i++) {
      const p = sess.projectiles[i];
      c.save();
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.type === 'thunder' ? 6 : p.type === 'ice' ? 5 : 4, 0, TAU);
      c.fill();
      c.fillStyle = p.accent;
      c.beginPath();
      c.arc(p.x - 1, p.y - 1, 2.2, 0, TAU);
      c.fill();
      c.restore();
    }

    // Cincin gelombang kejut / es / penyembuh
    for (let i = 0; i < sess.rings.length; i++) {
      const r = sess.rings[i];
      c.save();
      c.globalAlpha = Math.max(0, r.life / r.maxLife);
      c.strokeStyle = r.color;
      c.lineWidth = r.width;
      c.beginPath();
      c.arc(r.x, r.y, Math.max(1, r.r), 0, TAU);
      c.stroke();
      c.restore();
    }

    // Partikel (memakai bentuk khas skin!)
    for (let i = 0; i < sess.particles.length; i++) {
      if (skin) {
        skin.drawShotParticle(c, sess.particles[i]);
      } else {
        const pt = sess.particles[i];
        c.fillStyle = pt.color;
        c.beginPath();
        c.arc(pt.x, pt.y, pt.size, 0, TAU);
        c.fill();
      }
    }

    // Kilatan Badai Gema
    if (sess.stormFlash > 0) {
      c.fillStyle = 'rgba(116, 255, 194, ' + (sess.stormFlash * 0.32) + ')';
      c.fillRect(0, 0, W, MAP_H);
    }

    // Teks melayang (+Mana, Lv up, Badai Gema)
    c.save();
    c.font = '700 12px Lexend, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < sess.floatTexts.length; i++) {
      const ft = sess.floatTexts[i];
      c.globalAlpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      c.fillStyle = '#071b12';
      c.fillText(ft.text, ft.x + 1, ft.y + 1);
      c.fillStyle = ft.color;
      c.fillText(ft.text, ft.x, ft.y);
    }
    c.restore();
  }

  function drawFireflies(c, t) {
    c.save();
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      const fx = ((f.x + Math.sin(t * 0.7 + f.phase) * 18 + t * f.vx) % W + W) % W;
      const fy = 40 + ((((f.y - 40 + Math.cos(t * 0.9 + f.phase) * 14 + t * f.vy) % (MAP_H - 50)) + (MAP_H - 50)) % (MAP_H - 50));
      const a = 0.25 + 0.65 * Math.abs(Math.sin(t * 2.1 + f.phase));
      c.globalAlpha = a;
      c.fillStyle = '#f8ff9c';
      c.beginPath();
      c.arc(fx, fy, f.r, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawTopBanner(c, sess) {
    c.save();
    roundedRect(c, 8, 6, W - 16, 28, 9);
    c.fillStyle = 'rgba(8, 26, 19, 0.82)';
    c.fill();
    c.strokeStyle = 'rgba(116, 224, 166, 0.32)';
    c.lineWidth = 1.2;
    c.stroke();

    // Nyawa Gerbang
    c.fillStyle = sess.lives <= 3 ? '#ff6978' : '#73f7b0';
    c.font = '700 12px Lexend, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('♥ ' + sess.lives + '/' + sess.maxLives, 18, 20);

    // Nama Peta di tengah
    c.fillStyle = '#eefcf5';
    c.textAlign = 'center';
    c.fillText('Lv ' + sess.level + ' · ' + sess.levelDef.name, W * 0.5, 20);

    // Status kanan: persiapan atau kesulitan
    c.textAlign = 'right';
    if (sess.waveCountdown > 0.1 && sess.waveIndex < sess.totalWaves - 1) {
      c.fillStyle = '#ffe078';
      c.fillText('Mulai ' + Math.ceil(sess.waveCountdown) + 'd', W - 18, 20);
    } else {
      c.fillStyle = '#9fe3c2';
      c.fillText(sess.diff.label, W - 18, 20);
    }
    c.restore();
  }

  function drawMiniTowerIcon(c, type, x, y) {
    const def = TOWERS[type];
    c.save();
    c.translate(x, y);
    c.fillStyle = def.color;
    c.strokeStyle = '#071a12';
    c.lineWidth = 1.4;
    if (type === 'seed') {
      c.beginPath();
      c.arc(0, 0, 8, 0, TAU);
      c.fill();
      c.stroke();
      c.fillStyle = def.accent;
      c.beginPath();
      c.arc(-2.5, -2.5, 2.5, 0, TAU);
      c.fill();
    } else if (type === 'ice') {
      c.beginPath();
      c.moveTo(0, -9);
      c.lineTo(8, 0);
      c.lineTo(0, 9);
      c.lineTo(-8, 0);
      c.closePath();
      c.fill();
      c.stroke();
    } else if (type === 'thunder') {
      c.beginPath();
      c.moveTo(2, -9);
      c.lineTo(-7, 1);
      c.lineTo(0, 1);
      c.lineTo(-2, 9);
      c.lineTo(7, -1);
      c.lineTo(0, -1);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(0, -9);
      c.lineTo(9, 7);
      c.lineTo(-9, 7);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = def.accent;
      c.beginPath();
      c.arc(0, 1, 2.5, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawPanel(c, sess, t) {
    c.save();
    // Latar panel bawah
    const pGrad = c.createLinearGradient(0, MAP_H, 0, H);
    pGrad.addColorStop(0, '#0c231a');
    pGrad.addColorStop(1, '#071610');
    c.fillStyle = pGrad;
    c.fillRect(0, MAP_H, W, H - MAP_H);

    // Garis pemisah emas-zamrud
    c.fillStyle = '#2ec27e';
    c.fillRect(0, MAP_H, W, 2.5);

    // 1. Saldo Mana (kiri atas panel)
    roundedRect(c, 8, 571, 84, 30, 8);
    c.fillStyle = '#123627';
    c.fill();
    c.strokeStyle = '#398a64';
    c.lineWidth = 1.4;
    c.stroke();

    c.fillStyle = '#ffe066';
    c.beginPath();
    c.moveTo(20, 578);
    c.lineTo(26, 586);
    c.lineTo(20, 594);
    c.lineTo(14, 586);
    c.closePath();
    c.fill();

    c.fillStyle = '#fff4c4';
    c.font = '700 12px Lexend, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(String(sess.mana), 32, 586);

    // 1b. Tombol Gelombang Gema (Resonance Overdrive)
    const resActive = sess.resonanceTimer > 0;
    const resCanFire = !resActive && sess.resonance >= RESONANCE_MIN_MANUAL;
    roundedRect(c, BTN_RESONANCE.x, BTN_RESONANCE.y, BTN_RESONANCE.w, BTN_RESONANCE.h, 8);
    c.fillStyle = resActive ? '#8f5d0e' : resCanFire ? '#1f6e52' : '#132a20';
    c.fill();
    c.strokeStyle = resActive || resCanFire ? '#ffe378' : '#355c4a';
    c.lineWidth = resActive || resCanFire ? 2 : 1.3;
    c.stroke();
    c.save();
    c.clip();
    const resPct = resActive ? sess.resonanceTimer / RESONANCE_DURATION : sess.resonance / RESONANCE_MAX;
    c.fillStyle = resActive ? 'rgba(255, 224, 102, 0.38)' : 'rgba(98, 255, 190, 0.28)';
    c.fillRect(BTN_RESONANCE.x, BTN_RESONANCE.y, BTN_RESONANCE.w * Math.max(0, Math.min(1, resPct)), BTN_RESONANCE.h);
    c.restore();
    c.fillStyle = resActive || resCanFire ? '#fff9d6' : '#9cc4b0';
    c.font = '700 11px Lexend, sans-serif';
    c.textAlign = 'center';
    c.fillText(
      resActive ? '✦ GEMA ' + Math.ceil(sess.resonanceTimer) + 'd' : '✦ Gema ' + Math.round(sess.resonance) + '%',
      BTN_RESONANCE.x + BTN_RESONANCE.w / 2,
      BTN_RESONANCE.y + 15.5
    );

    // 2. Tombol Badai Gema
    const stormReady = sess.stormCooldown <= 0;
    roundedRect(c, BTN_STORM.x, BTN_STORM.y, BTN_STORM.w, BTN_STORM.h, 8);
    c.fillStyle = stormReady ? '#1f7a52' : '#142c22';
    c.fill();
    c.strokeStyle = stormReady ? '#ffe278' : '#355c4a';
    c.lineWidth = stormReady ? 2 : 1.3;
    c.stroke();
    if (!stormReady) {
      const pct = 1 - sess.stormCooldown / STORM_COOLDOWN;
      c.save();
      c.clip();
      c.fillStyle = 'rgba(46, 194, 126, 0.28)';
      c.fillRect(BTN_STORM.x, BTN_STORM.y, BTN_STORM.w * pct, BTN_STORM.h);
      c.restore();
    }
    c.fillStyle = stormReady ? '#fff9d6' : '#8cb3a0';
    c.font = '700 11px Lexend, sans-serif';
    c.textAlign = 'center';
    c.fillText(
      stormReady ? '⚡ Badai' : 'Badai ' + Math.ceil(sess.stormCooldown) + 'd',
      BTN_STORM.x + BTN_STORM.w / 2,
      BTN_STORM.y + 15.5
    );

    // 3. Tombol Kecepatan 1x / 2x
    roundedRect(c, BTN_SPEED.x, BTN_SPEED.y, BTN_SPEED.w, BTN_SPEED.h, 8);
    c.fillStyle = sess.speedMult === 2 ? '#b87616' : '#16382a';
    c.fill();
    c.strokeStyle = sess.speedMult === 2 ? '#ffe585' : '#3b7359';
    c.lineWidth = 1.4;
    c.stroke();
    c.fillStyle = '#ffffff';
    c.fillText(sess.speedMult === 2 ? '⏩2x' : '▶1x', BTN_SPEED.x + BTN_SPEED.w / 2, BTN_SPEED.y + 15.5);

    // 4. Tombol Panggil Gelombang
    const canWave = sess.canCallWave();
    roundedRect(c, BTN_WAVE.x, BTN_WAVE.y, BTN_WAVE.w, BTN_WAVE.h, 8);
    c.fillStyle = canWave ? '#1d6647' : '#10261d';
    c.fill();
    c.strokeStyle = canWave ? '#7ff5b8' : '#2c4d3e';
    c.lineWidth = 1.4;
    c.stroke();
    c.fillStyle = canWave ? '#e9fff4' : '#739987';
    let waveLabel = 'Musuh: ' + sess.enemies.length;
    if (canWave) {
      waveLabel = sess.waveIndex < 0 ? '▶ Mulai G1' : '▶ Panggil+';
    } else if (sess.waveIndex === sess.totalWaves - 1) {
      waveLabel = 'Akhir · ' + sess.enemies.length;
    }
    c.fillText(waveLabel, BTN_WAVE.x + BTN_WAVE.w / 2, BTN_WAVE.y + 15.5);

    // Baris bawah panel: 4 kartu menara ATAU info + upgrade + jual
    const pad = sess.pads[sess.selectedPad];
    if (pad && !pad.tower) {
      for (let i = 0; i < TOWER_CARDS.length; i++) {
        const card = TOWER_CARDS[i];
        const def = TOWERS[card.key];
        const cost = def.cost[0];
        const afford = sess.mana >= cost;
        const hovered = hoverTowerIdx === i;

        roundedRect(c, card.x, card.y, card.w, card.h, 9);
        c.fillStyle = hovered && afford ? '#215940' : afford ? '#143829' : '#10211a';
        c.fill();
        c.strokeStyle = hovered ? '#ffe37a' : afford ? def.color : '#2c453a';
        c.lineWidth = hovered ? 2.2 : 1.5;
        c.stroke();

        // Nomor shortcut
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.font = '700 9.5px Lexend, sans-serif';
        c.textAlign = 'left';
        c.fillText(String(i + 1), card.x + 6, card.y + 11);

        // Ikon menara
        drawMiniTowerIcon(c, card.key, card.x + 22, card.y + 28);

        // Nama & peran
        c.fillStyle = afford ? '#f2fff8' : '#7a9488';
        c.font = '700 11.5px Lexend, sans-serif';
        c.textAlign = 'left';
        c.fillText(def.short, card.x + 37, card.y + 22);

        c.fillStyle = afford ? '#9edbc0' : '#617a6f';
        c.font = '500 9.5px Lexend, sans-serif';
        c.fillText(def.role, card.x + 37, card.y + 37);

        // Harga Mana
        c.fillStyle = afford ? '#ffe066' : '#ff7b82';
        c.font = '700 11.5px Lexend, sans-serif';
        c.textAlign = 'center';
        c.fillText(cost + ' Mana', card.x + card.w / 2, card.y + 54);
      }
    } else if (pad && pad.tower) {
      const tw = pad.tower;
      const def = TOWERS[tw.type];
      const st = sess.towerStats(tw.type, tw.level);

      // Kartu stat menara terpilih
      roundedRect(c, 8, 608, 200, 65, 9);
      c.fillStyle = '#123326';
      c.fill();
      c.strokeStyle = def.color;
      c.lineWidth = 1.5;
      c.stroke();

      drawMiniTowerIcon(c, tw.type, 26, 629);
      c.fillStyle = '#f5fff9';
      c.font = '700 12.5px Lexend, sans-serif';
      c.textAlign = 'left';
      c.fillText(def.name + ' Lv ' + tw.level, 42, 625);

      c.fillStyle = '#a7e6c9';
      c.font = '500 10.5px Lexend, sans-serif';
      c.fillText('DMG ' + st.damage + '  ·  Jarak ' + st.range + '  ·  ' + st.rate.toFixed(1) + '/d', 16, 646);
      c.fillStyle = '#ffe585';
      c.fillText(def.role + '  ·  Kalah: ' + tw.kills, 16, 661);

      // Tombol Upgrade
      const isMax = tw.level >= 3;
      const upCost = st.upgradeCost;
      const canUp = !isMax && sess.mana >= upCost;
      roundedRect(c, BTN_UPGRADE.x, BTN_UPGRADE.y, BTN_UPGRADE.w, BTN_UPGRADE.h, 9);
      c.fillStyle = isMax ? '#142921' : canUp ? (hoverUpgrade ? '#237a52' : '#1b5f40') : '#12241c';
      c.fill();
      c.strokeStyle = isMax ? '#3c6151' : canUp ? '#ffe378' : '#354f43';
      c.lineWidth = canUp ? 2 : 1.4;
      c.stroke();

      c.textAlign = 'center';
      c.fillStyle = isMax ? '#89b39f' : canUp ? '#ffffff' : '#7b9488';
      c.font = '700 12.5px Lexend, sans-serif';
      c.fillText(isMax ? '★ MAKS Lv 3' : '⬆ Naik Lv ' + (tw.level + 1), BTN_UPGRADE.x + BTN_UPGRADE.w / 2, BTN_UPGRADE.y + 24);
      c.fillStyle = isMax ? '#6f9482' : canUp ? '#ffe378' : '#ff7b82';
      c.font = '700 11.5px Lexend, sans-serif';
      c.fillText(isMax ? 'Kekuatan Penuh' : '[U] ' + upCost + ' Mana', BTN_UPGRADE.x + BTN_UPGRADE.w / 2, BTN_UPGRADE.y + 46);

      // Tombol Jual
      const refund = sess.sellRefund(tw);
      roundedRect(c, BTN_SELL.x, BTN_SELL.y, BTN_SELL.w, BTN_SELL.h, 9);
      c.fillStyle = '#401b1f';
      c.fill();
      c.strokeStyle = '#e06c75';
      c.lineWidth = 1.5;
      c.stroke();

      c.fillStyle = '#ffe3e6';
      c.font = '700 12.5px Lexend, sans-serif';
      c.fillText('Jual [S]', BTN_SELL.x + BTN_SELL.w / 2, BTN_SELL.y + 24);
      c.fillStyle = '#ffe078';
      c.font = '700 11.5px Lexend, sans-serif';
      c.fillText('+' + refund + ' Mana', BTN_SELL.x + BTN_SELL.w / 2, BTN_SELL.y + 46);
    }

    // Sedikit denyut aksen waktu agar panel terasa hidup
    if (stormReady && !Supis.reducedMotion) {
      const glowAlpha = 0.16 + 0.14 * Math.sin(t * 5);
      roundedRect(c, BTN_STORM.x, BTN_STORM.y, BTN_STORM.w, BTN_STORM.h, 8);
      c.fillStyle = 'rgba(255, 232, 130, ' + glowAlpha + ')';
      c.fill();
    }

    c.restore();
  }

  /* ---------- Game Loop ---------- */

  shell.loop(
    (dt) => {
      if (!session || session.done) return;
      session.update(dt);
      syncHud();
    },
    (time) => {
      const c = view.ctx;
      c.clearRect(0, 0, W, H);
      if (!session) return;

      c.save();
      if (session.shake > 0 && !Supis.reducedMotion) {
        const mag = session.shake * 7;
        c.translate(Math.sin(time * 70) * mag, Math.cos(time * 83) * mag);
      }
      drawBackground(c, time);
      drawPaths(c, session, time);
      drawPadsAndTowers(c, session, time);
      drawEnemies(c, session, time);
      drawCombatFx(c, session);
      drawFireflies(c, time);
      drawTopBanner(c, session);
      c.restore();

      drawPanel(c, session, time);
    }
  );

  /* ---------- AI ---------- */

  /** Seberapa panjang jalur musuh yang terjangkau dari satu tapak. */
  function reach(pad) {
    let hits = 0;
    for (const road of session.paths) {
      for (let d = 0; d < road.length; d += 20) {
        const at = samplePath(road, d);
        if (Math.hypot(at.x - pad.x, at.y - pad.y) <= 135) hits++;
      }
    }
    return hits;
  }

  // Tiap beberapa saat memilih satu hal: membangun di tapak terbaik, meningkatkan menara, badai, atau memanggil gelombang.
  const ORDER = ['seed', 'ice', 'thunder', 'beam', 'thunder', 'beam', 'ice', 'seed'];
  let brain = {};
  if (Supis.bot) shell.bot((dt, ai) => {
    const slack = 1 - ai.skill;
    if (brain.session !== session) {
      const noise = slack ** 2 * 70;
      const rank = session.pads.map((pad) => ({ pad, value: reach(pad) + (ai.rand() - 0.5) * noise })).sort((a, b) => b.value - a.value);
      brain = { session, wait: 0.8, pads: rank.map((item) => item.pad), todo: null };
    }
    brain.wait -= dt;
    if (brain.wait > 0) return;
    if (brain.todo) {
      brain.todo();
      brain.todo = null;
      brain.wait = 0.15 + slack ** 1.5 * (3 + ai.rand() * 3);
      return;
    }
    brain.wait = 0.25;
    // Tapaknya dipilih dulu, baru tombolnya ditekan sesaat kemudian.
    const plan = (pad, act) => {
      session.selectedPad = pad.index;
      brain.todo = () => act(pad.index);
    };
    const { enemies, mana } = session;
    const far = enemies.reduce((most, e) => Math.max(most, e.progress), 0);
    if (session.resonanceTimer <= 0 && session.resonance >= RESONANCE_MIN_MANUAL && (far > 0.45 || enemies.length >= 5)) {
      session.activateResonance(false);
      return;
    }
    if (session.stormCooldown <= 0 && (far > 0.6 + slack * 0.35 || enemies.length > 6 + slack * 8)) {
      session.activateStorm();
      return;
    }
    if (ai.level !== 'easy' && session.speedMult === 1 && session.waveIndex >= (ai.level === 'hard' ? 0 : 1)) {
      session.toggleSpeed();
      return;
    }
    const built = brain.pads.filter((pad) => pad.tower);
    const empty = brain.pads.find((pad) => !pad.tower);
    if (empty && (built.length < 4 || built.every((pad) => pad.tower.level > 1))) {
      if (!brain.want) brain.want = ai.rand() < slack * 0.8 ? TOWER_KEYS[Math.floor(ai.rand() * 4)] : ORDER[built.length % ORDER.length];
      if (mana >= TOWERS[brain.want].cost[0]) {
        const kind = brain.want;
        brain.want = null;
        plan(empty, (index) => session.buildTower(index, kind));
        return;
      }
    } else {
      const next = built.filter((pad) => pad.tower.level < 3).sort((a, b) => a.tower.level - b.tower.level)[0];
      if (next && mana >= TOWERS[next.tower.type].cost[next.tower.level]) {
        plan(next, session.upgradeTower);
        return;
      }
    }
    const calm = ai.level === 'hard' ? enemies.length <= 3 && far < 0.7 : ai.level === 'medium' && !enemies.length;
    if (calm && built.length > 1 && session.canCallWave()) {
      session.launchNextWave(true);
      syncHud();
    }
  });

  shell.ready();
})();
