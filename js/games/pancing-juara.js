/* Pancing Juara: 50 level di 5 perairan Nusantara, 60 spesies ikan unik, fisika lempar & adu tarik tegangan senar,
   joran & umpan buka per level, Buku Koleksi per akun di Supis.store, dan otak AI Battle (shell.bot). */
(function () {
  'use strict';

  /* ---------- Konstanta Arena & Permainan ---------- */
  const ID = 'pancing-juara';
  const W = 480;
  const H = 680;
  const HUD_H = 46;
  const HORIZON_Y = 224;
  const WATER_BOTTOM = 582;
  const MAX_LINE_BREAKS = 3;
  const TAU = Math.PI * 2;

  const WATERS = [
    { id: 1, name: 'Sungai Jernih', short: 'Sungai', bossName: 'Arwana Emas Sungai', timeBase: 0.08 },
    { id: 2, name: 'Danau Senja', short: 'Danau', bossName: 'Patih Gabus Danau', timeBase: 0.56 },
    { id: 3, name: 'Rawa Bakau', short: 'Rawa', bossName: 'Lele Purba Rawa', timeBase: 0.72 },
    { id: 4, name: 'Laut Lepas', short: 'Laut', bossName: 'Marlin Biru Samudra', timeBase: 0.34 },
    { id: 5, name: 'Palung Bintang', short: 'Palung', bossName: 'Oarfish Raja Palung', timeBase: 0.92 },
  ];

  // 5 Joran terbuka otomatis dari level (BUKAN dibeli dengan gold)
  const RODS = [
    { id: 'pemula', name: 'Joran Pemula', unlockLevel: 1, pullBonus: 1.0, stability: 1.0, biteBonus: 0 },
    { id: 'lentur', name: 'Joran Lentur', unlockLevel: 11, pullBonus: 1.12, stability: 1.09, biteBonus: 0.08 },
    { id: 'karbon', name: 'Joran Karbon', unlockLevel: 21, pullBonus: 1.24, stability: 1.18, biteBonus: 0.14 },
    { id: 'samudra', name: 'Joran Samudra', unlockLevel: 31, pullBonus: 1.36, stability: 1.27, biteBonus: 0.2 },
    { id: 'dewa', name: 'Joran Dewa', unlockLevel: 41, pullBonus: 1.48, stability: 1.36, biteBonus: 0.26 },
  ];

  // 4 Umpan terbuka bertahap dari level (BUKAN dibeli dengan gold)
  const BAITS = [
    { id: 'cacing', name: 'Cacing', unlockLevel: 1, rarityBoost: 0, waitMult: 1.0, scoreMult: 1.0, color: '#e07a5f' },
    { id: 'pelet', name: 'Pelet', unlockLevel: 6, rarityBoost: 0.28, waitMult: 0.9, scoreMult: 1.05, color: '#d4a34a' },
    { id: 'udang', name: 'Udang', unlockLevel: 16, rarityBoost: 0.58, waitMult: 0.84, scoreMult: 1.10, color: '#fb7185' },
    { id: 'cumi', name: 'Cumi Kilau', unlockLevel: 26, rarityBoost: 0.92, waitMult: 0.78, scoreMult: 1.15, color: '#38bdf8' },
  ];

  const RARITY_INFO = {
    biasa: { label: 'Biasa', color: '#cbd5e1', badgeBg: '#334155', badgeText: '#f8fafc' },
    jarang: { label: 'Jarang', color: '#2dd4bf', badgeBg: '#0f766e', badgeText: '#f0fdfa' },
    langka: { label: 'Langka', color: '#c084fc', badgeBg: '#6d28d9', badgeText: '#faf5ff' },
    legenda: { label: 'Legenda', color: '#fbbf24', badgeBg: '#b45309', badgeText: '#fffbeb' },
  };

  /* ---------- 60 Spesies Ikan Unik (12 per Perairan x 5 Perairan, 5 Bos Raksasa) ---------- */
  function fish(id, name, water, rarity, zone, minWeight, maxWeight, pattern, points, stamina, pullPower, art) {
    return {
      id,
      name,
      water,
      rarity,
      isBoss: rarity === 'legenda',
      zone,
      minWeight,
      maxWeight,
      pattern,
      points,
      stamina,
      pullPower,
      art,
    };
  }

  const FISH_SPECIES = [
    // PERAIRAN 1: SUNGAI JERNIH (12 spesies)
    fish('w1-01', 'Wader Kali', 1, 'biasa', 'dangkal', 80, 220, 'tenang', 260, 62, 16,
      { shape: 'ramping', body: '#8fa9b8', belly: '#e2eef4', fin: '#d97706', mark: 'garis', markColor: '#334155', eye: '#fef08a' }),
    fish('w1-02', 'Sepat Mutiara', 1, 'biasa', 'dangkal', 120, 320, 'tenang', 275, 64, 17,
      { shape: 'pipih', body: '#748da6', belly: '#dbeafe', fin: '#f97316', mark: 'totol', markColor: '#f8fafc', eye: '#fde047' }),
    fish('w1-03', 'Mujair Sungai', 1, 'biasa', 'dangkal', 250, 680, 'tenang', 295, 68, 19,
      { shape: 'bulat', body: '#52796f', belly: '#cad2c5', fin: '#84a98c', mark: 'pita', markColor: '#2f3e46', eye: '#fde68a' }),
    fish('w1-04', 'Tawes Perak', 1, 'biasa', 'tengah', 380, 950, 'tenang', 310, 70, 20,
      { shape: 'bulat', body: '#94a3b8', belly: '#f8fafc', fin: '#e2e8f0', mark: 'sisik', markColor: '#cbd5e1', eye: '#ffffff' }),
    fish('w1-05', 'Nila Merah', 1, 'biasa', 'tengah', 420, 1200, 'sentak', 340, 74, 22,
      { shape: 'bulat', body: '#ef6c57', belly: '#ffedd5', fin: '#dc2626', mark: 'polos', markColor: '#fed7aa', eye: '#fef08a' }),
    fish('w1-06', 'Nilem Arus', 1, 'jarang', 'tengah', 360, 880, 'sentak', 440, 76, 24,
      { shape: 'ramping', body: '#4d7c5d', belly: '#dcfce7', fin: '#ea580c', mark: 'garis', markColor: '#14532d', eye: '#fde047' }),
    fish('w1-07', 'Mas Kencana', 1, 'jarang', 'tengah', 700, 2400, 'menyelam', 485, 82, 26,
      { shape: 'bulat', body: '#f59e0b', belly: '#fef3c7', fin: '#ea580c', mark: 'sisik', markColor: '#fde047', eye: '#1e293b' }),
    fish('w1-08', 'Hampala Lincah', 1, 'jarang', 'tengah', 650, 2100, 'lompat', 515, 80, 27,
      { shape: 'ramping', body: '#64748b', belly: '#f1f5f9', fin: '#ef4444', mark: 'pita', markColor: '#0f172a', eye: '#fef08a' }),
    fish('w1-09', 'Patin Perak', 1, 'jarang', 'dalam', 1200, 4200, 'menyelam', 540, 86, 28,
      { shape: 'kumis', body: '#6b8ba4', belly: '#e2e8f0', fin: '#334155', mark: 'garis', markColor: '#cbd5e1', eye: '#fde047' }),
    fish('w1-10', 'Belida Pipih', 1, 'langka', 'dalam', 1600, 5200, 'sentak', 760, 90, 31,
      { shape: 'pipih', body: '#a8b5c2', belly: '#f8fafc', fin: '#475569', mark: 'totol', markColor: '#1e293b', eye: '#fef08a' }),
    fish('w1-11', 'Gurame Rimba', 1, 'langka', 'dalam', 1800, 5800, 'menyelam', 810, 94, 32,
      { shape: 'bulat', body: '#7c5338', belly: '#e7d5c0', fin: '#c2410c', mark: 'pita', markColor: '#432818', eye: '#fbbf24' }),
    fish('w1-12', 'Arwana Emas Sungai', 1, 'legenda', 'dalam', 4800, 9500, 'bos', 1420, 108, 36,
      { shape: 'panjang', body: '#f59e0b', belly: '#fef08a', fin: '#dc2626', mark: 'sisik', markColor: '#fffbeb', eye: '#ef4444' }),

    // PERAIRAN 2: DANAU SENJA (12 spesies)
    fish('w2-01', 'Bilih Danau', 2, 'biasa', 'dangkal', 70, 190, 'tenang', 285, 64, 18,
      { shape: 'ramping', body: '#6aa4c8', belly: '#f0f9ff', fin: '#38bdf8', mark: 'garis', markColor: '#bae6fd', eye: '#fef08a' }),
    fish('w2-02', 'Betok Teratai', 2, 'biasa', 'dangkal', 150, 420, 'tenang', 300, 68, 19,
      { shape: 'bulat', body: '#4a6b48', belly: '#d9ead3', fin: '#6b8e23', mark: 'pita', markColor: '#273c25', eye: '#fbbf24' }),
    fish('w2-03', 'Tambakan Senja', 2, 'biasa', 'dangkal', 280, 720, 'tenang', 315, 70, 20,
      { shape: 'pipih', body: '#e5989b', belly: '#ffebe9', fin: '#b5838d', mark: 'polos', markColor: '#ffd6d9', eye: '#1e293b' }),
    fish('w2-04', 'Bawal Danau', 2, 'biasa', 'tengah', 550, 1650, 'sentak', 345, 75, 23,
      { shape: 'pipih', body: '#475569', belly: '#fb923c', fin: '#dc2626', mark: 'sisik', markColor: '#94a3b8', eye: '#fde047' }),
    fish('w2-05', 'Nila Hitam', 2, 'biasa', 'tengah', 480, 1450, 'tenang', 330, 74, 22,
      { shape: 'bulat', body: '#334155', belly: '#94a3b8', fin: '#475569', mark: 'pita', markColor: '#0f172a', eye: '#f59e0b' }),
    fish('w2-06', 'Jelawat Merah', 2, 'jarang', 'tengah', 900, 2900, 'lompat', 495, 82, 26,
      { shape: 'ramping', body: '#cbd5e1', belly: '#ffffff', fin: '#e11d48', mark: 'garis', markColor: '#64748b', eye: '#fbbf24' }),
    fish('w2-07', 'Baung Kembang', 2, 'jarang', 'dalam', 1100, 3800, 'menyelam', 525, 86, 28,
      { shape: 'kumis', body: '#8c6d46', belly: '#efe4cf', fin: '#5c4028', mark: 'totol', markColor: '#3f2a1d', eye: '#fde047' }),
    fish('w2-08', 'Toman Muda', 2, 'jarang', 'tengah', 1500, 4800, 'sentak', 560, 88, 30,
      { shape: 'panjang', body: '#1f5f5b', belly: '#e0f2fe', fin: '#f97316', mark: 'garis', markColor: '#fb923c', eye: '#ef4444' }),
    fish('w2-09', 'Koi Senja', 2, 'jarang', 'tengah', 1200, 3900, 'lompat', 545, 84, 27,
      { shape: 'bulat', body: '#ffffff', belly: '#fff7ed', fin: '#f97316', mark: 'totol', markColor: '#ef4444', eye: '#0f172a' }),
    fish('w2-10', 'Sidat Danau', 2, 'langka', 'dalam', 2100, 6400, 'menyelam', 820, 94, 33,
      { shape: 'belut', body: '#2c3e50', belly: '#95a5a6', fin: '#1abc9c', mark: 'polos', markColor: '#34495e', eye: '#fef08a' }),
    fish('w2-11', 'Kancra Raja', 2, 'langka', 'dalam', 2600, 7800, 'lompat', 870, 96, 34,
      { shape: 'ramping', body: '#b45309', belly: '#fef3c7', fin: '#dc2626', mark: 'sisik', markColor: '#facc15', eye: '#ffffff' }),
    fish('w2-12', 'Patih Gabus Danau', 2, 'legenda', 'dalam', 7500, 15500, 'bos', 1500, 112, 39,
      { shape: 'panjang', body: '#1e463a', belly: '#fde68a', fin: '#d97706', mark: 'pita', markColor: '#fbbf24', eye: '#f97316' }),

    // PERAIRAN 3: RAWA BAKAU (12 spesies)
    fish('w3-01', 'Glodok Bakau', 3, 'biasa', 'dangkal', 120, 340, 'tenang', 310, 68, 20,
      { shape: 'ramping', body: '#6b705c', belly: '#ccd5ae', fin: '#38bdf8', mark: 'totol', markColor: '#7efce8', eye: '#fef08a' }),
    fish('w3-02', 'Sumpit Rawa', 3, 'biasa', 'dangkal', 180, 490, 'sentak', 335, 72, 22,
      { shape: 'pipih', body: '#e2e8f0', belly: '#ffffff', fin: '#facc15', mark: 'pita', markColor: '#0f172a', eye: '#fbbf24' }),
    fish('w3-03', 'Bandeng Payau', 3, 'biasa', 'tengah', 520, 1600, 'tenang', 345, 74, 22,
      { shape: 'ramping', body: '#93c5fd', belly: '#f8fafc', fin: '#64748b', mark: 'garis', markColor: '#dbeafe', eye: '#ffffff' }),
    fish('w3-04', 'Belanak Bakau', 3, 'biasa', 'dangkal', 340, 980, 'lompat', 360, 74, 24,
      { shape: 'ramping', body: '#5f8575', belly: '#ecfdf5', fin: '#94a3b8', mark: 'garis', markColor: '#334155', eye: '#fde047' }),
    fish('w3-05', 'Kiper Totol', 3, 'biasa', 'tengah', 320, 920, 'tenang', 350, 74, 23,
      { shape: 'pipih', body: '#a3b18a', belly: '#fefae0', fin: '#588157', mark: 'totol', markColor: '#1b261b', eye: '#fbbf24' }),
    fish('w3-06', 'Sembilang Rawa', 3, 'jarang', 'dalam', 1100, 3600, 'sentak', 530, 86, 29,
      { shape: 'kumis', body: '#4a3b32', belly: '#d6ccc2', fin: '#292524', mark: 'garis', markColor: '#f59e0b', eye: '#fef08a' }),
    fish('w3-07', 'Kakap Bakau', 3, 'jarang', 'tengah', 1400, 4500, 'menyelam', 560, 88, 30,
      { shape: 'bulat', body: '#b94a3e', belly: '#fed7aa', fin: '#7f1d1d', mark: 'sisik', markColor: '#fca5a5', eye: '#fde047' }),
    fish('w3-08', 'Kurau Payau', 3, 'jarang', 'tengah', 1600, 5100, 'lompat', 585, 88, 31,
      { shape: 'ramping', body: '#648880', belly: '#f0fdfa', fin: '#fbbf24', mark: 'garis', markColor: '#134e4a', eye: '#ffffff' }),
    fish('w3-09', 'Pari Sungai', 3, 'jarang', 'dalam', 2400, 7500, 'menyelam', 610, 94, 33,
      { shape: 'pari', body: '#57534e', belly: '#e7e5e4', fin: '#78716c', mark: 'totol', markColor: '#fde68a', eye: '#fef08a' }),
    fish('w3-10', 'Barramundi Rawa', 3, 'langka', 'dalam', 3800, 11500, 'lompat', 890, 98, 36,
      { shape: 'bulat', body: '#7c9a92', belly: '#f1f5f9', fin: '#1e293b', mark: 'sisik', markColor: '#cbd5e1', eye: '#f97316' }),
    fish('w3-11', 'Tapah Kelam', 3, 'langka', 'dalam', 4500, 14000, 'menyelam', 930, 102, 37,
      { shape: 'kumis', body: '#374151', belly: '#d1d5db', fin: '#111827', mark: 'polos', markColor: '#6b7280', eye: '#a3e635' }),
    fish('w3-12', 'Lele Purba Rawa', 3, 'legenda', 'dalam', 11000, 22000, 'bos', 1580, 116, 42,
      { shape: 'kumis', body: '#312e81', belly: '#86efac', fin: '#22c55e', mark: 'bercahaya', markColor: '#4ade80', eye: '#fef08a' }),

    // PERAIRAN 4: LAUT LEPAS (12 spesies)
    fish('w4-01', 'Kembung Biru', 4, 'biasa', 'dangkal', 240, 620, 'tenang', 340, 72, 22,
      { shape: 'ramping', body: '#0284c7', belly: '#f0f9ff', fin: '#38bdf8', mark: 'garis', markColor: '#0c4a6e', eye: '#ffffff' }),
    fish('w4-02', 'Layang Samudra', 4, 'biasa', 'dangkal', 260, 720, 'tenang', 355, 74, 23,
      { shape: 'ramping', body: '#0ea5e9', belly: '#e0f2fe', fin: '#facc15', mark: 'garis', markColor: '#7dd3fc', eye: '#fef08a' }),
    fish('w4-03', 'Tongkol Karang', 4, 'biasa', 'tengah', 950, 2800, 'sentak', 385, 78, 26,
      { shape: 'ramping', body: '#1e3a8a', belly: '#e2e8f0', fin: '#3b82f6', mark: 'pita', markColor: '#0f172a', eye: '#fde047' }),
    fish('w4-04', 'Kakap Merah', 4, 'biasa', 'tengah', 1200, 3800, 'menyelam', 400, 82, 27,
      { shape: 'bulat', body: '#dc2626', belly: '#fecaca', fin: '#f97316', mark: 'sisik', markColor: '#fca5a5', eye: '#fef08a' }),
    fish('w4-05', 'Kuwe Perak', 4, 'biasa', 'tengah', 1500, 4600, 'sentak', 415, 84, 28,
      { shape: 'pipih', body: '#94a3b8', belly: '#ffffff', fin: '#eab308', mark: 'polos', markColor: '#e2e8f0', eye: '#fde047' }),
    fish('w4-06', 'Kerapu Macan', 4, 'jarang', 'dalam', 2200, 7400, 'menyelam', 595, 92, 33,
      { shape: 'bulat', body: '#9a5b32', belly: '#fde68a', fin: '#78350f', mark: 'totol', markColor: '#291508', eye: '#facc15' }),
    fish('w4-07', 'Tenggiri Cepat', 4, 'jarang', 'tengah', 2400, 8200, 'lompat', 620, 92, 34,
      { shape: 'panjang', body: '#0369a1', belly: '#f1f5f9', fin: '#38bdf8', mark: 'pita', markColor: '#082f49', eye: '#ffffff' }),
    fish('w4-08', 'Lemadang Emas', 4, 'jarang', 'tengah', 3100, 9600, 'lompat', 655, 94, 35,
      { shape: 'panjang', body: '#22c55e', belly: '#fef08a', fin: '#06b6d4', mark: 'totol', markColor: '#38bdf8', eye: '#fbbf24' }),
    fish('w4-09', 'Barakuda Karang', 4, 'jarang', 'dalam', 3400, 10800, 'sentak', 675, 96, 36,
      { shape: 'panjang', body: '#64748b', belly: '#f8fafc', fin: '#334155', mark: 'pita', markColor: '#1e293b', eye: '#fef08a' }),
    fish('w4-10', 'Tuna Sirip Kuning', 4, 'langka', 'dalam', 8500, 26000, 'menyelam', 970, 104, 40,
      { shape: 'ramping', body: '#1d4ed8', belly: '#e2e8f0', fin: '#facc15', mark: 'garis', markColor: '#fde047', eye: '#ffffff' }),
    fish('w4-11', 'Hiu Karang', 4, 'langka', 'dalam', 12000, 34000, 'sentak', 1020, 106, 41,
      { shape: 'hiu', body: '#64748b', belly: '#f1f5f9', fin: '#0f172a', mark: 'polos', markColor: '#cbd5e1', eye: '#fef08a' }),
    fish('w4-12', 'Marlin Biru Samudra', 4, 'legenda', 'dalam', 28000, 65000, 'bos', 1660, 120, 45,
      { shape: 'marlin', body: '#0284c7', belly: '#e0f2fe', fin: '#38bdf8', mark: 'pita', markColor: '#bae6fd', eye: '#fef08a' }),

    // PERAIRAN 5: PALUNG BINTANG (12 spesies)
    fish('w5-01', 'Lentera Bintang', 5, 'biasa', 'dangkal', 180, 520, 'tenang', 375, 76, 25,
      { shape: 'lentera', body: '#1e3a8a', belly: '#60a5fa', fin: '#38bdf8', mark: 'bercahaya', markColor: '#fef08a', eye: '#67e8f9' }),
    fish('w5-02', 'Kaca Laut Dalam', 5, 'biasa', 'dangkal', 260, 740, 'tenang', 390, 78, 26,
      { shape: 'pipih', body: '#38bdf8', belly: '#e0f2fe', fin: '#a5f3fc', mark: 'bercahaya', markColor: '#ffffff', eye: '#fde047' }),
    fish('w5-03', 'Cumi Kilau', 5, 'biasa', 'tengah', 640, 1900, 'sentak', 425, 82, 29,
      { shape: 'ramping', body: '#7c3aed', belly: '#ddd6fe', fin: '#e879f9', mark: 'bercahaya', markColor: '#f0abfc', eye: '#fef08a' }),
    fish('w5-04', 'Sabuk Perak', 5, 'biasa', 'tengah', 950, 2900, 'tenang', 415, 84, 28,
      { shape: 'belut', body: '#94a3b8', belly: '#f8fafc', fin: '#38bdf8', mark: 'garis', markColor: '#e0f2fe', eye: '#67e8f9' }),
    fish('w5-05', 'Kunang Palung', 5, 'biasa', 'tengah', 480, 1450, 'lompat', 435, 82, 29,
      { shape: 'bulat', body: '#0f766e', belly: '#99f6e4', fin: '#2dd4bf', mark: 'bercahaya', markColor: '#fef08a', eye: '#ffffff' }),
    fish('w5-06', 'Pari Bintang', 5, 'jarang', 'dalam', 3800, 11500, 'menyelam', 660, 96, 36,
      { shape: 'pari', body: '#1e1b4b', belly: '#c7d2fe', fin: '#6366f1', mark: 'bercahaya', markColor: '#67e8f9', eye: '#fef08a' }),
    fish('w5-07', 'Belut Aurora', 5, 'jarang', 'dalam', 2900, 8800, 'sentak', 685, 96, 37,
      { shape: 'belut', body: '#0d9488', belly: '#a7f3d0', fin: '#a855f7', mark: 'bercahaya', markColor: '#34d399', eye: '#fef08a' }),
    fish('w5-08', 'Naga Kaca Palung', 5, 'jarang', 'tengah', 3400, 9800, 'lompat', 710, 96, 37,
      { shape: 'panjang', body: '#2563eb', belly: '#bfdbfe', fin: '#f472b6', mark: 'bercahaya', markColor: '#7dd3fc', eye: '#fef08a' }),
    fish('w5-09', 'Sungut Cahaya', 5, 'jarang', 'dalam', 4200, 12800, 'menyelam', 730, 100, 38,
      { shape: 'lentera', body: '#312e81', belly: '#818cf8', fin: '#f43f5e', mark: 'bercahaya', markColor: '#fde047', eye: '#38bdf8' }),
    fish('w5-10', 'Coelacanth Purba', 5, 'langka', 'dalam', 18000, 48000, 'menyelam', 1040, 108, 43,
      { shape: 'bulat', body: '#1e3a5f', belly: '#93c5fd', fin: '#3b82f6', mark: 'totol', markColor: '#e0f2fe', eye: '#67e8f9' }),
    fish('w5-11', 'Hiu Lentera Biru', 5, 'langka', 'dalam', 16000, 42000, 'lompat', 1080, 108, 44,
      { shape: 'hiu', body: '#172554', belly: '#60a5fa', fin: '#38bdf8', mark: 'bercahaya', markColor: '#7efce8', eye: '#fef08a' }),
    fish('w5-12', 'Oarfish Raja Palung', 5, 'legenda', 'dalam', 45000, 98000, 'bos', 1750, 124, 48,
      { shape: 'panjang', body: '#e0f2fe', belly: '#ffffff', fin: '#f43f5e', mark: 'bercahaya', markColor: '#38bdf8', eye: '#fbbf24' }),
  ];

  const FISH_BY_ID = {};
  const FISH_BY_WATER = { 1: [], 2: [], 3: [], 4: [], 5: [] };
  const BOSS_BY_WATER = {};
  for (let i = 0; i < FISH_SPECIES.length; i++) {
    const sp = FISH_SPECIES[i];
    FISH_BY_ID[sp.id] = sp;
    FISH_BY_WATER[sp.water].push(sp);
    if (sp.isBoss) BOSS_BY_WATER[sp.water] = sp;
  }

  /* ---------- Pembantu Joran, Umpan, Berat & Koleksi ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function getRodForLevel(level) {
    let rod = RODS[0];
    for (let i = 0; i < RODS.length; i++) {
      if (level >= RODS[i].unlockLevel) rod = RODS[i];
    }
    return rod;
  }

  function getUnlockedBaits(level) {
    return BAITS.filter((b) => level >= b.unlockLevel);
  }

  function getBaitById(id) {
    return BAITS.find((b) => b.id === id) || BAITS[0];
  }

  function formatWeight(grams) {
    if (grams >= 1000) {
      return (grams / 1000).toFixed(2).replace('.', ',') + ' kg';
    }
    return Math.round(grams) + ' g';
  }

  function zoneFromPower(power) {
    if (power < 0.36) return 'dangkal';
    if (power < 0.72) return 'tengah';
    return 'dalam';
  }

  function collectionKey(session) {
    const id = session && session.user && session.user.id;
    return id ? ID + ':koleksi@' + id : ID + ':koleksi';
  }

  function normalizeCollection(raw) {
    const out = { version: 1, fish: {} };
    if (!raw || typeof raw !== 'object' || !raw.fish || typeof raw.fish !== 'object') return out;
    for (const key of Object.keys(raw.fish)) {
      if (!FISH_BY_ID[key]) continue;
      const entry = raw.fish[key];
      if (!entry || typeof entry !== 'object') continue;
      const count = Math.max(0, Math.floor(Number(entry.count) || 0));
      const bestWeight = Math.max(0, Math.round(Number(entry.bestWeight) || 0));
      if (count > 0) out.fish[key] = { count, bestWeight };
    }
    return out;
  }

  function recordCatch(col, fishId, weight) {
    if (!FISH_BY_ID[fishId]) return { isNew: false, isRecord: false };
    const w = Math.max(1, Math.round(weight));
    const cur = col.fish[fishId];
    if (!cur) {
      col.fish[fishId] = { count: 1, bestWeight: w };
      return { isNew: true, isRecord: false };
    }
    cur.count += 1;
    const isRecord = w > cur.bestWeight;
    if (isRecord) cur.bestWeight = w;
    return { isNew: false, isRecord };
  }

  function countCollected(col, waterId) {
    let n = 0;
    for (const id of Object.keys(col.fish)) {
      const sp = FISH_BY_ID[id];
      if (sp && (!waterId || sp.water === waterId)) n += 1;
    }
    return n;
  }

  /* ---------- 50 Level dalam 5 Perairan Nusantara ---------- */
  function makeCampaign() {
    const defs = [
      // BABAK 1: SUNGAI JERNIH (Lv 1-10)
      { name: 'Pagi di Tepi Sungai', goal: 'Tahan lalu lepas untuk melempar kail, lalu tarik ikan hingga mencapai 1.050 poin.', target: 1050, time: 75, goldStart: 0.72, goldEnd: 0.90, meterSpd: 0.85 },
      { name: 'Arus Batu Kali', goal: 'Incar zona emas saat melempar agar ikan menyambar lebih cepat.', target: 1120, time: 76, goldStart: 0.73, goldEnd: 0.89, meterSpd: 0.88 },
      { name: 'Rimbun Bambu Air', goal: 'Ketuk cepat saat tanda SAMBAR muncul untuk bonus Kait Pas.', target: 1180, time: 78, goldStart: 0.72, goldEnd: 0.88, meterSpd: 0.90 },
      { name: 'Celah Batu Jernih', goal: 'Jaga jarum tegangan di zona hijau emas agar ikan cepat mendekat.', target: 1250, time: 78, goldStart: 0.74, goldEnd: 0.89, meterSpd: 0.92 },
      { name: 'Riak Nila Merah', goal: 'Waspadai sentakan Nila Merah, lepas sebentar bila jarum masuk merah.', target: 1320, time: 80, goldStart: 0.74, goldEnd: 0.88, meterSpd: 0.94 },
      { name: 'Umpan Pelet Wangi', goal: 'Umpan Pelet terbuka! Pakai untuk memikat ikan jarang bernilai tinggi.', target: 1380, time: 80, goldStart: 0.75, goldEnd: 0.89, meterSpd: 0.96 },
      { name: 'Lubuk Mas Kencana', goal: 'Lempar lebih jauh ke zona tengah untuk memancing Mas Kencana.', target: 1450, time: 82, goldStart: 0.75, goldEnd: 0.88, meterSpd: 0.98 },
      { name: 'Lompatan Hampala', goal: 'Kurangi tegangan saat ikan melompat agar kail tidak terlepas.', target: 1520, time: 82, goldStart: 0.76, goldEnd: 0.89, meterSpd: 1.00 },
      { name: 'Jeram Gurame Rimba', goal: 'Pemanasan terakhir di zona dalam sebelum menghadapi Bos Sungai.', target: 1580, time: 84, goldStart: 0.76, goldEnd: 0.88, meterSpd: 1.02 },
      { name: 'Arwana Emas Sungai', goal: 'BOS BABAK 1: Lempar ke zona dalam dan taklukkan Arwana Emas Sungai!', target: 1500, time: 105, goldStart: 0.75, goldEnd: 0.89, meterSpd: 1.00, boss: true },

      // BABAK 2: DANAU SENJA (Lv 11-20)
      { name: 'Cahaya Sore Danau', goal: 'Joran Lentur terbuka! Nikmati tarikan lebih stabil di Danau Senja.', target: 1420, time: 82, goldStart: 0.74, goldEnd: 0.88, meterSpd: 0.98 },
      { name: 'Hamparan Daun Teratai', goal: 'Pantulan jingga sore memikat ikan danau muncul ke permukaan.', target: 1480, time: 82, goldStart: 0.75, goldEnd: 0.88, meterSpd: 1.00 },
      { name: 'Teluk Bawal Senja', goal: 'Bawal Danau gemar menyentak cepat, atur ritme tarik ulur.', target: 1550, time: 84, goldStart: 0.75, goldEnd: 0.87, meterSpd: 1.02 },
      { name: 'Kabut Bukit Danau', goal: 'Jaga kombo tangkapan tanpa putus senar untuk melipatgandakan skor.', target: 1620, time: 84, goldStart: 0.76, goldEnd: 0.88, meterSpd: 1.04 },
      { name: 'Kolam Koi Senja', goal: 'Koi Senja dan Jelawat gemar melompat indah di cahaya senja.', target: 1680, time: 86, goldStart: 0.76, goldEnd: 0.88, meterSpd: 1.06 },
      { name: 'Umpan Udang Hidup', goal: 'Umpan Udang terbuka! Pikat ikan langka dari dasar Danau Senja.', target: 1740, time: 86, goldStart: 0.76, goldEnd: 0.87, meterSpd: 1.08 },
      { name: 'Sarang Baung Kembang', goal: 'Tahan ritme saat ikan menyelam, lalu gulung cepat saat ikan lelah.', target: 1800, time: 88, goldStart: 0.77, goldEnd: 0.88, meterSpd: 1.10 },
      { name: 'Toman di Balik Kabut', goal: 'Toman Muda menarik tajam, pastikan senar tidak melewati batas merah.', target: 1860, time: 88, goldStart: 0.77, goldEnd: 0.88, meterSpd: 1.12 },
      { name: 'Ujian Sidat dan Kancra', goal: 'Tangkap penghuni langka dasar danau sebelum duel melawan Patih Gabus.', target: 1920, time: 90, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.14 },
      { name: 'Patih Gabus Danau', goal: 'BOS BABAK 2: Angkat Patih Gabus Danau dari kedalaman danau senja!', target: 1650, time: 108, goldStart: 0.76, goldEnd: 0.88, meterSpd: 1.10, boss: true },

      // BABAK 3: RAWA BAKAU (Lv 21-30)
      { name: 'Akar Bakau Magrib', goal: 'Joran Karbon terbuka! Hadapi arus payau Rawa Bakau yang kuat.', target: 1680, time: 86, goldStart: 0.75, goldEnd: 0.87, meterSpd: 1.08 },
      { name: 'Kunang di Atas Rawa', goal: 'Sumpit Rawa menyambar kilat, siapkan jari saat tanda muncul.', target: 1740, time: 86, goldStart: 0.76, goldEnd: 0.88, meterSpd: 1.10 },
      { name: 'Saluran Bandeng Payau', goal: 'Gabungkan Lempar Emas dan Kait Pas untuk mengejar target skor.', target: 1810, time: 88, goldStart: 0.76, goldEnd: 0.87, meterSpd: 1.12 },
      { name: 'Lompatan Belanak', goal: 'Belanak dan Kurau sering melompat, kendurkan senar sejenak.', target: 1870, time: 88, goldStart: 0.77, goldEnd: 0.88, meterSpd: 1.14 },
      { name: 'Lubuk Sembilang', goal: 'Sembilang Rawa bertenaga besar di zona dalam berakar bakau.', target: 1940, time: 90, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.16 },
      { name: 'Umpan Cumi Berkilau', goal: 'Umpan Cumi Kilau terbuka! Memikat ikan langka dan Bos Raksasa.', target: 2000, time: 90, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.18 },
      { name: 'Pari di Dasar Lumpur', goal: 'Pari Sungai menyelam kuat ke dasar, tunggu momen lelah lalu tarik!', target: 2060, time: 92, goldStart: 0.78, goldEnd: 0.88, meterSpd: 1.20 },
      { name: 'Buruan Barramundi', goal: 'Pakai Cumi Kilau di zona dalam untuk berburu Barramundi Rawa.', target: 2120, time: 92, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.22 },
      { name: 'Bayangan Tapah Kelam', goal: 'Tantangan terakhir rawa magrib sebelum Lele Purba muncul.', target: 2180, time: 94, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.24 },
      { name: 'Lele Purba Rawa', goal: 'BOS BABAK 3: Tundukkan Lele Purba Rawa di antara kunang-kunang!', target: 1800, time: 110, goldStart: 0.77, goldEnd: 0.88, meterSpd: 1.18, boss: true },

      // BABAK 4: LAUT LEPAS (Lv 31-40)
      { name: 'Angin Laut Lepas', goal: 'Joran Samudra terbuka! Hadapi gelombang biru Laut Lepas.', target: 1920, time: 88, goldStart: 0.76, goldEnd: 0.87, meterSpd: 1.16 },
      { name: 'Kawanan Kembung', goal: 'Gunakan umpan terbaikmu agar tangkapan laut bernilai tinggi.', target: 1980, time: 90, goldStart: 0.76, goldEnd: 0.87, meterSpd: 1.18 },
      { name: 'Karang Kakap Merah', goal: 'Kakap Merah menarik berat ke dasar karang, jaga stabilitas senar.', target: 2050, time: 90, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.20 },
      { name: 'Sentakan Tongkol', goal: 'Tongkol dan Kuwe menyentak berturut-turut di arus tengah.', target: 2110, time: 92, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.22 },
      { name: 'Gua Kerapu Macan', goal: 'Lempar jauh ke zona dalam untuk memancing Kerapu Macan.', target: 2180, time: 92, goldStart: 0.78, goldEnd: 0.88, meterSpd: 1.24 },
      { name: 'Kilat Tenggiri', goal: 'Tenggiri melompat tinggi menembus ombak, jaga tegangan tetap aman.', target: 2240, time: 94, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.26 },
      { name: 'Tarian Lemadang Emas', goal: 'Lemadang Emas bergerak gesit di permukaan samudra senja.', target: 2300, time: 94, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.28 },
      { name: 'Patroli Barakuda', goal: 'Barakuda menyambar sangat cepat, jangan sampai terlambat menyentak!', target: 2360, time: 96, goldStart: 0.79, goldEnd: 0.88, meterSpd: 1.30 },
      { name: 'Perburuan Tuna dan Hiu', goal: 'Tuna Sirip Kuning dan Hiu Karang menguji keahlianmu sebelum Bos Laut.', target: 2420, time: 96, goldStart: 0.79, goldEnd: 0.88, meterSpd: 1.32 },
      { name: 'Marlin Biru Samudra', goal: 'BOS BABAK 4: Taklukkan lompatan dahsyat Marlin Biru Samudra!', target: 1950, time: 112, goldStart: 0.77, goldEnd: 0.88, meterSpd: 1.24, boss: true },

      // BABAK 5: PALUNG BINTANG (Lv 41-50)
      { name: 'Malam Aurora Palung', goal: 'Joran Dewa terbuka! Selami cahaya aurora di Palung Bintang.', target: 2120, time: 92, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.22 },
      { name: 'Pijar Lentera Bintang', goal: 'Ikan bioluminesen berkilau di bawah air malam yang tenang.', target: 2180, time: 92, goldStart: 0.77, goldEnd: 0.87, meterSpd: 1.24 },
      { name: 'Kilau Cumi Malam', goal: 'Pertahankan kombo bersih untuk mendongkrak poin di laut dalam.', target: 2240, time: 94, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.26 },
      { name: 'Sabuk Perak Bintang', goal: 'Cumi Kilau sangat ampuh memikat penghuni dalam Palung Bintang.', target: 2300, time: 94, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.28 },
      { name: 'Sayap Pari Bintang', goal: 'Pari Bintang menarik berat menuju dasar palung, manfaatkan jeda lelahnya.', target: 2360, time: 96, goldStart: 0.78, goldEnd: 0.87, meterSpd: 1.30 },
      { name: 'Liukan Belut Aurora', goal: 'Belut Aurora menyentak tak terduga di bawah cahaya kutub.', target: 2420, time: 96, goldStart: 0.79, goldEnd: 0.88, meterSpd: 1.32 },
      { name: 'Lompatan Naga Kaca', goal: 'Naga Kaca melompat berkilau, kendurkan tarikan saat di udara.', target: 2480, time: 98, goldStart: 0.79, goldEnd: 0.88, meterSpd: 1.34 },
      { name: 'Fosil Coelacanth', goal: 'Tangkap spesies purba langka Coelacanth di zona dalam palung.', target: 2540, time: 98, goldStart: 0.79, goldEnd: 0.88, meterSpd: 1.36 },
      { name: 'Ambang Palung Terdalam', goal: 'Ujian pamungkas melawan Hiu Lentera sebelum Raja Palung bangkit.', target: 2600, time: 100, goldStart: 0.80, goldEnd: 0.88, meterSpd: 1.38 },
      { name: 'Oarfish Raja Palung', goal: 'BOS AKHIR: Angkat Oarfish Raja Palung dari palung bintang malam!', target: 2100, time: 118, goldStart: 0.78, goldEnd: 0.88, meterSpd: 1.28, boss: true },
    ];

    return defs.map((d, idx) => {
      const level = idx + 1;
      const water = Math.floor(idx / 10) + 1;
      return {
        level,
        water,
        waterName: WATERS[water - 1].name,
        name: d.name,
        goal: d.goal,
        targetScore: d.target,
        timeLimit: d.time,
        goldStart: d.goldStart,
        goldEnd: d.goldEnd,
        meterSpeed: d.meterSpd,
        isBoss: Boolean(d.boss),
        bossSpeciesId: d.boss ? BOSS_BY_WATER[water].id : null,
      };
    });
  }

  const campaign = makeCampaign();

  /* ---------- Pemilihan Spesies Ikan Berbasis Zona, Umpan, & Bos ---------- */
  function pickSpecies(levelDef, zone, baitId, goldCast, bossReady) {
    if (levelDef.isBoss && bossReady) {
      return FISH_BY_ID[levelDef.bossSpeciesId];
    }
    const bait = getBaitById(baitId);
    const pool = FISH_BY_WATER[levelDef.water].filter((sp) => !sp.isBoss);
    const weights = [];
    let total = 0;

    for (let i = 0; i < pool.length; i++) {
      const sp = pool[i];
      let w = sp.rarity === 'biasa' ? 52 : sp.rarity === 'jarang' ? 28 : 11;

      // Kecocokan zona kedalaman
      if (sp.zone === zone) w *= 2.4;
      else if (zone === 'dalam' && sp.zone === 'dangkal') w *= 0.35;
      else if (zone === 'dangkal' && sp.zone === 'dalam') w *= 0.25;

      // Pengaruh umpan dan lemparan emas
      const boost = bait.rarityBoost + (goldCast ? 0.32 : 0) + (zone === 'dalam' ? 0.28 : zone === 'tengah' ? 0.1 : 0);
      if (sp.rarity === 'jarang') w *= 1 + boost * 0.9;
      if (sp.rarity === 'langka') w *= 1 + boost * 1.9;

      weights.push(w);
      total += w;
    }

    let roll = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  }

  /* ---------- Simulasi Ronde Murni (Deterministik & Bisa Diuji di Node) ---------- */
  function createRound(levelDef, onEvent) {
    const emit = onEvent || (() => {});
    const rod = getRodForLevel(levelDef.level);
    const unlockedBaits = getUnlockedBaits(levelDef.level);
    const defaultBait = unlockedBaits[unlockedBaits.length - 1].id;

    const round = {
      level: levelDef.level,
      water: levelDef.water,
      levelDef,
      rod,
      unlockedBaits,
      baitId: defaultBait,
      phase: 'idle', // idle | charging | casting | waiting | bite | fight | catch
      elapsed: 0,
      timeLeft: levelDef.timeLimit,
      score: 0,
      combo: 0,
      maxCombo: 0,
      catches: 0,
      lineBreaks: 0,
      maxLineBreaks: MAX_LINE_BREAKS,
      bossCaught: false,
      castCount: 0,
      done: false,
      result: null,
      stars: 0,
      holding: false,

      // Pengukur lemparan
      castPower: 0,
      castDir: 1,
      castGold: false,
      castZone: 'tengah',
      castTimer: 0,
      castDuration: 0.42,
      bobberX: W * 0.5,
      bobberY: 360,
      bobberTargetX: W * 0.5,
      bobberTargetY: 360,

      // Menunggu & sambaran
      waitTimer: 0,
      nibbleTimer: 0,
      biteTimer: 0,
      biteWindow: 1.35,
      hookPerfect: false,

      // Adu tarik tegangan senar
      activeFish: null,
      fishWeight: 0,
      distance: 80,
      maxDistance: 80,
      tension: 36,
      snapHeat: 0,
      slackHeat: 0,
      moveState: 'normal', // normal | warn | burst | tired | jump
      moveKind: 'tenang',
      moveTimer: 0,
      moveCycle: 0,
      fishOffsetX: 0,
      jumpHeight: 0,
      reelSoundTimer: 0,

      // Kartu tangkapan singkat
      catchTimer: 0,
      lastCatch: null,
      pendingWin: false,
    };

    function selectBait(id) {
      if (round.done) return false;
      if (round.phase !== 'idle' && round.phase !== 'catch') return false;
      const ok = unlockedBaits.some((b) => b.id === id);
      if (!ok) return false;
      round.baitId = id;
      emit('bait', { baitId: id });
      return true;
    }

    function beginCharge() {
      if (round.done || round.phase !== 'idle') return;
      round.phase = 'charging';
      round.castPower = 0.08;
      round.castDir = 1;
      round.castGold = false;
      emit('chargeStart', {});
    }

    function releaseCast() {
      if (round.done || round.phase !== 'charging') return;
      round.phase = 'casting';
      round.castTimer = 0;
      round.castCount += 1;
      round.castZone = zoneFromPower(round.castPower);
      round.castGold = round.castPower >= levelDef.goldStart && round.castPower <= levelDef.goldEnd;
      // Posisi jatuhnya pelampung di permukaan air sesuai jauhnya lemparan (di kanan joran agar senar selalu jelas)
      round.bobberTargetX = clamp(W * (0.46 + Math.random() * 0.38), 215, W - 70);
      round.bobberTargetY = clamp(lerp(490, HORIZON_Y + 46, round.castPower), HORIZON_Y + 42, 496);
      round.bobberX = W * 0.25;
      round.bobberY = 540;
      emit('cast', {
        power: round.castPower,
        zone: round.castZone,
        gold: round.castGold,
        x: round.bobberTargetX,
        y: round.bobberTargetY,
      });
    }

    function startWaiting() {
      const bait = getBaitById(round.baitId);
      // Di level bos, bos muncul cepat saat lempar ke zona dalam/tengah (atau pasti muncul pada lemparan ke-2+)
      const bossReady =
        levelDef.isBoss &&
        !round.bossCaught &&
        (round.castZone === 'dalam' || round.catches >= 1 || round.castCount >= 2);
      const sp = pickSpecies(levelDef, round.castZone, round.baitId, round.castGold, bossReady);
      round.activeFish = sp;
      round.fishWeight = Math.round(lerp(sp.minWeight, sp.maxWeight, 0.15 + Math.random() * 0.85));
      round.phase = 'waiting';
      const baseWait = (0.85 + Math.random() * 1.15) * bait.waitMult * (round.castGold ? 0.72 : 1.0);
      round.waitTimer = clamp(baseWait, 0.55, 2.2);
      round.nibbleTimer = round.waitTimer * 0.52;
      round.bobberX = round.bobberTargetX;
      round.bobberY = round.bobberTargetY;
      emit('splash', { x: round.bobberX, y: round.bobberY, zone: round.castZone, gold: round.castGold });
    }

    function triggerBite() {
      const sp = round.activeFish;
      round.phase = 'bite';
      const baseWin = sp.isBoss ? 1.32 : sp.rarity === 'langka' ? 1.25 : 1.45;
      round.biteWindow = baseWin + rod.biteBonus;
      round.biteTimer = round.biteWindow;
      emit('bite', { species: sp, x: round.bobberX, y: round.bobberY, isBoss: sp.isBoss });
    }

    function hookFish() {
      if (round.done || round.phase !== 'bite') return false;
      const sp = round.activeFish;
      const ratioLeft = round.biteTimer / Math.max(0.1, round.biteWindow);
      round.hookPerfect = ratioLeft >= 0.45;
      round.phase = 'fight';
      const baseDist = sp.stamina * (round.hookPerfect ? 0.88 : 1.0);
      round.distance = baseDist;
      round.maxDistance = baseDist;
      round.tension = 38;
      round.snapHeat = 0;
      round.slackHeat = 0;
      round.moveState = 'normal';
      round.moveKind = sp.pattern;
      round.moveCycle = 0;
      round.moveTimer = sp.pattern === 'tenang' ? 99 : sp.isBoss ? 1.15 : 1.35;
      round.fishOffsetX = 0;
      round.jumpHeight = 0;
      round.reelSoundTimer = 0;
      emit('hook', { species: sp, perfect: round.hookPerfect, x: round.bobberX, y: round.bobberY });
      return true;
    }

    function failFight(reason) {
      const sp = round.activeFish;
      round.combo = 0;
      round.activeFish = null;
      round.jumpHeight = 0;
      if (reason === 'snap') {
        round.lineBreaks += 1;
        emit('snap', { species: sp, breaks: round.lineBreaks, x: round.bobberX, y: round.bobberY });
        if (round.lineBreaks >= MAX_LINE_BREAKS) {
          finishRound('lose', 'breaks');
          return;
        }
      } else {
        emit('escape', { species: sp, reason, x: round.bobberX, y: round.bobberY });
      }
      round.phase = 'idle';
      round.holding = false;
    }

    function landFish() {
      const sp = round.activeFish;
      const bait = getBaitById(round.baitId);
      round.catches += 1;
      round.combo += 1;
      if (round.combo > round.maxCombo) round.maxCombo = round.combo;

      const weightRatio = (round.fishWeight - sp.minWeight) / Math.max(1, sp.maxWeight - sp.minWeight);
      const weightBonus = 1 + weightRatio * 0.24;
      const hookBonus = round.hookPerfect ? 1.15 : 1.0;
      const goldBonus = round.castGold ? 1.12 : 1.0;
      const comboBonus = 1 + Math.min(0.5, (round.combo - 1) * 0.1);
      const pts = Math.round(sp.points * bait.scoreMult * weightBonus * hookBonus * goldBonus * comboBonus);
      round.score += pts;

      if (sp.isBoss) round.bossCaught = true;

      round.lastCatch = {
        species: sp,
        weight: round.fishWeight,
        points: pts,
        perfect: round.hookPerfect,
        goldCast: round.castGold,
        combo: round.combo,
        isNew: false,
        isRecord: false,
      };

      const wonNow = levelDef.isBoss ? round.bossCaught : round.score >= levelDef.targetScore;
      round.pendingWin = wonNow;
      round.phase = 'catch';
      round.catchTimer = wonNow ? 0.95 : 1.35;
      round.holding = false;
      round.jumpHeight = 0;

      emit('catch', { catchInfo: round.lastCatch, x: round.bobberX, y: round.bobberY, wonNow });
    }

    function computeStars() {
      const noBreak = round.lineBreaks === 0;
      if (levelDef.isBoss) {
        if (noBreak && (round.timeLeft >= levelDef.timeLimit * 0.28 || round.score >= levelDef.targetScore * 1.25)) return 3;
        if (noBreak || round.score >= levelDef.targetScore * 1.1) return 2;
        return 1;
      }
      if (noBreak && round.score >= levelDef.targetScore * 1.45) return 3;
      if (noBreak || round.score >= levelDef.targetScore * 1.25) return 2;
      return 1;
    }

    function finishRound(result, reason) {
      if (round.done) return;
      round.done = true;
      round.result = result;
      round.holding = false;
      if (result === 'win') {
        const clearBonus = 220 + (MAX_LINE_BREAKS - round.lineBreaks) * 70 + Math.min(180, Math.round(round.timeLeft * 2.2));
        round.score = Math.round(round.score + clearBonus);
        round.stars = computeStars();
      } else {
        round.score = Math.round(round.score);
        round.stars = 0;
      }
      emit('end', {
        result: round.result,
        stars: round.stars,
        score: round.score,
        reason,
        catches: round.catches,
        lineBreaks: round.lineBreaks,
        bossCaught: round.bossCaught,
        timeLeft: round.timeLeft,
      });
    }

    function advanceFishPattern() {
      const sp = round.activeFish;
      if (!sp || sp.pattern === 'tenang') {
        round.moveState = 'normal';
        round.moveTimer = 99;
        return;
      }
      // Pilih pola aktif (untuk bos, rotasi antara sentak, menyelam, lompat)
      let kind = sp.pattern;
      if (kind === 'bos') {
        const seq = ['sentak', 'menyelam', 'lompat'];
        kind = seq[round.moveCycle % seq.length];
      }
      round.moveKind = kind;

      if (round.moveState === 'normal') {
        if (kind === 'menyelam') {
          round.moveState = 'burst';
          round.moveTimer = sp.isBoss ? 1.15 : 1.1;
          emit('pattern', { state: 'burst', kind: 'menyelam' });
        } else {
          round.moveState = 'warn';
          round.moveTimer = 0.42;
          emit('pattern', { state: 'warn', kind });
        }
      } else if (round.moveState === 'warn') {
        if (kind === 'lompat') {
          round.moveState = 'jump';
          round.moveTimer = 0.85;
          emit('jump', { species: sp, x: round.bobberX, y: round.bobberY });
        } else {
          round.moveState = 'burst';
          round.moveTimer = sp.isBoss ? 0.92 : 0.82;
          emit('pattern', { state: 'burst', kind });
        }
      } else if (round.moveState === 'burst' || round.moveState === 'jump') {
        round.moveCycle += 1;
        round.moveState = 'tired';
        round.moveTimer = kind === 'menyelam' ? 1.55 : 1.15;
        round.jumpHeight = 0;
        emit('pattern', { state: 'tired', kind });
      } else {
        round.moveState = 'normal';
        round.moveTimer = sp.isBoss ? 1.05 : 1.35;
      }
    }

    function updateFight(dt) {
      const sp = round.activeFish;
      if (!sp) {
        round.phase = 'idle';
        return;
      }

      round.moveTimer -= dt;
      if (round.moveTimer <= 0) advanceFishPattern();

      // Hitung tarikan & gerak ikan berdasarkan pola saat ini
      let fishPull = sp.pullPower;
      let reelEff = 1.0;
      if (round.moveState === 'burst') {
        fishPull *= round.moveKind === 'sentak' ? 1.75 : 1.48;
        reelEff = round.moveKind === 'menyelam' ? 0.35 : 0.45;
      } else if (round.moveState === 'jump') {
        fishPull *= 1.38;
        reelEff = 0.25;
        const p = clamp(1 - round.moveTimer / 0.85, 0, 1);
        round.jumpHeight = Math.sin(p * Math.PI) * (sp.isBoss ? 78 : 56);
      } else if (round.moveState === 'tired') {
        fishPull *= 0.42;
        reelEff = 1.45;
        round.jumpHeight = 0;
      } else {
        round.jumpHeight = 0;
      }

      // Gerak horizontal ikan saat melawan
      const swaySpd = round.moveState === 'burst' ? 6.5 : round.moveState === 'tired' ? 1.8 : 3.4;
      round.fishOffsetX = Math.sin(round.elapsed * swaySpd) * (sp.isBoss ? 34 : 24);

      // Tegangan senar & jarak ikan
      const stability = rod.stability;
      if (round.holding) {
        // Menggulung senar: tegangan naik, ikan tertarik mendekat
        const rise = (20 + fishPull * 0.92) / stability;
        round.tension = clamp(round.tension + rise * dt, 0, 100);

        const zoneMult = round.tension >= 44 && round.tension <= 76 ? 1.24 : round.tension >= 20 ? 1.0 : 0.72;
        const pullSpeed = Math.max(5, (31 * rod.pullBonus * reelEff * zoneMult) - fishPull * 0.26);
        round.distance -= pullSpeed * dt;

        round.reelSoundTimer -= dt;
        if (round.reelSoundTimer <= 0) {
          round.reelSoundTimer = 0.19;
          emit('reel', { tension: round.tension });
        }
      } else {
        // Mengulur senar: tegangan turun cepat, ikan menjauh perlahan
        const drop = (46 + (round.moveState === 'tired' ? 14 : 0)) * (0.92 + (stability - 1) * 0.3);
        round.tension = clamp(round.tension - drop * dt, 0, 100);
        const driftOut = round.moveState === 'tired' ? 3.5 : (7.5 + fishPull * 0.24);
        round.distance += driftOut * dt;
      }

      // Cek bahaya putus senar (zona merah > 76) atau loncat terlalu tegang
      if (round.tension >= 76) {
        const extra = round.moveState === 'jump' ? 1.45 : 1.0;
        round.snapHeat += ((round.tension - 73) * 0.044 * extra) * dt;
      } else {
        round.snapHeat = Math.max(0, round.snapHeat - 0.65 * dt);
      }

      if (round.moveState === 'jump' && round.holding && round.tension > 66) {
        round.snapHeat += 0.45 * dt;
      }

      if (round.tension >= 99 || round.snapHeat >= 1.0) {
        failFight('snap');
        return;
      }

      // Cek terlalu kendur (biru < 11) atau ikan kabur terlalu jauh
      if (round.tension <= 11) {
        round.slackHeat += 0.56 * dt;
      } else {
        round.slackHeat = Math.max(0, round.slackHeat - 0.9 * dt);
      }

      if (round.slackHeat >= 1.0 || round.distance >= round.maxDistance + 42) {
        failFight('slack');
        return;
      }

      // Update posisi visual ikan di air sesuai jarak (makin dekat = makin turun mendekati pemancing, tetap di kanan ujung joran)
      const prog = clamp(1 - round.distance / Math.max(1, round.maxDistance), 0, 1);
      round.bobberY = lerp(round.bobberTargetY, 514, prog);
      const minFightX = lerp(90, 245, prog);
      round.bobberX = clamp(round.bobberTargetX + round.fishOffsetX * (1 - prog * 0.45), minFightX, W - 56);

      if (round.distance <= 0) {
        landFish();
      }
    }

    function setHold(down) {
      if (round.done) return;
      const next = Boolean(down);
      if (next && !round.holding) {
        if (round.phase === 'idle') {
          round.holding = true;
          beginCharge();
          return;
        }
        if (round.phase === 'bite') {
          round.holding = true;
          hookFish();
          return;
        }
        if (round.phase === 'catch' && !round.pendingWin && round.catchTimer < 1.15) {
          round.phase = 'idle';
          round.catchTimer = 0;
          round.holding = true;
          beginCharge();
          return;
        }
      } else if (!next && round.holding) {
        round.holding = false;
        if (round.phase === 'charging') {
          releaseCast();
          return;
        }
      }
      round.holding = next;
    }

    function tapAction() {
      if (round.done) return;
      if (round.phase === 'bite') {
        hookFish();
      } else if (round.phase === 'catch' && !round.pendingWin) {
        round.phase = 'idle';
        round.catchTimer = 0;
      }
    }

    function update(dt) {
      if (round.done) return;
      const step = Math.min(0.05, Math.max(0, dt));
      round.elapsed += step;

      // Hitung mundur waktu (berhenti saat kartu menang sedang tampil)
      if (!round.pendingWin) {
        round.timeLeft = Math.max(0, round.timeLeft - step);
        if (round.timeLeft <= 0) {
          const ok = levelDef.isBoss ? round.bossCaught : round.score >= levelDef.targetScore;
          finishRound(ok ? 'win' : 'lose', 'time');
          return;
        }
      }

      if (round.phase === 'charging') {
        round.castPower += round.castDir * levelDef.meterSpeed * step;
        if (round.castPower >= 1) {
          round.castPower = 1;
          round.castDir = -1;
        } else if (round.castPower <= 0.06) {
          round.castPower = 0.06;
          round.castDir = 1;
        }
      } else if (round.phase === 'casting') {
        round.castTimer += step;
        const t = clamp(round.castTimer / round.castDuration, 0, 1);
        round.bobberX = lerp(W * 0.25, round.bobberTargetX, t);
        round.bobberY = lerp(540, round.bobberTargetY, t) - Math.sin(t * Math.PI) * 115;
        if (t >= 1) startWaiting();
      } else if (round.phase === 'waiting') {
        round.waitTimer -= step;
        if (round.nibbleTimer > 0) {
          round.nibbleTimer -= step;
          if (round.nibbleTimer <= 0) {
            emit('nibble', { x: round.bobberX, y: round.bobberY });
          }
        }
        if (round.waitTimer <= 0) triggerBite();
      } else if (round.phase === 'bite') {
        round.biteTimer -= step;
        if (round.biteTimer <= 0) {
          round.combo = 0;
          round.activeFish = null;
          round.phase = 'idle';
          emit('missed', { x: round.bobberX, y: round.bobberY });
        }
      } else if (round.phase === 'fight') {
        updateFight(step);
      } else if (round.phase === 'catch') {
        round.catchTimer -= step;
        if (round.catchTimer <= 0) {
          if (round.pendingWin) {
            finishRound('win', levelDef.isBoss ? 'boss' : 'target');
          } else {
            round.phase = 'idle';
          }
        }
      }
    }

    return Object.assign(round, {
      setHold,
      tapAction,
      selectBait,
      update,
    });
  }

  /* ---------- Antarmuka ---------- */

  const Supis = window.Supis;
  const { sound, el } = Supis;

  // PRNG visual terpisah agar efek/partikel/awan tidak mengganggu urutan Math.random() saat battle
  let fxSeed = (Date.now() ^ 0x5f3759df) >>> 0;
  function fxRand() {
    fxSeed = (fxSeed * 1664525 + 1013904223) >>> 0;
    return fxSeed / 4294967296;
  }

  // Suara sintesis khas Pancing Juara
  sound.define({
    'pancing-cast': [
      ['noise', 1800, 520, 0.16, 0.24, 0],
      ['triangle', 320, 620, 0.14, 0.18, 0.02],
    ],
    'pancing-splash': [
      ['noise', 900, 320, 0.18, 0.34, 0],
      ['sine', 240, 120, 0.16, 0.22, 0.02],
    ],
    'pancing-nibble': [
      ['sine', 420, 560, 0.07, 0.18, 0],
    ],
    'pancing-bite': [
      ['noise', 1600, 420, 0.14, 0.36, 0],
      ['square', 784, 1047, 0.09, 0.15, 0],
      ['square', 1047, 1319, 0.13, 0.15, 0.08],
    ],
    'pancing-hook': [
      ['triangle', 523, 880, 0.1, 0.26, 0],
      ['sine', 1047, 1319, 0.14, 0.2, 0.06],
    ],
    'pancing-reel': [
      ['triangle', 520, 640, 0.035, 0.12, 0],
    ],
    'pancing-jump': [
      ['noise', 2200, 600, 0.22, 0.36, 0],
      ['sine', 340, 740, 0.16, 0.22, 0],
    ],
    'pancing-catch': [
      ['triangle', 523, 523, 0.08, 0.25, 0],
      ['triangle', 659, 659, 0.08, 0.25, 0.08],
      ['triangle', 784, 784, 0.09, 0.25, 0.16],
      ['sine', 1047, 1047, 0.24, 0.24, 0.25],
    ],
    'pancing-snap': [
      ['noise', 2800, 420, 0.18, 0.4, 0],
      ['sawtooth', 420, 120, 0.22, 0.22, 0],
    ],
    'pancing-boss': [
      ['sawtooth', 180, 260, 0.16, 0.2, 0],
      ['square', 392, 523, 0.14, 0.16, 0.14],
      ['square', 523, 659, 0.24, 0.16, 0.28],
    ],
  });

  /* ---------- Buku Koleksi Tersimpan per Akun (Supis.store) ---------- */
  let collection = { version: 1, fish: {} };

  function loadCollection() {
    if (!Supis.store) return;
    const session = Supis.store.get('session', null);
    const raw = Supis.store.get(collectionKey(session), null);
    collection = normalizeCollection(raw);
  }

  function saveCollection() {
    if (!Supis.store || Supis.bot) return;
    const session = Supis.store.get('session', null);
    Supis.store.set(collectionKey(session), collection);
  }

  loadCollection();

  /* ---------- Gambar Ikan Prosedural Unik (60 Spesies) ---------- */
  function drawSpeciesArt(ctx, sp, x, y, scale, flipX, silhouette, time) {
    const a = sp.art;
    const sc = scale || 1;
    const wag = silhouette || Supis.reducedMotion ? 0 : Math.sin((time || 0) * 8) * 3.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale((flipX ? -1 : 1) * sc, sc);

    const bodyFill = silhouette ? '#122838' : a.body;
    const bellyFill = silhouette ? '#173245' : a.belly;
    const finFill = silhouette ? '#0d1f2d' : a.fin;
    const strokeCol = silhouette ? '#294d66' : 'rgba(10, 22, 34, 0.72)';

    // Parameter dimensi per bentuk tubuh
    let rx = 28;
    let ry = 12;
    let tailX = -26;
    if (a.shape === 'bulat') { rx = 25; ry = 17; tailX = -23; }
    else if (a.shape === 'pipih') { rx = 22; ry = 20; tailX = -20; }
    else if (a.shape === 'panjang') { rx = 38; ry = 10; tailX = -35; }
    else if (a.shape === 'kumis') { rx = 30; ry = 13; tailX = -28; }
    else if (a.shape === 'marlin') { rx = 34; ry = 11; tailX = -32; }
    else if (a.shape === 'hiu') { rx = 34; ry = 12; tailX = -32; }
    else if (a.shape === 'pari') { rx = 24; ry = 21; tailX = -22; }
    else if (a.shape === 'belut') { rx = 39; ry = 7.5; tailX = -36; }
    else if (a.shape === 'lentera') { rx = 23; ry = 16; tailX = -21; }

    // Sirip ekor
    ctx.fillStyle = finFill;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.6;
    if (a.shape === 'pari') {
      // Ekor cambuk panjang pari
      ctx.strokeStyle = finFill;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tailX + 4, 0);
      ctx.quadraticCurveTo(tailX - 14, wag * 1.4, tailX - 28, wag * 0.8);
      ctx.stroke();
    } else if (a.shape === 'hiu' || a.shape === 'marlin') {
      // Ekor sabit tajam
      ctx.beginPath();
      ctx.moveTo(tailX + 4, 0);
      ctx.quadraticCurveTo(tailX - 8, -14 + wag, tailX - 16, -18 + wag);
      ctx.lineTo(tailX - 6, 0);
      ctx.quadraticCurveTo(tailX - 8, 12 + wag, tailX - 14, 15 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(tailX + 3, 0);
      ctx.lineTo(tailX - 13, -ry * 0.85 + wag);
      ctx.lineTo(tailX - 8, wag * 0.4);
      ctx.lineTo(tailX - 13, ry * 0.85 + wag);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Sirip punggung & sirip bawah
    if (a.shape === 'hiu') {
      ctx.beginPath();
      ctx.moveTo(-4, -ry + 2);
      ctx.quadraticCurveTo(0, -ry - 15, 9, -ry + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (a.shape === 'marlin') {
      ctx.beginPath();
      ctx.moveTo(-16, -ry + 2);
      ctx.quadraticCurveTo(2, -ry - 16, 16, -ry + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (a.shape === 'pari') {
      // Sayap lebar pari
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.quadraticCurveTo(0, -26, -18, -4);
      ctx.lineTo(-18, 4);
      ctx.quadraticCurveTo(0, 26, 16, 0);
      ctx.closePath();
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.45, -ry * 0.72);
      ctx.quadraticCurveTo(0, -ry - 8, rx * 0.38, -ry * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-rx * 0.35, ry * 0.7);
      ctx.quadraticCurveTo(-rx * 0.05, ry + 7, rx * 0.25, ry * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Badan utama (kecuali pari yang sudah tergambar sayapnya)
    if (a.shape !== 'pari') {
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.fill();

      // Bagian perut lebih cerah
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.clip();
      ctx.fillStyle = bellyFill;
      ctx.beginPath();
      ctx.ellipse(2, ry * 0.52, rx * 0.92, ry * 0.68, 0, 0, TAU);
      ctx.fill();

      // Corak unik spesies (garis, totol, pita, sisik, bercahaya)
      if (!silhouette) {
        if (a.mark === 'garis') {
          ctx.strokeStyle = a.markColor;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-rx * 0.7, -ry * 0.15);
          ctx.quadraticCurveTo(0, -ry * 0.32, rx * 0.65, -ry * 0.1);
          ctx.stroke();
        } else if (a.mark === 'pita') {
          ctx.fillStyle = a.markColor;
          for (let k = -2; k <= 1; k++) {
            ctx.fillRect(k * (rx * 0.34), -ry, 4.2, ry * 1.15);
          }
        } else if (a.mark === 'totol') {
          ctx.fillStyle = a.markColor;
          for (const [ox, oy, rr] of [[-12, -3, 2.5], [-3, -5, 2.8], [6, -2, 2.3], [-7, 3, 2.1], [2, 3, 2.2]]) {
            ctx.beginPath();
            ctx.arc(ox * (rx / 28), oy * (ry / 14), rr, 0, TAU);
            ctx.fill();
          }
        } else if (a.mark === 'sisik') {
          ctx.strokeStyle = a.markColor;
          ctx.lineWidth = 1.2;
          for (let ix = -14; ix <= 10; ix += 8) {
            ctx.beginPath();
            ctx.arc(ix, -2, 4.5, -0.7, 0.7);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(ix + 4, 3, 4.5, -0.7, 0.7);
            ctx.stroke();
          }
        } else if (a.mark === 'bercahaya') {
          ctx.fillStyle = a.markColor;
          for (const [ox, oy, rr] of [[-16, -2, 2.6], [-6, -4, 3.2], [4, -2, 2.8], [13, 0, 2.2], [-2, 4, 2.1]]) {
            ctx.beginPath();
            ctx.arc(ox * (rx / 28), oy * (ry / 13), rr, 0, TAU);
            ctx.fill();
          }
        }
      }
      ctx.restore();

      // Garis tepi badan
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
      ctx.stroke();
    } else if (!silhouette && (a.mark === 'totol' || a.mark === 'bercahaya')) {
      ctx.fillStyle = a.markColor;
      for (const [ox, oy] of [[-6, -8], [2, -10], [-6, 8], [2, 10], [-10, 0]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 2.4, 0, TAU);
        ctx.fill();
      }
    }

    // Paruh marlin, kumis lele/patin, atau sungut lentera
    if (a.shape === 'marlin') {
      ctx.strokeStyle = silhouette ? '#294d66' : '#e0f2fe';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx - 2, -1);
      ctx.lineTo(rx + 20, -3);
      ctx.stroke();
    } else if (a.shape === 'kumis') {
      ctx.strokeStyle = silhouette ? '#294d66' : a.markColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx - 4, 2);
      ctx.quadraticCurveTo(rx + 8, 8, rx + 15, 13);
      ctx.moveTo(rx - 5, 4);
      ctx.quadraticCurveTo(rx + 5, 12, rx + 11, 17);
      ctx.stroke();
    } else if (a.shape === 'lentera') {
      ctx.strokeStyle = silhouette ? '#294d66' : a.fin;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx * 0.4, -ry * 0.7);
      ctx.quadraticCurveTo(rx + 10, -ry - 6, rx + 13, -3);
      ctx.stroke();
      ctx.fillStyle = silhouette ? '#294d66' : '#fef08a';
      ctx.beginPath();
      ctx.arc(rx + 13, -3, 3.6, 0, TAU);
      ctx.fill();
    }

    // Sirip dada kecil
    ctx.fillStyle = finFill;
    ctx.beginPath();
    ctx.ellipse(rx * 0.12, ry * 0.28, 7, 3.5, 0.45, 0, TAU);
    ctx.fill();

    // Mata ikan
    if (!silhouette) {
      const ex = a.shape === 'pari' ? 8 : rx * 0.56;
      const ey = a.shape === 'pari' ? -4 : -ry * 0.22;
      ctx.fillStyle = a.eye;
      ctx.beginPath();
      ctx.arc(ex, ey, 3.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(ex + 1, ey, 1.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 0.2, ey - 1, 0.9, 0, TAU);
      ctx.fill();
    }

    // Mahkota kecil untuk Bos Legenda
    if (sp.isBoss && !silhouette) {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rx * 0.22, -ry - 1);
      ctx.lineTo(rx * 0.26, -ry - 9);
      ctx.lineTo(rx * 0.38, -ry - 4);
      ctx.lineTo(rx * 0.48, -ry - 10);
      ctx.lineTo(rx * 0.56, -ry - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ---------- Dialog Buku Koleksi 60 Ikan ---------- */
  let bookDialog = null;
  let bookCountEl = null;
  let bookTabsEl = null;
  let bookGridEl = null;
  let activeBookWater = 1;
  let pausedByBook = false;

  function ensureBookDialog() {
    if (bookDialog || typeof document === 'undefined' || !document.body) return;
    const title = el('h2', { id: 'pj-book-title' }, 'Buku Ikan Nusantara');
    bookCountEl = el('p', { class: 'pj-book-count' }, '0 / 60 Spesies');
    const closeBtn = el('button', { type: 'button', class: 'pj-book-close' }, 'Tutup');
    bookTabsEl = el('nav', { class: 'pj-book-tabs', 'aria-label': 'Pilih perairan' });
    bookGridEl = el('div', { class: 'pj-book-grid' });
    bookDialog = el('dialog', { class: 'pj-book', 'aria-labelledby': 'pj-book-title' }, [
      el('div', { class: 'pj-book-wrap' }, [
        el('div', { class: 'pj-book-head' }, [
          el('div', {}, [title, bookCountEl]),
          closeBtn,
        ]),
        bookTabsEl,
        bookGridEl,
      ]),
    ]);
    document.body.append(bookDialog);

    closeBtn.addEventListener('click', closeBook);
    bookDialog.addEventListener('close', () => {
      pausedByBook = false;
    });
    bookDialog.addEventListener('keydown', (ev) => {
      if (ev.code === 'KeyB' || ev.code === 'Escape') {
        ev.preventDefault();
        closeBook();
      }
      ev.stopPropagation();
    });
  }

  function renderBookContents() {
    if (!bookDialog) return;
    const totalFound = countCollected(collection, 0);
    bookCountEl.textContent = totalFound + ' / 60 Spesies Terkumpul';

    const tabs = WATERS.map((w) => {
      const found = countCollected(collection, w.id);
      const isAct = w.id === activeBookWater;
      const btn = el('button', {
        type: 'button',
        class: 'pj-book-tab' + (isAct ? ' is-active' : ''),
        'aria-pressed': isAct ? 'true' : 'false',
      }, w.short + ' ' + found + '/12');
      btn.addEventListener('click', () => {
        activeBookWater = w.id;
        sound.play('click');
        renderBookContents();
      });
      return btn;
    });
    bookTabsEl.replaceChildren(...tabs);

    const list = FISH_BY_WATER[activeBookWater] || [];
    const cards = list.map((sp) => {
      const rec = collection.fish[sp.id];
      const locked = !rec;
      const thumb = document.createElement('canvas');
      thumb.className = 'pj-fish-thumb';
      thumb.width = 160;
      thumb.height = 80;
      const g = thumb.getContext('2d');
      if (g) {
        drawSpeciesArt(g, sp, 80, 42, sp.isBoss ? 1.15 : 1.05, false, locked, 0);
      }

      const rar = RARITY_INFO[sp.rarity];
      const meta = locked
        ? 'Zona: ' + sp.zone.toUpperCase()
        : 'Rekor ' + formatWeight(rec.bestWeight) + ' · ' + rec.count + 'x';
      return el('article', {
        class: 'pj-fish-card' + (locked ? ' is-locked' : ''),
        'data-rarity': sp.rarity,
      }, [
        thumb,
        el('div', { class: 'pj-fish-name' }, locked ? '???' : sp.name),
        el('span', { class: 'pj-fish-badge', 'data-rarity': sp.rarity }, rar.label),
        el('div', { class: 'pj-fish-meta' }, meta),
      ]);
    });
    bookGridEl.replaceChildren(...cards);
  }

  function openBook() {
    if (Supis.bot) return;
    ensureBookDialog();
    if (!bookDialog || bookDialog.open) return;
    releaseAllInputs();
    activeBookWater = round ? round.water : 1;
    loadCollection();
    renderBookContents();
    pausedByBook = true;
    sound.play('click');
    if (typeof bookDialog.showModal === 'function') bookDialog.showModal();
  }

  function closeBook() {
    pausedByBook = false;
    if (bookDialog && bookDialog.open) bookDialog.close();
  }

  /* ---------- Shell & Canvas ---------- */
  let round = null;
  let activeSkin = Supis.skins.data(ID);
  let shake = 0;
  let flashAlpha = 0;
  let bannerText = '';
  let bannerSub = '';
  let bannerColor = '#fef08a';
  let bannerTimer = 0;

  // Efek visual (partikel, riak air, teks melayang, bayangan ikan bawah air, awan, kunang-kunang/bintang)
  const ripples = [];
  const particles = [];
  const floaters = [];
  const ambientFish = [];
  const clouds = [];
  const fireflies = [];

  // Input state
  let holdPointerId = null;
  let keyHolding = false;

  // Koordinat tombol dok bawah (480x680)
  const BTN_MAIN = { x: 14, y: 622, w: 294, h: 50 };
  const BTN_BOOK = { x: 318, y: 622, w: 148, h: 50 };
  const BAIT_BTNS = BAITS.map((b, i) => ({
    id: b.id,
    x: 14 + i * 115,
    y: 586,
    w: 108,
    h: 30,
  }));

  function initAmbient() {
    ambientFish.length = 0;
    for (let i = 0; i < 6; i++) {
      ambientFish.push({
        x: 50 + fxRand() * (W - 100),
        y: HORIZON_Y + 48 + fxRand() * 260,
        vx: (fxRand() < 0.5 ? -1 : 1) * (16 + fxRand() * 24),
        size: 12 + fxRand() * 14,
        phase: fxRand() * TAU,
      });
    }
    clouds.length = 0;
    for (let i = 0; i < 4; i++) {
      clouds.push({
        x: fxRand() * W,
        y: 66 + fxRand() * 76,
        scale: 0.72 + fxRand() * 0.55,
        speed: 6 + fxRand() * 7,
      });
    }
    fireflies.length = 0;
    for (let i = 0; i < 16; i++) {
      fireflies.push({
        x: fxRand() * W,
        y: 56 + fxRand() * 290,
        phase: fxRand() * TAU,
        spd: 1.2 + fxRand() * 2.2,
        r: 1.4 + fxRand() * 1.8,
      });
    }
  }
  initAmbient();

  function addRipple(x, y, maxR, color) {
    if (ripples.length > 14) ripples.shift();
    ripples.push({ x, y, r: 4, maxR: maxR || 42, life: 0.85, maxLife: 0.85, color: color || '#d8f8ff' });
  }

  function addFloater(text, x, y, color, size) {
    if (floaters.length > 10) floaters.shift();
    floaters.push({ text, x: clamp(x, 82, W - 82), y, color: color || '#fef08a', size: size || 20, life: 1.05, maxLife: 1.05 });
  }

  function spawnSplash(x, y, count, color) {
    const n = Supis.reducedMotion ? Math.min(4, count) : count;
    for (let i = 0; i < n && particles.length < 70; i++) {
      const a = -Math.PI * 0.9 + (i / Math.max(1, n - 1)) * Math.PI * 0.8 + (fxRand() - 0.5) * 0.3;
      const spd = 65 + fxRand() * 120;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 2 + fxRand() * 2.4,
        life: 0.35 + fxRand() * 0.35,
        maxLife: 0.7,
        color: color || '#e0f7ff',
        kind: 'drop',
      });
    }
  }

  function showBanner(text, sub, color, dur) {
    bannerText = text;
    bannerSub = sub || '';
    bannerColor = color || '#fef08a';
    bannerTimer = dur || 1.15;
  }

  function releaseAllInputs() {
    holdPointerId = null;
    keyHolding = false;
    if (round && !Supis.bot) round.setHold(false);
  }

  function syncHud() {
    if (!round) return;
    shell.setHud('level', round.level + '/50');
    shell.setHud('score', round.score);
    if (round.levelDef.isBoss) {
      shell.setHud('target', round.bossCaught ? 'BOS OK' : 'BOS');
    } else {
      shell.setHud('target', Supis.formatNumber(round.levelDef.targetScore));
    }
    shell.setHud('time', Math.ceil(round.timeLeft) + 'd');
  }

  function handleRoundEvent(name, data) {
    if (name === 'cast') {
      sound.play('pancing-cast');
      if (data.gold) {
        addFloater('LEMPAR EMAS!', W * 0.5, 420, '#fde047', 22);
      }
    } else if (name === 'splash') {
      sound.play('pancing-splash');
      addRipple(data.x, data.y, 44, data.gold ? '#fde047' : '#d8f8ff');
      spawnSplash(data.x, data.y, 10, '#e0f7ff');
    } else if (name === 'nibble') {
      sound.play('pancing-nibble');
      addRipple(data.x, data.y, 26, '#ffffff');
    } else if (name === 'bite') {
      sound.play(data.isBoss ? 'pancing-boss' : 'pancing-bite');
      addRipple(data.x, data.y, 64, data.isBoss ? '#fbbf24' : '#ff6b6b');
      spawnSplash(data.x, data.y, 14, data.isBoss ? '#fef08a' : '#ffffff');
      if (!Supis.reducedMotion) shake = data.isBoss ? 7 : 4;
      if (data.isBoss) {
        showBanner('BOS RAKSASA!', data.species.name, '#fbbf24', 1.4);
      }
    } else if (name === 'hook') {
      sound.play('pancing-hook', data.perfect ? 1.18 : 1.0);
      addFloater(data.perfect ? 'KAIT PAS!' : 'TERKAIT!', data.x, data.y - 26, data.perfect ? '#fde047' : '#7efce8', 22);
    } else if (name === 'reel') {
      sound.play('pancing-reel', 0.9 + (data.tension / 100) * 0.45);
    } else if (name === 'jump') {
      sound.play('pancing-jump');
      addRipple(data.x, data.y, 58, '#ffffff');
      spawnSplash(data.x, data.y, 16, '#e0f7ff');
      addFloater('MELOMPAT!', data.x, data.y - 44, '#38bdf8', 20);
    } else if (name === 'catch') {
      const info = data.catchInfo;
      const colRes = recordCatch(collection, info.species.id, info.weight);
      info.isNew = colRes.isNew;
      info.isRecord = colRes.isRecord;
      saveCollection();

      sound.play('pancing-catch', info.species.isBoss ? 1.18 : info.species.rarity === 'langka' ? 1.1 : 1.0);
      addRipple(data.x, data.y, 66, '#fef08a');
      if (activeSkin && activeSkin.spawnCatchFx) {
        activeSkin.spawnCatchFx(particles, data.x, data.y, fxRand);
      } else {
        spawnSplash(data.x, data.y, 16, '#fef08a');
      }
      if (!Supis.reducedMotion) {
        shake = info.species.isBoss ? 8 : 4;
        flashAlpha = info.species.isBoss ? 0.25 : 0.12;
      }
      addFloater('+' + info.points, data.x, data.y - 34, '#fde047', 24);
    } else if (name === 'snap') {
      sound.play('pancing-snap');
      if (!Supis.reducedMotion) shake = 8;
      showBanner('SENAR PUTUS!', 'Sisa senar: ' + (MAX_LINE_BREAKS - data.breaks), '#ff6b6b', 1.25);
    } else if (name === 'escape') {
      sound.play('pancing-snap', 0.82);
      addFloater('IKAN LEPAS!', data.x, data.y - 26, '#fca5a5', 21);
    } else if (name === 'missed') {
      sound.play('error');
      addFloater('TELAT!', data.x, data.y - 24, '#fca5a5', 20);
    } else if (name === 'bait') {
      sound.play('click');
    } else if (name === 'end') {
      if (data.result === 'win') {
        shell.finish({
          result: 'win',
          score: data.score,
          stars: data.stars,
          title: round.levelDef.isBoss ? 'Bos Ditaklukkan!' : 'Perairan Tuntas!',
          text:
            'Tangkapan ' + data.catches + ' ikan, skor ' + Supis.formatNumber(data.score) +
            (data.lineBreaks === 0 ? ', tanpa putus senar!' : '.'),
        });
      } else {
        shell.finish({
          result: 'lose',
          score: data.score,
          stars: 0,
          title: data.reason === 'breaks' ? 'Senar Habis!' : 'Waktu Habis!',
          text:
            data.reason === 'breaks'
              ? 'Senar putus 3 kali. Lepas tarikan saat jarum masuk zona merah.'
              : 'Target belum tercapai. Incar zona emas dan pakai umpan terbaikmu.',
        });
      }
    }
  }

  function startRound(levelNum) {
    const idx = clamp((levelNum || 1) - 1, 0, campaign.length - 1);
    const lv = campaign[idx];
    closeBook();
    releaseAllInputs();
    ripples.length = 0;
    particles.length = 0;
    floaters.length = 0;
    shake = 0;
    flashAlpha = 0;
    bannerTimer = 0;
    activeSkin = Supis.skins.data(ID);
    loadCollection();
    round = createRound(lv, handleRoundEvent);
    syncHud();
    showBanner(lv.waterName, lv.isBoss ? 'BOS: ' + WATERS[lv.water - 1].bossName : lv.name, '#fde047', 1.4);
  }

  const shell = Supis.mount({
    id: ID,
    campaign,
    hud: [
      { id: 'level', label: 'Level', value: '1/50' },
      { id: 'score', label: 'Skor', value: 0 },
      { id: 'target', label: 'Target', value: '1.050' },
      { id: 'time', label: 'Waktu', value: '75d' },
    ],
    pausable: true,
    intro: {
      title: 'Pancing Juara',
      text: 'Tahan untuk melempar, ketuk saat disambar, lalu atur tarik ulur tegangan senar di 5 perairan Nusantara.',
    },
    onReady() {
      activeSkin = Supis.skins.data(ID);
      loadCollection();
      const idx = clamp((shell.level || 1) - 1, 0, campaign.length - 1);
      round = createRound(campaign[idx], () => {});
      syncHud();
    },
    onStart({ level }) {
      startRound(level);
    },
    onPause() {
      releaseAllInputs();
    },
    onResume() {
      releaseAllInputs();
    },
  });

  const view = Supis.canvas(shell.stage, W, H, 'Arena Pancing Juara dengan pemandangan air Nusantara');
  const { canvas, ctx } = view;
  canvas.style.touchAction = 'none';

  document.addEventListener('supis:skin', (ev) => {
    if (!ev.detail || ev.detail.game === ID) {
      activeSkin = Supis.skins.data(ID);
    }
  });
  document.addEventListener('supis:account', () => {
    loadCollection();
    if (bookDialog && bookDialog.open) renderBookContents();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAllInputs();
  });
  window.addEventListener('pagehide', releaseAllInputs);

  /* ---------- Warna Cahaya Dinamis Menurut Waktu & Perairan ---------- */
  // 4 fase waktu: 0 = Pagi Emas, 0.33 = Siang Cerah, 0.66 = Senja Jingga, 1.0 = Malam Aurora
  const TIME_STOPS = [
    { t: 0.0, skyTop: [40, 114, 168], skyMid: [112, 194, 218], skyBot: [255, 224, 162], waterTop: [36, 134, 168], waterBot: [10, 58, 82], sun: [255, 246, 200] },
    { t: 0.33, skyTop: [24, 108, 178], skyMid: [82, 182, 228], skyBot: [198, 238, 250], waterTop: [20, 132, 174], waterBot: [8, 52, 86], sun: [255, 252, 230] },
    { t: 0.64, skyTop: [36, 46, 98], skyMid: [188, 92, 76], skyBot: [255, 194, 110], waterTop: [54, 78, 116], waterBot: [14, 34, 62], sun: [255, 212, 128] },
    { t: 0.92, skyTop: [10, 18, 48], skyMid: [22, 48, 92], skyBot: [44, 96, 126], waterTop: [14, 46, 78], waterBot: [5, 18, 38], sun: [224, 242, 254] },
  ];

  function mixRgb(a, b, f) {
    return 'rgb(' + Math.round(lerp(a[0], b[0], f)) + ',' + Math.round(lerp(a[1], b[1], f)) + ',' + Math.round(lerp(a[2], b[2], f)) + ')';
  }

  function sampleSkyPalette(phase) {
    const p = ((phase % 1) + 1) % 1;
    let s0 = TIME_STOPS[TIME_STOPS.length - 1];
    let s1 = TIME_STOPS[0];
    let span = 1 - s0.t;
    let local = p >= s0.t ? (p - s0.t) / span : 0;
    for (let i = 0; i < TIME_STOPS.length - 1; i++) {
      if (p >= TIME_STOPS[i].t && p <= TIME_STOPS[i + 1].t) {
        s0 = TIME_STOPS[i];
        s1 = TIME_STOPS[i + 1];
        span = s1.t - s0.t;
        local = (p - s0.t) / Math.max(0.001, span);
        break;
      }
    }
    return {
      skyTop: mixRgb(s0.skyTop, s1.skyTop, local),
      skyMid: mixRgb(s0.skyMid, s1.skyMid, local),
      skyBot: mixRgb(s0.skyBot, s1.skyBot, local),
      waterTop: mixRgb(s0.waterTop, s1.waterTop, local),
      waterBot: mixRgb(s0.waterBot, s1.waterBot, local),
      sun: mixRgb(s0.sun, s1.sun, local),
      isNight: p > 0.72,
    };
  }

  function roundRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  /* ---------- Render Pemandangan Air Indah 60fps ---------- */
  function drawScenery(time, waterId, dayPhase) {
    const pal = sampleSkyPalette(dayPhase);
    const calm = Boolean(Supis.reducedMotion);
    const t = calm ? 0.6 : time;

    // 1. Langit bertransisi halus menurut waktu
    const skyG = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
    skyG.addColorStop(0, pal.skyTop);
    skyG.addColorStop(0.6, pal.skyMid);
    skyG.addColorStop(1, pal.skyBot);
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, W, HORIZON_Y);

    // Bintang & Aurora khusus malam / Palung Bintang
    if (pal.isNight || waterId === 5) {
      ctx.fillStyle = 'rgba(240, 249, 255, 0.72)';
      for (let i = 0; i < 24; i++) {
        const sx = (i * 67 + 23) % W;
        const sy = 50 + ((i * 41) % 130);
        const tw = calm ? 0.7 : 0.45 + 0.55 * Math.sin(t * 2.2 + i);
        ctx.globalAlpha = tw * 0.8;
        ctx.fillRect(sx, sy, i % 3 === 0 ? 2.4 : 1.6, i % 3 === 0 ? 2.4 : 1.6);
      }
      ctx.globalAlpha = 1;

      if (waterId === 5) {
        // Pita aurora berkilau di langit Palung Bintang
        ctx.save();
        for (let band = 0; band < 2; band++) {
          const ag = ctx.createLinearGradient(0, 56 + band * 26, W, 130 + band * 24);
          ag.addColorStop(0, 'rgba(45, 212, 191, 0)');
          ag.addColorStop(0.35, band === 0 ? 'rgba(45, 212, 191, 0.28)' : 'rgba(168, 85, 247, 0.24)');
          ag.addColorStop(0.7, 'rgba(56, 189, 248, 0.26)');
          ag.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = ag;
          ctx.beginPath();
          ctx.moveTo(0, 128 + band * 18);
          for (let x = 0; x <= W; x += 48) {
            const y = 96 + band * 22 + Math.sin(x * 0.015 + t * (0.7 + band * 0.3) + band) * 18;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(W, 152 + band * 18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Matahari atau Bulan
    const orbX = W * (0.72 - (dayPhase % 1) * 0.22);
    const orbY = 104 + Math.sin((dayPhase % 1) * Math.PI) * 34;
    const orbR = pal.isNight ? 20 : 25;
    const halo = ctx.createRadialGradient(orbX, orbY, orbR * 0.2, orbX, orbY, orbR * 2.8);
    halo.addColorStop(0, pal.sun);
    halo.addColorStop(0.45, pal.isNight ? 'rgba(125, 211, 252, 0.26)' : 'rgba(255, 215, 130, 0.34)');
    halo.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 2.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR, 0, TAU);
    ctx.fill();

    // Awan lembut bergerak pelan
    ctx.fillStyle = pal.isNight ? 'rgba(148, 197, 255, 0.14)' : 'rgba(255, 248, 236, 0.34)';
    for (let i = 0; i < clouds.length; i++) {
      const cl = clouds[i];
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(cl.scale, cl.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, TAU);
      ctx.arc(17, -6, 20, 0, TAU);
      ctx.arc(36, 0, 15, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Siluet latar belakang khas 5 perairan di atas horizon
    if (waterId === 1) {
      // Sungai Jernih: perbukitan hijau & pepohonan rindang
      ctx.fillStyle = 'rgba(24, 78, 72, 0.56)';
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.quadraticCurveTo(100, 152, 220, HORIZON_Y);
      ctx.quadraticCurveTo(350, 146, W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#184e3d';
      for (const [tx, tr] of [[34, 28], [72, 24], [412, 26], [452, 32]]) {
        ctx.beginPath();
        ctx.arc(tx, HORIZON_Y - 12, tr, 0, TAU);
        ctx.fill();
      }
    } else if (waterId === 2) {
      // Danau Senja: pegunungan berkabut 2 lapis
      ctx.fillStyle = 'rgba(66, 54, 96, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.lineTo(115, 142);
      ctx.lineTo(245, HORIZON_Y);
      ctx.lineTo(368, 148);
      ctx.lineTo(W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(34, 46, 76, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.quadraticCurveTo(140, 174, 280, HORIZON_Y);
      ctx.quadraticCurveTo(395, 178, W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();
    } else if (waterId === 3) {
      // Rawa Bakau: tajuk bakau rimbun & akar lengkung
      ctx.fillStyle = '#1b3a34';
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.quadraticCurveTo(60, 162, 130, HORIZON_Y);
      ctx.moveTo(330, HORIZON_Y);
      ctx.quadraticCurveTo(410, 156, W, HORIZON_Y);
      ctx.fill();
      ctx.strokeStyle = '#122822';
      ctx.lineWidth = 3.2;
      for (const bx of [26, 56, 86, 392, 424, 452]) {
        ctx.beginPath();
        ctx.moveTo(bx, HORIZON_Y - 22);
        ctx.quadraticCurveTo(bx + (bx < 240 ? 12 : -12), HORIZON_Y - 4, bx + (bx < 240 ? 18 : -18), HORIZON_Y + 8);
        ctx.stroke();
      }
    } else if (waterId === 4) {
      // Laut Lepas: pulau karang kecil di cakrawala & camar
      ctx.fillStyle = 'rgba(20, 62, 92, 0.68)';
      ctx.beginPath();
      ctx.moveTo(310, HORIZON_Y);
      ctx.quadraticCurveTo(365, 182, 438, HORIZON_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 250, 240, 0.75)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const bx = ((t * 24 + i * 150) % (W + 40)) - 20;
        const by = 92 + i * 24 + Math.sin(t * 3 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 7, by + 2);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + 2);
        ctx.stroke();
      }
    } else {
      // Palung Bintang: gugus tebing samudra gelap
      ctx.fillStyle = 'rgba(10, 26, 54, 0.85)';
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.lineTo(54, 178);
      ctx.lineTo(126, HORIZON_Y);
      ctx.moveTo(364, HORIZON_Y);
      ctx.lineTo(426, 174);
      ctx.lineTo(W, HORIZON_Y);
      ctx.fill();
    }

    // 2. Air Berlapis (Permukaan -> Dangkal -> Tengah -> Dalam)
    const waterG = ctx.createLinearGradient(0, HORIZON_Y, 0, WATER_BOTTOM);
    waterG.addColorStop(0, pal.waterTop);
    waterG.addColorStop(0.35, waterId === 3 ? '#14534e' : pal.waterTop);
    waterG.addColorStop(1, pal.waterBot);
    ctx.fillStyle = waterG;
    ctx.fillRect(0, HORIZON_Y, W, WATER_BOTTOM - HORIZON_Y);

    // 3. Pantulan Langit & Matahari/Bulan yang bergoyang lembut di permukaan air!
    const reflG = ctx.createLinearGradient(0, HORIZON_Y, 0, HORIZON_Y + 95);
    reflG.addColorStop(0, pal.skyBot);
    reflG.addColorStop(1, 'rgba(12, 48, 70, 0)');
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = reflG;
    ctx.fillRect(0, HORIZON_Y, W, 95);
    ctx.restore();

    // Garis-garis pantulan matahari/bulan berkilau
    for (let i = 0; i < 12; i++) {
      const ry = HORIZON_Y + 6 + i * 11;
      const rw = Math.max(10, (54 - i * 3.4) + Math.sin(t * 3.2 + i * 0.9) * 8);
      const rx = orbX + Math.sin(t * 2.1 + i * 1.3) * (6 + i * 0.7);
      ctx.fillStyle = pal.sun;
      ctx.globalAlpha = Math.max(0.06, 0.42 - i * 0.03);
      roundRect(ctx, rx - rw * 0.5, ry, rw, 2.8, 1.4);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Berkas cahaya matahari bawah air (God Rays lembut)
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const rx = 56 + i * 116 + Math.sin(t * 0.45 + i) * 14;
      const rayG = ctx.createLinearGradient(rx, HORIZON_Y + 12, rx + 42, WATER_BOTTOM - 20);
      rayG.addColorStop(0, waterId === 5 ? 'rgba(94, 234, 212, 0.14)' : 'rgba(210, 248, 255, 0.14)');
      rayG.addColorStop(1, 'rgba(210, 248, 255, 0)');
      ctx.fillStyle = rayG;
      ctx.beginPath();
      ctx.moveTo(rx, HORIZON_Y + 8);
      ctx.lineTo(rx + 32, HORIZON_Y + 8);
      ctx.lineTo(rx + 84, WATER_BOTTOM);
      ctx.lineTo(rx + 18, WATER_BOTTOM);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 5. Garis ombak/arus halus melintas permukaan air
    ctx.strokeStyle = 'rgba(224, 247, 255, 0.16)';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 6; row++) {
      const wy = HORIZON_Y + 28 + row * 56;
      const wx = ((t * (14 + row * 3) + row * 95) % (W + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 24, wy - 3, wx + 48, wy);
      ctx.stroke();
    }

    // 6. Hiasan tepi air khas perairan (teratai Danau, batu Sungai, bioluminesen Palung, kunang-kunang Rawa)
    if (waterId === 1) {
      // Batu sungai licin di sudut tepi
      ctx.fillStyle = '#365563';
      ctx.beginPath();
      ctx.ellipse(24, 542, 34, 18, 0.15, 0, TAU);
      ctx.ellipse(456, 536, 36, 16, -0.2, 0, TAU);
      ctx.fill();
    } else if (waterId === 2) {
      // Daun & bunga teratai di tepi danau
      for (const [lx, ly, r] of [[42, 488, 18], [434, 466, 20], [408, 496, 13]]) {
        ctx.fillStyle = '#2d6a4f';
        ctx.beginPath();
        ctx.ellipse(lx, ly, r, r * 0.55, 0, 0.25, TAU - 0.15);
        ctx.lineTo(lx, ly);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(434, 462, 5.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(434, 462, 2.3, 0, TAU);
      ctx.fill();
    } else if (waterId === 3 || waterId === 5) {
      // Kunang-kunang rawa atau plankton bioluminesen palung
      for (let i = 0; i < fireflies.length; i++) {
        const f = fireflies[i];
        const glow = 0.28 + 0.65 * Math.max(0, Math.sin(t * f.spd + f.phase));
        const fy = waterId === 5 ? HORIZON_Y + 26 + ((f.y * 1.4) % 310) : f.y;
        ctx.fillStyle = waterId === 5 ? 'rgba(94, 234, 212, ' + glow.toFixed(2) + ')' : 'rgba(253, 224, 71, ' + glow.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(t + f.phase) * 8, fy, f.r, 0, TAU);
        ctx.fill();
      }
    }

    // 7. Garis pemisah tipis zona kedalaman saat membidik lemparan
    if (round && (round.phase === 'charging' || round.phase === 'idle')) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.22)';
      ctx.lineWidth = 1.2;
      for (const zy of [334, 434]) {
        ctx.beginPath();
        ctx.moveTo(18, zy);
        ctx.lineTo(W - 18, zy);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(240, 250, 255, 0.52)';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('DALAM', W - 16, 286);
      ctx.fillText('TENGAH', W - 16, 386);
      ctx.fillText('DANGKAL', W - 16, 482);
      ctx.restore();
    }

    // 8. Bayangan siluet ikan berenang tenang di bawah permukaan air
    ctx.save();
    for (let i = 0; i < ambientFish.length; i++) {
      const f = ambientFish[i];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(f.vx >= 0 ? 1 : -1, 1);
      ctx.fillStyle = waterId === 5 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(4, 24, 38, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-f.size * 0.85, 0);
      ctx.lineTo(-f.size * 1.45, -f.size * 0.42);
      ctx.lineTo(-f.size * 1.45, f.size * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- Render Elemen Gameplay ---------- */
  function drawTopBar() {
    if (!round) return;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 24, 36, 0.72)';
    ctx.fillRect(0, 0, W, HUD_H);
    ctx.fillStyle = 'rgba(246, 196, 83, 0.42)';
    ctx.fillRect(0, HUD_H - 1.5, W, 1.5);

    // Kiri: Perairan & Joran aktif
    ctx.fillStyle = '#fff8e1';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(round.levelDef.waterName, 14, 15);
    ctx.fillStyle = '#99e6f2';
    ctx.font = '600 13px Lexend, sans-serif';
    ctx.fillText(round.rod.name, 14, 34);

    // Tengah: Progres target skor atau Bos
    const midX = W * 0.53;
    const barW = 140;
    const pct = round.levelDef.isBoss
      ? (round.bossCaught ? 1 : 0.2 + clamp(round.castCount * 0.2, 0, 0.5))
      : clamp(round.score / Math.max(1, round.levelDef.targetScore), 0, 1);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'center';
    const label = round.levelDef.isBoss
      ? (round.bossCaught ? 'BOS TERTANGKAP!' : 'MISI BOS')
      : Supis.formatNumber(round.score) + ' / ' + Supis.formatNumber(round.levelDef.targetScore);
    ctx.fillText(label, midX, 14);
    roundRect(ctx, midX - barW * 0.5, 25, barW, 11, 5.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    if (pct > 0.02) {
      roundRect(ctx, midX - barW * 0.5 + 1, 26, (barW - 2) * pct, 9, 4.5);
      ctx.fillStyle = round.levelDef.isBoss ? '#fbbf24' : '#2dd4bf';
      ctx.fill();
    }

    // Kanan: Sisa Senar (3 gulungan) & Kombo
    const remLines = MAX_LINE_BREAKS - round.lineBreaks;
    ctx.textAlign = 'right';
    ctx.fillStyle = remLines <= 1 ? '#fca5a5' : '#e0f7ff';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillText(round.combo >= 2 ? 'KOMBO x' + round.combo : 'SENAR', W - 14, 14);
    for (let i = 0; i < MAX_LINE_BREAKS; i++) {
      const cx = W - 22 - i * 20;
      const alive = i < remLines;
      ctx.fillStyle = alive ? '#fbbf24' : 'rgba(255, 255, 255, 0.16)';
      ctx.strokeStyle = alive ? '#fffbeb' : 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, 31, 6.2, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawCastMeter() {
    if (!round || round.phase !== 'charging') return;
    const mx = 32;
    const my = 326;
    const mw = 24;
    const mh = 216;

    ctx.save();
    // Bingkai pengukur vertikal di sisi kiri air
    roundRect(ctx, mx - 5, my - 28, mw + 62, mh + 42, 12);
    ctx.fillStyle = 'rgba(5, 24, 36, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 196, 83, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '700 14px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LEMPAR', mx - 1, my - 10);

    roundRect(ctx, mx, my, mw, mh, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill();

    // Zona Emas (target pas)
    const gsY = my + mh * (1 - round.levelDef.goldEnd);
    const geY = my + mh * (1 - round.levelDef.goldStart);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.fillRect(mx + 1, gsY, mw - 2, geY - gsY);

    // Isi daya lemparan saat ini
    const fillH = mh * round.castPower;
    const inGold = round.castPower >= round.levelDef.goldStart && round.castPower <= round.levelDef.goldEnd;
    roundRect(ctx, mx + 2, my + mh - fillH, mw - 4, Math.max(4, fillH), 6);
    ctx.fillStyle = inGold ? '#fde047' : '#38bdf8';
    ctx.fill();

    // Label zona di samping pengukur
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('EMAS', mx + mw + 6, (gsY + geY) * 0.5 + 4);
    ctx.fillStyle = '#e0f7ff';
    ctx.fillText(zoneFromPower(round.castPower).toUpperCase(), mx + mw + 6, my + mh - 4);
    ctx.restore();
  }

  function drawFightHud(time) {
    if (!round || round.phase !== 'fight' || !round.activeFish) return;
    const sp = round.activeFish;
    const px = 26;
    const py = 58;
    const pw = W - 52;
    const ph = 104;

    ctx.save();
    roundRect(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = 'rgba(5, 22, 34, 0.84)';
    ctx.fill();
    ctx.strokeStyle = round.tension >= 76 ? '#ef4444' : sp.isBoss ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Baris 1: Nama ikan & peringatan pola lawan
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = sp.isBoss ? '#fde047' : '#ffffff';
    ctx.font = '700 16px Lexend, sans-serif';
    ctx.fillText(sp.name, px + 14, py + 20);

    let statusText = 'TARIK TERUS';
    let statusCol = '#5eead4';
    if (round.moveState === 'warn') {
      statusText = round.moveKind === 'lompat' ? 'SIAP LOMPAT!' : 'SIAP SENTAK!';
      statusCol = '#fde047';
    } else if (round.moveState === 'burst') {
      statusText = round.moveKind === 'menyelam' ? 'MENYELAM!' : 'AWAS SENTAK!';
      statusCol = '#ff7b7b';
    } else if (round.moveState === 'jump') {
      statusText = 'MELOMPAT! ULUR!';
      statusCol = '#38bdf8';
    } else if (round.moveState === 'tired') {
      statusText = 'LELAH! TARIK!';
      statusCol = '#86efac';
    } else if (round.tension >= 76) {
      statusText = 'AWAS PUTUS!';
      statusCol = '#ff6b6b';
    } else if (round.tension <= 16) {
      statusText = 'KENDUR! TARIK!';
      statusCol = '#93c5fd';
    }

    ctx.textAlign = 'right';
    ctx.fillStyle = statusCol;
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText(statusText, px + pw - 14, py + 20);

    // Baris 2: Bilah Tegangan Senar (Biru Kendur | Hijau-Emas Ideal | Merah Bahaya)
    const tx = px + 14;
    const ty = py + 38;
    const tw = pw - 28;
    const th = 22;

    roundRect(ctx, tx, ty, tw, th, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fill();

    // 3 zona warna
    ctx.save();
    roundRect(ctx, tx + 2, ty + 2, tw - 4, th - 4, 6);
    ctx.clip();
    ctx.fillStyle = '#3b82f6'; // Kendur 0..22
    ctx.fillRect(tx, ty, tw * 0.22, th);
    ctx.fillStyle = '#10b981'; // Ideal 22..48
    ctx.fillRect(tx + tw * 0.22, ty, tw * 0.26, th);
    ctx.fillStyle = '#f59e0b'; // Emas 48..76
    ctx.fillRect(tx + tw * 0.48, ty, tw * 0.28, th);
    ctx.fillStyle = '#ef4444'; // Bahaya 76..100
    ctx.fillRect(tx + tw * 0.76, ty, tw * 0.24, th);
    ctx.restore();

    // Penunjuk jarum tegangan
    const needleX = tx + clamp(round.tension / 100, 0, 1) * tw;
    const pulse = round.tension >= 76 && !Supis.reducedMotion ? Math.sin(time * 24) * 2 : 0;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#071b28';
    ctx.lineWidth = 2.4;
    roundRect(ctx, needleX - 5 + pulse, ty - 4, 10, th + 8, 4);
    ctx.fill();
    ctx.stroke();

    // Baris 3: Bilah Jarak Tarik Ikan (100 -> 0 = Tertangkap)
    const prog = clamp(1 - round.distance / Math.max(1, round.maxDistance), 0, 1);
    const dy = py + 74;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TARIK', tx, dy + 8);

    const barX = tx + 54;
    const barW = tw - 54;
    roundRect(ctx, barX, dy, barW, 16, 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill();
    if (prog > 0.01) {
      roundRect(ctx, barX + 1.5, dy + 1.5, (barW - 3) * prog, 13, 6.5);
      ctx.fillStyle = '#2dd4bf';
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(prog * 100) + '%', barX + barW - 8, dy + 8.5);

    ctx.restore();
  }

  function drawCatchCard() {
    if (!round || round.phase !== 'catch' || !round.lastCatch) return;
    const info = round.lastCatch;
    const sp = info.species;
    const rar = RARITY_INFO[sp.rarity];
    const cx = 44;
    const cy = 128;
    const cw = W - 88;
    const ch = 228;

    ctx.save();
    roundRect(ctx, cx, cy, cw, ch, 18);
    ctx.fillStyle = 'rgba(7, 30, 44, 0.94)';
    ctx.fill();
    ctx.strokeStyle = rar.color;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Lencana BARU / REKOR
    if (info.isNew || info.isRecord) {
      roundRect(ctx, cx + cw - 98, cy + 12, 84, 24, 12);
      ctx.fillStyle = info.isNew ? '#f59e0b' : '#2dd4bf';
      ctx.fill();
      ctx.fillStyle = '#071b28';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.isNew ? 'BARU!' : 'REKOR!', cx + cw - 56, cy + 24);
    }

    // Lencana kelangkaan
    roundRect(ctx, cx + 14, cy + 12, 92, 24, 12);
    ctx.fillStyle = rar.badgeBg;
    ctx.fill();
    ctx.fillStyle = rar.badgeText;
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(rar.label.toUpperCase(), cx + 60, cy + 24);

    // Gambar ikan besar di tengah kartu
    drawSpeciesArt(ctx, sp, W * 0.5, cy + 92, sp.isBoss ? 1.85 : 1.65, false, false, round.elapsed);

    // Nama ikan, berat, dan poin
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Lexend, sans-serif';
    ctx.fillText(sp.name, W * 0.5, cy + 152);

    ctx.fillStyle = '#bae6fd';
    ctx.font = '600 16px Lexend, sans-serif';
    ctx.fillText('Berat ' + formatWeight(info.weight) + '   +' + Supis.formatNumber(info.points) + ' poin', W * 0.5, cy + 180);

    ctx.fillStyle = '#fde047';
    ctx.font = '600 14px Lexend, sans-serif';
    ctx.fillText(round.pendingWin ? 'TARGET TERCAPAI!' : 'Ketuk untuk lanjut melempar', W * 0.5, cy + 206);

    ctx.restore();
  }

  function drawBottomDock(time) {
    if (!round) return;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 22, 34, 0.94)';
    ctx.fillRect(0, WATER_BOTTOM, W, H - WATER_BOTTOM);
    ctx.fillStyle = 'rgba(246, 196, 83, 0.5)';
    ctx.fillRect(0, WATER_BOTTOM, W, 2);

    // Baris 1: 4 tombol Umpan (terbuka berdasarkan level)
    for (let i = 0; i < BAIT_BTNS.length; i++) {
      const b = BAIT_BTNS[i];
      const spec = BAITS[i];
      const unlocked = round.level >= spec.unlockLevel;
      const active = round.baitId === spec.id;

      roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fillStyle = active ? '#135a74' : unlocked ? 'rgba(20, 56, 76, 0.85)' : 'rgba(18, 32, 44, 0.65)';
      ctx.fill();
      ctx.strokeStyle = active ? '#fde047' : unlocked ? 'rgba(186, 230, 253, 0.35)' : 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = active ? 2.2 : 1.2;
      ctx.stroke();

      // Titik warna umpan
      ctx.fillStyle = unlocked ? spec.color : '#64748b';
      ctx.beginPath();
      ctx.arc(b.x + 12, b.y + b.h * 0.5, 4.5, 0, TAU);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = '700 13px Lexend, sans-serif';
      ctx.fillStyle = unlocked ? '#ffffff' : '#94a3b8';
      ctx.fillText(unlocked ? (i + 1) + ' ' + spec.name : 'Lv ' + spec.unlockLevel, b.x + 22, b.y + b.h * 0.5 + 0.5);
    }

    // Baris 2: Tombol Aksi Utama Besar (1 jempol!) + Tombol Buku Ikan
    let mainLabel = 'TAHAN: LEMPAR';
    let mainBg = '#0f766e';
    let mainBorder = '#5eead4';
    if (round.phase === 'charging') {
      mainLabel = 'LEPAS UNTUK LEMPAR!';
      mainBg = '#d97706';
      mainBorder = '#fef08a';
    } else if (round.phase === 'casting' || round.phase === 'waiting') {
      mainLabel = 'MENUNGGU SAMBARAN...';
      mainBg = '#1e3a5f';
      mainBorder = '#93c5fd';
    } else if (round.phase === 'bite') {
      mainLabel = 'SAMBAR! KETUK CEPAT!';
      mainBg = '#dc2626';
      mainBorder = '#fef08a';
    } else if (round.phase === 'fight') {
      mainLabel = round.holding ? 'MENARIK! (LEPAS = ULUR)' : 'TAHAN UNTUK TARIK';
      mainBg = round.holding ? '#ea580c' : '#0f766e';
      mainBorder = round.tension >= 76 ? '#fca5a5' : '#fde047';
    } else if (round.phase === 'catch') {
      mainLabel = 'LANJUT MEMANCING';
      mainBg = '#0d7377';
      mainBorder = '#fde047';
    }

    const bitePulse = round.phase === 'bite' && !Supis.reducedMotion ? Math.sin(time * 22) * 2 : 0;
    roundRect(ctx, BTN_MAIN.x - bitePulse * 0.5, BTN_MAIN.y - bitePulse * 0.5, BTN_MAIN.w + bitePulse, BTN_MAIN.h + bitePulse, 13);
    ctx.fillStyle = mainBg;
    ctx.fill();
    ctx.strokeStyle = mainBorder;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px Lexend, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mainLabel, BTN_MAIN.x + BTN_MAIN.w * 0.5, BTN_MAIN.y + BTN_MAIN.h * 0.5 + 1);

    // Tombol Buku Koleksi 60 Ikan
    const totalCol = countCollected(collection, 0);
    roundRect(ctx, BTN_BOOK.x, BTN_BOOK.y, BTN_BOOK.w, BTN_BOOK.h, 13);
    ctx.fillStyle = '#14445c';
    ctx.fill();
    ctx.strokeStyle = '#f6c453';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 15px Lexend, sans-serif';
    ctx.fillText('BUKU IKAN', BTN_BOOK.x + BTN_BOOK.w * 0.5, BTN_BOOK.y + 18);
    ctx.fillStyle = '#99f6e4';
    ctx.font = '700 13px Lexend, sans-serif';
    ctx.fillText(totalCol + '/60 [B]', BTN_BOOK.x + BTN_BOOK.w * 0.5, BTN_BOOK.y + 36);

    ctx.restore();
  }

  function render(time) {
    const waterId = round ? round.water : 1;
    const baseTime = WATERS[waterId - 1].timeBase;
    const dayDrift = round ? (round.elapsed / Math.max(40, round.levelDef.timeLimit)) * 0.18 : 0;
    const dayPhase = (baseTime + dayDrift) % 1;

    ctx.save();
    if (shake > 0.2 && !Supis.reducedMotion) {
      ctx.translate((fxRand() - 0.5) * shake, (fxRand() - 0.5) * shake);
    }

    // 1. Pemandangan air + langit + pantulan + god rays + bayangan ikan
    drawScenery(time, waterId, dayPhase);

    // 2. Riak melingkar di permukaan air
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      const prog = 1 - rp.life / rp.maxLife;
      const rad = rp.r + (rp.maxR - rp.r) * prog;
      ctx.save();
      ctx.globalAlpha = (1 - prog) * 0.78;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2.2 * (1 - prog) + 0.8;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rad, rad * 0.34, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Joran, senar, pelampung, dan ikan yang sedang ditarik/melompat
    if (round) {
      const sk = activeSkin || Supis.skins.data(ID);
      const bend = round.phase === 'fight' ? clamp(round.tension / 100, 0, 1) : round.phase === 'charging' ? round.castPower * 0.45 : 0.08;
      const rodBaseX = 48;
      const rodBaseY = WATER_BOTTOM + 12;
      const pullJitter = round.phase === 'fight' && round.tension > 72 && !Supis.reducedMotion ? Math.sin(time * 42) * 3 : 0;
      const rodTipX = 166 + bend * 46 + pullJitter;
      const rodTipY = 426 + bend * 48 - (round.phase === 'charging' ? round.castPower * 22 : 0);
      const rodCtrlX = 96 + bend * 22;
      const rodCtrlY = 472 - bend * 12;

      const showLine = round.phase === 'casting' || round.phase === 'waiting' || round.phase === 'bite' || round.phase === 'fight';
      if (showLine) {
        const lineEndX = round.bobberX;
        const lineEndY = round.bobberY - round.jumpHeight;
        sk.drawLine(ctx, rodTipX, rodTipY, lineEndX, lineEndY, round.phase === 'fight' ? round.tension : 14, time, {
          inFlight: round.phase === 'casting',
        });
      }

      if (round.phase === 'waiting' || round.phase === 'bite' || round.phase === 'casting') {
        const bobDip =
          round.phase === 'bite'
            ? 10 + Math.sin(time * 26) * 3
            : round.phase === 'waiting'
              ? Math.sin(time * 3.8) * 3
              : 0;

        // Siluet ikan mendekat ke pelampung saat menunggu sambaran!
        if (round.phase === 'waiting' && round.waitTimer < 1.2) {
          const approach = clamp(1 - round.waitTimer / 1.2, 0, 1);
          const sx = round.bobberX + (1 - approach) * 68;
          const sy = round.bobberY + 12 + (1 - approach) * 20;
          ctx.save();
          ctx.globalAlpha = 0.25 + approach * 0.3;
          ctx.fillStyle = '#041a26';
          ctx.beginPath();
          ctx.ellipse(sx, sy, 18, 7, 0.2, 0, TAU);
          ctx.fill();
          ctx.restore();
        }

        sk.drawBobber(ctx, round.bobberX, round.bobberY, time, { dip: bobDip });

        // Tanda seru SAMBAR! besar + cincin hitung mundur reaksi
        if (round.phase === 'bite') {
          const frac = clamp(round.biteTimer / Math.max(0.1, round.biteWindow), 0, 1);
          ctx.save();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(round.bobberX, round.bobberY - 4, 24 + frac * 18, -Math.PI * 0.5, -Math.PI * 0.5 + TAU * frac);
          ctx.stroke();

          ctx.font = '800 26px Lexend, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#450a0a';
          ctx.strokeText('SAMBAR!', round.bobberX, round.bobberY - 40);
          ctx.fillStyle = '#fde047';
          ctx.fillText('SAMBAR!', round.bobberX, round.bobberY - 40);
          ctx.restore();
        }
      } else if (round.phase === 'fight' && round.activeFish) {
        // Ikan melawan di permukaan / melompat ke udara!
        const sp = round.activeFish;
        const fy = round.bobberY - round.jumpHeight;
        const flip = Math.cos(round.elapsed * 3.4) < 0;
        if (round.jumpHeight > 4) {
          // Bayangan ikan di permukaan air saat melompat
          ctx.fillStyle = 'rgba(4, 22, 34, 0.32)';
          ctx.beginPath();
          ctx.ellipse(round.bobberX, round.bobberY + 4, 24, 7, 0, 0, TAU);
          ctx.fill();
        }
        drawSpeciesArt(ctx, sp, round.bobberX, fy, sp.isBoss ? 1.38 : 1.08, flip, false, time);
      }

      // Gambar joran di lapisan depan kiri bawah
      sk.drawRod(ctx, rodBaseX, rodBaseY, rodCtrlX, rodCtrlY, rodTipX, rodTipY, time, {
        reeling: round.phase === 'fight' && round.holding,
      });
    }

    // 4. Partikel cipratan air & efek skin
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'bubble') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
        ctx.stroke();
      } else if (pt.kind === 'goldwave') {
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, pt.r * 1.4, pt.r * 0.75, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5. Teks melayang
    for (let i = 0; i < floaters.length; i++) {
      const fl = floaters[i];
      const a = clamp(fl.life / fl.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '800 ' + fl.size + 'px Lexend, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(5, 22, 34, 0.9)';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }

    // 6. Pengukur Lemparan, Bilah Tegangan Adu Tarik, Kartu Tangkapan, Banner, HUD & Dok Bawah
    drawCastMeter();
    drawFightHud(time);
    drawCatchCard();

    if (bannerTimer > 0 && bannerText) {
      const a = clamp(bannerTimer / 0.35, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      roundRect(ctx, 56, 178, W - 112, bannerSub ? 66 : 48, 14);
      ctx.fillStyle = 'rgba(5, 22, 34, 0.86)';
      ctx.fill();
      ctx.strokeStyle = bannerColor;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = bannerColor;
      ctx.font = '800 20px Lexend, sans-serif';
      ctx.fillText(bannerText, W * 0.5, bannerSub ? 202 : 202);
      if (bannerSub) {
        ctx.fillStyle = '#e0f7ff';
        ctx.font = '600 14px Lexend, sans-serif';
        ctx.fillText(bannerSub, W * 0.5, 226);
      }
      ctx.restore();
    }

    if (flashAlpha > 0.01 && !Supis.reducedMotion) {
      ctx.fillStyle = 'rgba(255, 248, 210, ' + flashAlpha.toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    drawTopBar();
    drawBottomDock(time);

    ctx.restore();
  }

  /* ---------- Kontrol Sentuh, Mouse, & Keyboard ---------- */
  function hitRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    if (shell.state !== 'playing' || !round || round.done || pausedByBook) return;
    ev.preventDefault();
    const pt = view.toLogical(ev);

    // Cek tombol Buku Ikan
    if (hitRect(pt, BTN_BOOK)) {
      openBook();
      return;
    }

    // Cek 4 tombol umpan
    for (let i = 0; i < BAIT_BTNS.length; i++) {
      if (hitRect(pt, BAIT_BTNS[i])) {
        if (!round.selectBait(BAIT_BTNS[i].id)) sound.play('error');
        return;
      }
    }

    // Area air atau tombol aksi utama besar: mulai tahan (lempar/sambar/tarik)
    if (hitRect(pt, BTN_MAIN) || (pt.y >= HUD_H && pt.y <= WATER_BOTTOM)) {
      holdPointerId = ev.pointerId;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(ev.pointerId); } catch (err) { /* abaikan */ }
      }
      round.setHold(true);
    }
  });

  function onPointerRelease(ev) {
    if (ev.pointerId !== holdPointerId) return;
    holdPointerId = null;
    if (round && !keyHolding && !Supis.bot) round.setHold(false);
  }
  canvas.addEventListener('pointerup', onPointerRelease);
  canvas.addEventListener('pointercancel', onPointerRelease);
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  shell.onKey((code, info) => {
    if (code === 'KeyB') {
      if (!info || !info.repeat) {
        if (bookDialog && bookDialog.open) closeBook();
        else openBook();
      }
      return true;
    }
    if (pausedByBook) return true;
    const digit = /^(?:Digit|Numpad)([1-4])$/.exec(code);
    if (digit) {
      if (round && (!info || !info.repeat)) {
        const b = BAITS[Number(digit[1]) - 1];
        if (b && !round.selectBait(b.id)) sound.play('error');
      }
      return true;
    }
    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter') {
      if (!Supis.bot && round && (!info || !info.repeat)) {
        keyHolding = true;
        round.setHold(true);
      }
      return true;
    }
    return false;
  });

  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'NumpadEnter') {
      if (keyHolding) {
        keyHolding = false;
        if (round && holdPointerId === null && !Supis.bot) round.setHold(false);
      }
    }
  });

  /* ---------- Update Loop ---------- */
  function updateAmbient(dt) {
    const calm = Boolean(Supis.reducedMotion);
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].x += clouds[i].speed * dt * (calm ? 0.2 : 1);
      if (clouds[i].x > W + 60) clouds[i].x = -60;
    }
    for (let i = 0; i < ambientFish.length; i++) {
      const f = ambientFish[i];
      f.x += f.vx * dt * (calm ? 0.25 : 1);
      if (f.x > W + 40) f.x = -40;
      if (f.x < -40) f.x = W + 40;
    }
  }

  function update(dt) {
    if (!round || pausedByBook) return;

    // Sinkronkan lepas tombol keyboard jika terlepas saat fokus hilang
    if (keyHolding && !shell.keys.has('Space') && !shell.keys.has('Enter') && !shell.keys.has('NumpadEnter')) {
      keyHolding = false;
      if (holdPointerId === null && !Supis.bot) round.setHold(false);
    }

    round.update(dt);
    syncHud();
    updateAmbient(dt);

    if (round.phase === 'waiting' && fxRand() < dt * 1.4) {
      addRipple(round.bobberX, round.bobberY, 22, 'rgba(216, 248, 255, 0.8)');
    }
    if (round.phase === 'fight' && fxRand() < dt * 3.8) {
      addRipple(round.bobberX, round.bobberY, 30, 'rgba(224, 247, 255, 0.85)');
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 24);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].life -= dt;
      if (ripples[i].life <= 0) ripples.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
      else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.kind === 'bubble' ? -30 : 220) * dt;
      }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt;
      floaters[i].y -= 28 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
  }

  shell.loop(update, render);

  /* ---------- Otak AI Battle (shell.bot: easy / medium / hard berbeda nyata!) ---------- */
  let brain = {};
  if (Supis.bot) {
    shell.bot((dt, ai) => {
      if (!round || round.done) return;
      if (brain.round !== round) {
        brain = {
          round,
          idleWait: 0.25,
          targetCastPower: 0.78,
          biteReact: 0,
          biteMissed: false,
          fightCool: false,
          lastPhase: '',
        };
      }

      const lv = ai.level; // 'easy' | 'medium' | 'hard'
      const phaseChanged = brain.lastPhase !== round.phase;
      brain.lastPhase = round.phase;

      // Pilih umpan saat idle (easy: cacing; medium & hard: umpan tertinggi yang terbuka)
      if (round.phase === 'idle') {
        if (phaseChanged) {
          const baits = round.unlockedBaits;
          if (lv === 'hard' || lv === 'medium') {
            round.selectBait(baits[baits.length - 1].id);
          } else {
            round.selectBait(baits[0].id);
          }
          brain.idleWait =
            lv === 'easy'
              ? 1.05 + ai.rand() * 0.85
              : lv === 'medium'
                ? 0.42 + ai.rand() * 0.32
                : 0.04 + ai.rand() * 0.05;
          // Target daya lemparan: hard incar tepat zona emas, medium mendekati, easy cenderung dangkal/tengah
          const gMid = (round.levelDef.goldStart + round.levelDef.goldEnd) * 0.5;
          brain.targetCastPower =
            lv === 'hard'
              ? gMid + (ai.rand() - 0.5) * 0.03
              : lv === 'medium'
                ? clamp(gMid + (ai.rand() - 0.5) * 0.36, 0.34, 0.94)
                : 0.18 + ai.rand() * 0.5;
        }
        brain.idleWait -= dt;
        if (brain.idleWait <= 0) {
          round.setHold(true);
        }
        return;
      }

      if (round.phase === 'charging') {
        if (round.castPower >= brain.targetCastPower) {
          round.setHold(false);
        }
        return;
      }

      if (round.phase === 'bite') {
        if (phaseChanged) {
          // Waktu reaksi & peluang telat yang berbeda nyata
          brain.biteMissed = lv === 'easy' ? ai.rand() < 0.25 : lv === 'medium' ? ai.rand() < 0.08 : false;
          brain.biteReact =
            lv === 'hard'
              ? 0.06 + ai.rand() * 0.1
              : lv === 'medium'
                ? 0.38 + ai.rand() * 0.38
                : 0.72 + ai.rand() * 0.42;
        }
        if (!brain.biteMissed) {
          brain.biteReact -= dt;
          if (brain.biteReact <= 0) {
            round.setHold(true);
          }
        }
        return;
      }

      if (round.phase === 'fight') {
        // Kendali tegangan senar rapat di batas atas zona aman untuk hard, moderat untuk medium, longgar untuk easy
        const highLimit = lv === 'hard' ? 74 : lv === 'medium' ? 66 : 58;
        const lowLimit = lv === 'hard' ? 56 : lv === 'medium' ? 36 : 22;
        const avoidBurst =
          (round.moveState === 'burst' || round.moveState === 'jump') &&
          (lv === 'hard' ? round.tension > 56 : lv === 'medium' ? round.tension > 58 : ai.rand() < 0.3);

        if (round.tension >= highLimit || avoidBurst) brain.fightCool = true;
        else if (round.tension <= lowLimit) brain.fightCool = false;

        // Easy kadang ragu-ragu sebentar sehingga lebih lambat mengangkat ikan
        const hesitate = lv === 'easy' && ai.rand() < 0.16;
        round.setHold(!brain.fightCool && !hesitate);
        return;
      }

      if (round.phase === 'catch') {
        if (!round.pendingWin) {
          if (lv === 'hard' && round.catchTimer < 1.15) round.tapAction();
          else if (lv === 'medium' && round.catchTimer < 0.72) round.tapAction();
        }
      }
    });
  }

  shell.ready();
})();
