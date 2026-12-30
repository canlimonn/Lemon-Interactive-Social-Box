/* Lemon Interactive - Social Box Core Engine & Lobby (app.js) */
(function () {
  'use strict';

  const LOGICAL_W = 360;
  const LOGICAL_H = 640;
  const COUNTDOWN_SEC = 3.0;
  const STORAGE_KEY = 'lemonbox_profile_v1';
  const PEER_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const PEER_PREFIX = 'lemon-sbox-';

  const SEAT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];
  const BOT_NAMES = [
    'Piko', 'Vortex', 'BipBop', 'Mavi', 'Zıpır', 'Kıvılcım', 'Nova', 'Piksel',
    'Kage', 'Drako', 'Bambu', 'Zıpla', 'Bubo', 'Kaptan', 'Maske', 'Anka'
  ];
  const DIFF_ORDER = ['easy', 'normal', 'hard'];
  const DIFF_LABELS = { easy: 'KOLAY', normal: 'NORMAL', hard: 'ZOR' };

  const ROADMAP_GAMES = [
    { num: '01', name: 'Limon Sinyali', genre: 'Refleks', live: true },
    { num: '02', name: 'Piksel Kilit', genre: 'Zamanlama', live: true },
    { num: '03', name: 'Neon Hafıza', genre: 'Hafıza', live: true },
    { num: '04', name: 'Kare Kapmaca', genre: 'Strateji', live: true },
    { num: '05', name: 'Kasa Şifresi', genre: 'Tahmin', live: true },
    { num: '06', name: 'Turbo Çekiç', genre: 'Hız', live: true },
    { num: '07', name: 'Flaş Tepki', genre: 'Refleks', live: true },
    { num: '08', name: 'Kule Denge', genre: 'Zamanlama', live: true },
    { num: '09', name: 'Renk Ayırıcı', genre: 'Hız', live: true },
    { num: '10', name: 'İkiz Kartlar', genre: 'Hafıza', live: true },
    { num: '11', name: 'Bölge Savaşı', genre: 'Strateji', live: true },
    { num: '12', name: 'Saat Bombası', genre: 'Tahmin', live: true },
    { num: '13', name: 'Lazer Sıçrama', genre: 'Refleks', live: true },
    { num: '14', name: 'Ritim Nabzı', genre: 'Zamanlama', live: true },
    { num: '15', name: 'Kod Söken', genre: 'Hız', live: true },
    { num: '16', name: 'Pikselli Kayıp', genre: 'Hafıza', live: true },
    { num: '17', name: 'Pazarlık Masası', genre: 'Strateji', live: true },
    { num: '18', name: 'Blok Sayacı', genre: 'Tahmin', live: true },
    { num: '19', name: 'Sahte Limon', genre: 'Refleks', live: true },
    { num: '20', name: 'Yörünge Atışı', genre: 'Zamanlama', live: true },
    { num: '21', name: 'Köstebek Kim?', genre: 'Blöf', live: true },
    { num: '22', name: 'Projektör Avı', genre: 'Refleks', live: true },
    { num: '23', name: 'Çürük Sandık', genre: 'Strateji', live: true },
    { num: '24', name: 'Piksel Karikatür', genre: 'Parti', live: true },
    { num: '25', name: 'Sapan Düellosu', genre: 'Fizik', live: true },
    { num: '26', name: 'Kahve Taşmadan!', genre: 'Parti', live: true },
    { num: '27', name: 'Zehirli İkram', genre: 'Blöf', live: true },
    { num: '28', name: 'Kargo Bandı', genre: 'Strateji', live: true },
    { num: '29', name: 'Balon Şişirme', genre: 'Strateji', live: true },
    { num: '30', name: 'Simetri Ustası', genre: 'Parti', live: true },
    { num: '31', name: 'Tepsi Dengesi', genre: 'Fizik', live: true },
    { num: '32', name: 'Yazıcı Sıkıştı!', genre: 'Parti', live: true },
    { num: '33', name: 'Sahte Radar', genre: 'Blöf', live: true },
    { num: '34', name: 'Dev Meka-Limon', genre: 'Refleks', live: true },
    { num: '35', name: 'Borsa Çöküşü', genre: 'Strateji', live: true },
    { num: '36', name: 'Damga Duvarı', genre: 'Parti', live: true },
    { num: '37', name: 'Çengel Yarışı', genre: 'Fizik', live: true },
    { num: '38', name: 'Şefin Siparişi!', genre: 'Parti', live: true },
    { num: '39', name: 'Kimlik Kontrolü', genre: 'Blöf', live: true },
    { num: '40', name: 'Kale Kuşatması', genre: 'Strateji', live: true },
    { num: '41', name: 'Maskeli Balo', genre: 'Blöf', live: true },
    { num: '42', name: 'Mıknatıs Kutbu', genre: 'Fizik', live: true },
    { num: '43', name: 'Ses Mikseri', genre: 'Parti', live: true },
    { num: '44', name: 'Lazer Aynaları', genre: 'Strateji', live: true },
    { num: '45', name: 'Asansör Panik', genre: 'Refleks', live: true },
    { num: '46', name: 'Bavul Tartısı', genre: 'Blöf', live: true },
    { num: '47', name: 'Rüzgâr Yelkeni', genre: 'Fizik', live: true },
    { num: '48', name: 'Gölge Kuklası', genre: 'Parti', live: true },
    { num: '49', name: 'Enerji Şebekesi', genre: 'Strateji', live: true },
    { num: '50', name: 'Karanlık Labirent', genre: 'Refleks', live: true }
  ];

  const LOBBY_CATEGORIES = ['Tümü', 'Blöf', 'Strateji', 'Fizik', 'Parti', 'Refleks'];
  const MIXED_CATEGORIES = ['Blöf', 'Strateji', 'Fizik', 'Parti', 'Refleks'];
  const GAME_CATEGORY_MAP = {
    '01': 'Refleks', '02': 'Fizik', '03': 'Parti', '04': 'Strateji', '05': 'Blöf',
    '06': 'Refleks', '07': 'Refleks', '08': 'Fizik', '09': 'Refleks', '10': 'Parti',
    '11': 'Strateji', '12': 'Blöf', '13': 'Refleks', '14': 'Refleks', '15': 'Refleks',
    '16': 'Parti', '17': 'Strateji', '18': 'Blöf', '19': 'Refleks', '20': 'Fizik',
    '21': 'Blöf', '22': 'Refleks', '23': 'Strateji', '24': 'Parti', '25': 'Fizik',
    '26': 'Parti', '27': 'Blöf', '28': 'Strateji', '29': 'Strateji', '30': 'Parti',
    '31': 'Fizik', '32': 'Parti', '33': 'Blöf', '34': 'Refleks', '35': 'Strateji',
    '36': 'Parti', '37': 'Fizik', '38': 'Parti', '39': 'Blöf', '40': 'Strateji',
    '41': 'Blöf', '42': 'Fizik', '43': 'Parti', '44': 'Strateji', '45': 'Refleks',
    '46': 'Blöf', '47': 'Fizik', '48': 'Parti', '49': 'Strateji', '50': 'Refleks'
  };

  function getGameLobbyCategory(g) {
    if (!g) return 'Parti';
    if (g.category && MIXED_CATEGORIES.indexOf(g.category) >= 0) return g.category;
    const num = String(g.number || '').padStart(2, '0');
    if (GAME_CATEGORY_MAP[num]) return GAME_CATEGORY_MAP[num];
    const genre = String(g.genre || '');
    if (genre === 'Blöf' || genre === 'Tahmin') return 'Blöf';
    if (genre === 'Strateji') return 'Strateji';
    if (genre === 'Fizik' || genre === 'Zamanlama') return 'Fizik';
    if (genre === 'Refleks' || genre === 'Hız') return 'Refleks';
    return 'Parti';
  }

  // 8 original 32-bit style 12x12 pixel avatars
  const AVATARS = [
    {
      id: 0,
      name: 'Limon',
      color: '#FFE600',
      palette: { K: '#0D0E1B', Y: '#FFE600', H: '#FFF9A6', S: '#D4A800', G: '#00FF9D', D: '#00A364', W: '#FFFFFF', R: '#FF6B8A' },
      rows: [
        '.....KKGGK..',
        '....KGGDGK..',
        '..KKKYYYYKK.',
        '.KYYHYYYYYSK',
        'KYHYYYYYYYYK',
        'KYYKYYYYKYYK',
        'KYYKYYYYKYYK',
        'KYRYYKKYYRYK',
        'KYYYYYYYYYSK',
        '.KYYSSSSSSK.',
        '..KKKKKKKK..',
        '............'
      ]
    },
    {
      id: 1,
      name: 'Sibernet',
      color: '#00F0FF',
      palette: { K: '#0D0E1B', C: '#00F0FF', B: '#345299', L: '#7D96D9', D: '#1E2D59', R: '#FF3366', Y: '#FFE600' },
      rows: [
        '.....KK.....',
        '....KRRK....',
        '..KKKKKKKK..',
        '.KLLLLLLLLK.',
        'KBBBBBBBBBBK',
        'KBCCCCCCCCBK',
        'KBCKCCCCKCBK',
        'KBDCCCCCCDBK',
        'KBDDDDDDDDBK',
        '.KBBYYYYBBK.',
        '..KKKKKKKK..',
        '............'
      ]
    },
    {
      id: 2,
      name: 'Kedi',
      color: '#FF9933',
      palette: { K: '#0D0E1B', O: '#FF9933', L: '#FFC980', S: '#CC6611', P: '#FF6699', W: '#FFFFFF' },
      rows: [
        '.KK......KK.',
        'KOOKKKKKKOOK',
        'KOPOOOOOOPOK',
        'KOOOOOOOOOOK',
        'KOLOOOOOOLOK',
        'KOOKOOOOKOOK',
        'WOOOOPPOOOOW',
        '.KOOLLLLOOOK',
        'WOOOSLLSOOOW',
        '.KOOSSSSOOK.',
        '..KKKKKKKK..',
        '............'
      ]
    },
    {
      id: 3,
      name: 'Ahtapot',
      color: '#B366FF',
      palette: { K: '#0D0E1B', P: '#B366FF', L: '#DFBFFF', D: '#7829CC', C: '#00F0FF', W: '#FFFFFF' },
      rows: [
        '...KKKKKK...',
        '..KPPPPPPK..',
        '.KPLPPPPPPK.',
        '.KPPPPPPPPK.',
        'KPPWKPPWKPPK',
        'KPPKKPPKKPPK',
        'KPPPPPPPPPPK',
        '.KPPDPPDPPK.',
        'KPKPKPPKPKPK',
        'KK.KK..KK.KK',
        '............',
        '............'
      ]
    },
    {
      id: 4,
      name: 'Şövalye',
      color: '#C8D3F5',
      palette: { K: '#0D0E1B', M: '#C8D3F5', L: '#FFFFFF', D: '#7382B0', R: '#FF3366', Y: '#FFE600', C: '#00F0FF' },
      rows: [
        '...KKRRRKK..',
        '..KRRRRRRK..',
        '..KMMMMMMK..',
        '.KMLMMMMMDK.',
        '.KMMKKKKMMK.',
        'KMMKCCCCKMMK',
        'KMMKKKKKKMMK',
        'KMDMKMMKMDMK',
        '.KMDYYYYDMK.',
        '..KDDDDDDK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 5,
      name: 'Uzaylı',
      color: '#00FF9D',
      palette: { K: '#0D0E1B', G: '#00FF9D', L: '#B5FFE0', D: '#00A86B', M: '#B366FF', W: '#FFFFFF' },
      rows: [
        '..KK....KK..',
        '.KGMK..KMGK.',
        '..KKKKKKKK..',
        '.KGLGGGGGGK.',
        'KGGGGGGGGGGK',
        'KGKKKGGKKKGK',
        'KGKMKGGKMKGK',
        'KGKKKGGKKKGK',
        '.KGGKKKKGGK.',
        '..KGDDDDGK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 6,
      name: 'Tilki',
      color: '#FF6B35',
      palette: { K: '#0D0E1B', F: '#FF6B35', L: '#FFA673', S: '#BF3E15', W: '#FFFFFF' },
      rows: [
        'KK........KK',
        'KFK......KFK',
        'KFWK.KK.KWFK',
        'KFFKKFFKKFFK',
        'KFFFLFFFFFFK',
        'KWFKFFFFKFWK',
        'KWWFFFFFFWWK',
        'KWWWSKKSWWWK',
        '.KWWSSSSWWK.',
        '..KWWWWWWK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 7,
      name: 'Hayalet',
      color: '#E0F2FE',
      palette: { K: '#0D0E1B', W: '#E0F2FE', H: '#FFFFFF', S: '#8FBBE0', C: '#00F0FF', P: '#FF3366' },
      rows: [
        '...KKKKKK...',
        '..KWHHHHHK..',
        '.KWHWWWWWWK.',
        '.KWWWWWWWWK.',
        'KWWKKWWKKWWK',
        'KWWKKWWKKWWK',
        'KWPWWKKWWPWK',
        'KWWWWWWWWWWK',
        'KWWWSWWWSWWK',
        'KWKW.KK.WKWK',
        'KK.K....K.KK',
        '............'
      ]
    },
    {
      id: 8,
      name: 'Ninja',
      color: '#FF3366',
      palette: { K: '#0D0E1B', N: '#222848', D: '#13172C', R: '#FF3366', H: '#FF8AA8', F: '#FFD4A8', W: '#FFFFFF', C: '#00F0FF' },
      rows: [
        '..KKKKKKKK..',
        '.KNNNNNNNNK.',
        'KRRRRRRRRRRK',
        'KRHRRRRRRRRK',
        'KNNKKKKKKNNK',
        'KNKFFKKFFKNK',
        'KNKFCKKCFKNK',
        'KNNDDDDDDNNK',
        '.KNDDDDDDNK.',
        '..KDDDDDDK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 9,
      name: 'Ejder',
      color: '#00FF9D',
      palette: { K: '#0D0E1B', G: '#00FF9D', D: '#009E62', L: '#A8FFE0', Y: '#FFE600', O: '#FF9933', R: '#FF3366' },
      rows: [
        '.KK......KK.',
        'KYYK.KK.KYYK',
        '.KGYKGGKYGK.',
        '.KGLGGGGGGK.',
        'KGGGGGGGGGGK',
        'KGKYKGGKYKGK',
        'KGGGGGGGGGGK',
        'KGGDDGGDDGGK',
        '.KGGOOORGGK.',
        '..KDDDDDDK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 10,
      name: 'Panda',
      color: '#F4F6FF',
      palette: { K: '#0D0E1B', W: '#F4F6FF', S: '#B8C4E0', C: '#00F0FF', G: '#00FF9D', P: '#FF6699' },
      rows: [
        '.KKK....KKK.',
        'KKKKKKKKKKKK',
        'KKWWWWWWWWKK',
        '.KWWWWWWWWK.',
        'KWWKKWWKKWWK',
        'KWKCKWWKCKWK',
        'KWWKKWWKKWWK',
        'KWPWWKKWWPWK',
        '.KWWSSSSWWK.',
        '..KWWGGWWK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 11,
      name: 'Kurbağa',
      color: '#7CFF33',
      palette: { K: '#0D0E1B', G: '#7CFF33', L: '#CEFF9E', D: '#3BA30F', W: '#FFFFFF', Y: '#FFE600', P: '#FF6B8A' },
      rows: [
        '.KKKK..KKKK.',
        'KWWKKYYKKWWK',
        'KWKWGYYGWKWK',
        '.KGGGGGGGGK.',
        'KGLGGGGGGGGK',
        'KGGGGGGGGGGK',
        'KGPGGGGGGPGK',
        'KGGKKKKKKGGK',
        '.KGDDDDDDGK.',
        '..KDDDDDDK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 12,
      name: 'Baykuş',
      color: '#FFB84D',
      palette: { K: '#0D0E1B', B: '#C97B2B', L: '#FFB84D', D: '#7D4712', W: '#FFF5D6', C: '#00F0FF', Y: '#FFE600' },
      rows: [
        '.KK......KK.',
        'KLLKKKKKKLLK',
        '.KBBBBBBBBK.',
        'KBBWWWWWWBBK',
        'KBWCKWWKCWBK',
        'KBWWKYYKWWBK',
        'KBBWWYYWWBBK',
        'KBBLLLLLLBBK',
        '.KBDDDDDDBK.',
        '..KBBKKBBK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 13,
      name: 'Korsan',
      color: '#FF6B6B',
      palette: { K: '#0D0E1B', R: '#FF3366', W: '#F4F6FF', F: '#FFD4A8', S: '#D99B66', Y: '#FFE600', D: '#24294A' },
      rows: [
        '..KKKKKKKK..',
        '.KRRRRRRRRK.',
        'KRRWWRRRRRRK',
        'KRRRRRRRRRRK',
        'KFFKKKKKKFFK',
        'KFKDDKKWKFFK',
        'YFKDDKKFKFFY',
        'KFFFFSSFFFFK',
        '.KFFKKKKFFK.',
        '..KSSSSSSK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 14,
      name: 'Rakun',
      color: '#98A2D4',
      palette: { K: '#0D0E1B', G: '#98A2D4', L: '#DCE3FF', D: '#384066', W: '#FFFFFF', C: '#00F0FF' },
      rows: [
        'KK........KK',
        'KGK.KKKK.KGK',
        'KGWKGGGGKWGK',
        '.KGGGGGGGGK.',
        'KDDDDDDDDDDK',
        'KDKCKDDKCKDK',
        'KDDDWKKWDDDK',
        'KGGWWWWWWGGK',
        '.KGGWKKWGGK.',
        '..KGGGGGGK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 15,
      name: 'Anka',
      color: '#FFE600',
      palette: { K: '#0D0E1B', R: '#FF3366', O: '#FF9933', Y: '#FFE600', W: '#FFFFFF', C: '#00F0FF' },
      rows: [
        '..K..KK..K..',
        '.KRKKYYKKRK.',
        'KROKYYYYKORK',
        '.KOOYYYYOOK.',
        'KOOYYYYYYOOK',
        'KOYKCYYCKYOK',
        'KOOYYOOYYOOK',
        '.KROOOOOORK.',
        '..KRRYYRRK..',
        '...KRRRRK...',
        '....KKKK....',
        '............'
      ]
    }
  ];

  // Ensure every avatar row is strictly 12 characters
  AVATARS.forEach(function (av) {
    av.rows = av.rows.map(function (r) {
      if (r.length < 12) return r + '.'.repeat(12 - r.length);
      return r.slice(0, 12);
    });
  });

  // Safe localStorage
  function loadProfile() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          name: typeof p.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 10) : 'Oyuncu',
          avatarId: Number.isInteger(p.avatarId) && p.avatarId >= 0 && p.avatarId < AVATARS.length ? p.avatarId : 0,
          muted: Boolean(p.muted)
        };
      }
    } catch (_) {
      // ignore storage errors
    }
    return { name: 'Oyuncu', avatarId: 0, muted: false };
  }

  function saveProfile(p) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch (_) {
      // ignore storage errors
    }
  }

  // Deterministic PRNG (Mulberry32)
  function createRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Web Audio Chiptune SFX
  const AudioEngine = (function () {
    let ctx = null;
    let muted = false;

    function ensure() {
      if (muted) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        return ctx;
      } catch (_) {
        return null;
      }
    }

    function tone(freq, endFreq, dur, type, vol, delay) {
      const c = ensure();
      if (!c) return;
      try {
        const now = c.currentTime + (delay || 0);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq && endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
        }
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(vol || 0.08, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {
        // ignore audio errors
      }
    }

    return {
      unlock: function () { ensure(); },
      isMuted: function () { return muted; },
      setMuted: function (m) { muted = Boolean(m); },
      tap: function () { tone(520, 680, 0.055, 'square', 0.06, 0); },
      good: function () {
        tone(523.25, 659.25, 0.08, 'square', 0.07, 0);
        tone(783.99, 1046.5, 0.11, 'square', 0.07, 0.06);
      },
      bad: function () {
        tone(220, 110, 0.16, 'sawtooth', 0.08, 0);
        tone(140, 82, 0.14, 'square', 0.06, 0.08);
      },
      combo: function (n) {
        const step = Math.min(Math.max(1, Number(n) || 1), 10);
        const base = 440 * Math.pow(1.06, step);
        tone(base, base * 1.25, 0.09, 'square', 0.07, 0);
        tone(base * 1.5, base * 1.75, 0.1, 'triangle', 0.07, 0.05);
      },
      tick: function () { tone(760, 660, 0.05, 'triangle', 0.06, 0); },
      start: function () {
        tone(523.25, 523.25, 0.09, 'square', 0.07, 0);
        tone(659.25, 659.25, 0.09, 'square', 0.07, 0.08);
        tone(1046.5, 1174.66, 0.18, 'square', 0.08, 0.16);
      },
      win: function () {
        const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
        const times = [0, 0.08, 0.16, 0.25, 0.36, 0.44];
        for (let i = 0; i < notes.length; i++) {
          tone(notes[i], notes[i] * 1.02, i === notes.length - 1 ? 0.26 : 0.08, 'square', 0.07, times[i]);
        }
      }
    };
  })();

  // Avatar & Pixel helpers (Offscreen Sprite Matrix Baking + 4-Frame Idle Animation + Notched UI)
  function ensureAvatarsBaked() {
    if (window.PixelArt && typeof window.PixelArt.bakeAvatarFrames === 'function') {
      window.PixelArt.bakeAvatarFrames(AVATARS);
    }
  }

  function drawAvatar(ctx, avatarId, x, y, size, opts) {
    const idx = Math.abs(Number(avatarId) || 0) % AVATARS.length;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const sz = Math.max(12, Math.round(size || 24));
    const options = opts || {};
    const animFrame = typeof options.frame === 'number'
      ? options.frame
      : Math.floor((state.animClock || 0) * 4.5 + idx * 0.7) % 4;

    // Default contact shadow inside live canvas matches unless explicitly disabled
    const showShadow = options.contactShadow !== undefined
      ? Boolean(options.contactShadow)
      : (state.screen === 'gameScreen' && sz >= 18);

    if (window.PixelArt && typeof window.PixelArt.drawBakedAvatar === 'function') {
      if (window.PixelArt.drawBakedAvatar(ctx, idx, rx, ry, sz, {
        frame: options.animate === false ? 0 : animFrame,
        hitFlash: Boolean(options.hitFlash),
        contactShadow: showShadow
      })) {
        return;
      }
    }

    // Headless / fallback path (strictly integer rounded, hue-shifted selective outline)
    const av = AVATARS[idx];
    const grid = 12;
    const cell = sz / grid;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (let r = 0; r < grid; r++) {
      const row = av.rows[r];
      for (let c = 0; c < grid; c++) {
        const ch = row[c];
        if (ch === '.' || !ch) continue;
        const col = options.hitFlash ? '#FFFBE6' : av.palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.round(rx + c * cell),
          Math.round(ry + r * cell),
          Math.max(1, Math.round((c + 1) * cell) - Math.round(c * cell)),
          Math.max(1, Math.round((r + 1) * cell) - Math.round(r * cell))
        );
      }
    }
    ctx.restore();
  }

  function renderAvatarToCanvas(canvas, avatarId) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pad = Math.max(0, Math.floor((canvas.width % 12) / 2));
    const drawSize = canvas.width - pad * 2;
    drawAvatar(ctx, avatarId, pad, pad, drawSize, { animate: false, contactShadow: false });
  }

  function drawPixelBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow, 2);
      return;
    }
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    const bw = 2;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || '#42467A';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#27264D';
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, rh - bw * 2);
    ctx.fillStyle = '#5E6899';
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, 2);
    ctx.restore();
  }

  function drawPixelText(ctx, text, x, y, size, color, align, outlineColor) {
    const px = Math.round(size || 16);
    const rx = Math.round(x);
    const ry = Math.round(y);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.font = '900 ' + px + 'px "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    const str = String(text);
    if (outlineColor) {
      const safeOut = (outlineColor === '#000000' || outlineColor === '#000') ? '#121024' : outlineColor;
      const off = Math.max(2, Math.round(px * 0.12));
      ctx.fillStyle = safeOut;
      ctx.fillText(str, rx - off, ry);
      ctx.fillText(str, rx + off, ry);
      ctx.fillText(str, rx, ry - off);
      ctx.fillText(str, rx, ry + off);
      ctx.fillText(str, rx + off, ry + off);
    }
    ctx.fillStyle = color || '#FFFBE6';
    ctx.fillText(str, rx, ry);
    ctx.restore();
  }

  // Application State
  const profile = loadProfile();
  AudioEngine.setMuted(profile.muted);

  const state = {
    screen: 'introScreen',
    mode: 'solo', // 'solo' | 'host' | 'guest'
    roomCode: '',
    onlineActive: false,
    netStatus: 'local', // 'local' | 'connecting' | 'online' | 'offline'
    isHost: true,
    localPlayerId: 'local-0',
    autoFillBots: true,
    lobbyCategory: 'Tümü',
    selectedGameId: '',
    games: [],
    seats: [null, null, null, null], // player objects or null
    joinInput: '',
    // Match state
    activeGameDef: null,
    activeInstance: null,
    pendingPrivate: [],
    pendingPublic: [],
    matchPlayers: [],
    matchPhase: 'idle', // 'idle' | 'briefing' | 'countdown' | 'playing' | 'ended'
    readyMap: {},
    botReadyTimers: [],
    isTurnBased: false,
    turnCurrent: 1,
    turnTotal: 4,
    turnText: '',
    turnPct: 100,
    matchElapsed: 0,
    countdownLeft: 0,
    lastCountdownTick: 0,
    timeLeft: 0,
    matchDuration: 40,
    matchSeed: 12345,
    tournament: { active: false, index: 0, order: [], totals: {} },
    rafId: 0,
    lastFrameTs: 0,
    lastScoreSyncTs: 0,
    hudScoreCache: '',
    // Effects
    animClock: 0,
    particles: [],
    hitFlashes: [],
    popups: [],
    shakePower: 0,
    // Confetti
    confetti: [],
    confettiRaf: 0
  };

  // Networking (PeerJS WebRTC - lazy loaded)
  const Net = {
    peer: null,
    hostConn: null,
    clientConns: new Map(), // peerId -> conn
    peerLoadPromise: null,

    loadPeerJS: function () {
      if (window.Peer) return Promise.resolve(true);
      if (this.peerLoadPromise) return this.peerLoadPromise;
      this.peerLoadPromise = new Promise(function (resolve) {
        let done = false;
        const finish = function (ok) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(ok);
        };
        const timer = setTimeout(function () {
          Net.peerLoadPromise = null;
          finish(false);
        }, 5500);
        try {
          const s = document.createElement('script');
          s.src = PEER_CDN;
          s.async = true;
          s.crossOrigin = 'anonymous';
          s.onload = function () { finish(Boolean(window.Peer)); };
          s.onerror = function () {
            Net.peerLoadPromise = null;
            finish(false);
          };
          document.head.appendChild(s);
        } catch (_) {
          Net.peerLoadPromise = null;
          finish(false);
        }
      });
      return this.peerLoadPromise;
    },

    destroy: function () {
      try {
        if (this.hostConn) {
          this.hostConn.close();
          this.hostConn = null;
        }
      } catch (_) {}
      this.clientConns.forEach(function (c) {
        try { c.close(); } catch (_) {}
      });
      this.clientConns.clear();
      try {
        if (this.peer) {
          this.peer.destroy();
          this.peer = null;
        }
      } catch (_) {}
      state.onlineActive = false;
      state.netStatus = 'local';
    },

    broadcast: function (msg) {
      if (!state.isHost) return;
      this.clientConns.forEach(function (conn) {
        try {
          if (conn && conn.open) conn.send(msg);
        } catch (_) {}
      });
    },

    sendToHost: function (msg) {
      try {
        if (this.hostConn && this.hostConn.open) {
          this.hostConn.send(msg);
        }
      } catch (_) {}
    }
  };

  // DOM References
  const dom = {};
  function cacheDom() {
    const ids = [
      'logoLemonCanvas', 'btnSolo', 'btnHost', 'btnJoin', 'btnAudioMenu', 'btnInfoMenu',
      'btnJoinBack', 'joinCodeDisplay', 'joinStatus',
      'btnLobbyBack', 'lobbyRoomBadge', 'btnAudioLobby', 'playerNameInput', 'avatarGrid',
      'btnAvPrev', 'btnAvNext',
      'btnToggleBots', 'seatList', 'lobbyCategoryTabs', 'gameSelectorGrid', 'lobbyGameHint',
      'lobbyHeroStage', 'lobbyHeroCanvas', 'btnHeroPrev', 'btnHeroNext',
      'selectedGameTitle', 'selectedGameMeta',
      'btnStartSelected', 'btnMixedTournament', 'btnStartTournament', 'lobbyWaitBanner',
      'hudTitle', 'hudGenre', 'hudTimer', 'btnAudioGame', 'btnExitGame',
      'hudProgressFill', 'hudPlayers', 'gameCanvas',
      'briefingOverlay', 'briefingCoverCanvas', 'briefingTitle', 'briefingMeta',
      'briefingGoal', 'briefingControls', 'briefingScoring',
      'briefingReadyCount', 'briefingPlayers', 'btnMatchReady',
      'confettiCanvas', 'resultTitle', 'resultSubtitle', 'resultList',
      'btnNextGame', 'btnReplay', 'btnResultLobby',
      'roadmapModal', 'roadmapList', 'btnCloseModal', 'toastContainer'
    ];
    ids.forEach(function (id) { dom[id] = document.getElementById(id); });
  }

  // Toast helper
  function showToast(msg, kind, durationMs) {
    if (!dom.toastContainer) return;
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    dom.toastContainer.appendChild(el);
    while (dom.toastContainer.children.length > 2) {
      dom.toastContainer.removeChild(dom.toastContainer.firstChild);
    }
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, durationMs || 3800);
  }

  function showScreen(screenId) {
    state.screen = screenId;
    document.querySelectorAll('.screen').forEach(function (el) {
      el.classList.toggle('active', el.id === screenId);
    });
    if (screenId === 'gameScreen') {
      resizeGameCanvas();
    }
    if (screenId !== 'resultScreen') {
      stopConfetti();
    }
  }

  const AUDIO_ICON_ON = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="1" y="4" width="2" height="4" fill="#FFE600"/>' +
    '<rect x="3" y="3" width="1" height="6" fill="#FFE600"/>' +
    '<rect x="4" y="2" width="1" height="8" fill="#FFE600"/>' +
    '<rect x="5" y="1" width="1" height="10" fill="#FFE600"/>' +
    '<rect x="7" y="4" width="1" height="4" fill="#00F0FF"/>' +
    '<rect x="9" y="2" width="1" height="8" fill="#00F0FF"/>' +
    '<rect x="10" y="3" width="1" height="6" fill="#00F0FF"/></svg>';

  const AUDIO_ICON_OFF = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect x="1" y="4" width="2" height="4" fill="#98A2D4"/>' +
    '<rect x="3" y="3" width="1" height="6" fill="#98A2D4"/>' +
    '<rect x="4" y="2" width="1" height="8" fill="#98A2D4"/>' +
    '<rect x="5" y="1" width="1" height="10" fill="#98A2D4"/>' +
    '<rect x="7" y="3" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="8" y="4" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="9" y="5" width="1" height="2" fill="#FF3366"/>' +
    '<rect x="10" y="4" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="11" y="3" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="8" y="7" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="7" y="8" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="10" y="7" width="1" height="1" fill="#FF3366"/>' +
    '<rect x="11" y="8" width="1" height="1" fill="#FF3366"/></svg>';

  function updateAudioButtons() {
    const muted = AudioEngine.isMuted();
    if (dom.btnAudioMenu) dom.btnAudioMenu.textContent = muted ? 'SES: KAPALI' : 'SES: AÇIK';
    if (dom.btnAudioLobby) {
      dom.btnAudioLobby.innerHTML = muted ? AUDIO_ICON_OFF : AUDIO_ICON_ON;
      dom.btnAudioLobby.setAttribute('aria-pressed', String(muted));
    }
    if (dom.btnAudioGame) {
      dom.btnAudioGame.innerHTML = muted ? AUDIO_ICON_OFF : AUDIO_ICON_ON;
      dom.btnAudioGame.setAttribute('aria-pressed', String(muted));
    }
  }

  function toggleAudio() {
    const next = !AudioEngine.isMuted();
    AudioEngine.setMuted(next);
    profile.muted = next;
    saveProfile(profile);
    updateAudioButtons();
    if (!next) AudioEngine.tap();
  }

  // Lobby & Seat Management
  function makeLocalPlayer(slot) {
    return {
      id: state.localPlayerId,
      slot: slot,
      name: profile.name || 'Oyuncu',
      avatarId: profile.avatarId,
      color: SEAT_COLORS[slot],
      isHuman: true,
      isLocal: true,
      isBot: false,
      difficulty: 'normal',
      score: 0
    };
  }

  function makeBotPlayer(slot, diffIndex, usedAvatars, usedNames) {
    const diff = DIFF_ORDER[diffIndex % DIFF_ORDER.length];
    let avatarId = (profile.avatarId + slot + 1) % AVATARS.length;
    for (let i = 0; i < AVATARS.length; i++) {
      const cand = (profile.avatarId + slot + 1 + i) % AVATARS.length;
      if (!usedAvatars.has(cand)) {
        avatarId = cand;
        break;
      }
    }
    usedAvatars.add(avatarId);
    let bName = BOT_NAMES[slot % BOT_NAMES.length];
    for (let i = 0; i < BOT_NAMES.length; i++) {
      const cand = BOT_NAMES[(slot + i) % BOT_NAMES.length];
      if (!usedNames.has(cand)) {
        bName = cand;
        break;
      }
    }
    usedNames.add(bName);
    return {
      id: 'bot-' + slot,
      slot: slot,
      name: bName,
      avatarId: avatarId,
      color: SEAT_COLORS[slot],
      isHuman: false,
      isLocal: false,
      isBot: true,
      difficulty: diff,
      score: 0
    };
  }

  function refillBotsInSeats() {
    if (!state.isHost) return;
    const usedAvatars = new Set();
    const usedNames = new Set();
    // Collect humans first
    for (let i = 0; i < 4; i++) {
      const s = state.seats[i];
      if (s && s.isHuman) {
        usedAvatars.add(s.avatarId);
        usedNames.add(s.name);
      }
    }
    if (!state.autoFillBots) {
      for (let i = 0; i < 4; i++) {
        if (state.seats[i] && state.seats[i].isBot) {
          state.seats[i] = null;
        }
      }
      return;
    }
    let botSeq = 0;
    for (let i = 0; i < 4; i++) {
      const s = state.seats[i];
      if (s && s.isHuman) {
        s.slot = i;
        s.color = SEAT_COLORS[i];
      } else if (s && s.isBot) {
        s.slot = i;
        s.color = SEAT_COLORS[i];
        usedAvatars.add(s.avatarId);
        usedNames.add(s.name);
        botSeq++;
      } else {
        state.seats[i] = makeBotPlayer(i, botSeq, usedAvatars, usedNames);
        botSeq++;
      }
    }
  }

  function syncLobbyStateToClients() {
    if (!state.isHost || !state.onlineActive) return;
    const payload = {
      type: 'LOBBY_SYNC',
      roomCode: state.roomCode,
      autoFillBots: state.autoFillBots,
      selectedGameId: state.selectedGameId,
      seats: state.seats.map(function (s) {
        if (!s) return null;
        return {
          id: s.id,
          slot: s.slot,
          name: s.name,
          avatarId: s.avatarId,
          color: s.color,
          isHuman: s.isHuman,
          isBot: s.isBot,
          difficulty: s.difficulty
        };
      })
    };
    Net.broadcast(payload);
  }

  function renderAvatarGrid() {
    if (!dom.avatarGrid) return;
    dom.avatarGrid.innerHTML = '';
    AVATARS.forEach(function (av) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-item' + (profile.avatarId === av.id ? ' selected' : '');
      const cv = document.createElement('canvas');
      cv.width = 32;
      cv.height = 32;
      renderAvatarToCanvas(cv, av.id);
      const label = document.createElement('span');
      label.textContent = av.name;
      btn.appendChild(cv);
      btn.appendChild(label);
      btn.addEventListener('click', function () {
        AudioEngine.tap();
        profile.avatarId = av.id;
        saveProfile(profile);
        updateLocalPlayerProfile();
        renderAvatarGrid();
        renderSeats();
      });
      dom.avatarGrid.appendChild(btn);
    });
  }

  function updateLocalPlayerProfile() {
    if (state.isHost) {
      const p = state.seats[0];
      if (p && p.isLocal) {
        p.name = profile.name || 'Oyuncu';
        p.avatarId = profile.avatarId;
      }
      syncLobbyStateToClients();
    } else if (state.onlineActive) {
      Net.sendToHost({
        type: 'UPDATE_PROFILE',
        name: profile.name || 'Oyuncu',
        avatarId: profile.avatarId
      });
    }
  }

  function renderSeats() {
    if (!dom.seatList) return;
    dom.seatList.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const p = state.seats[i];
      const card = document.createElement(p && p.isBot && state.isHost ? 'button' : 'div');
      if (card.tagName === 'BUTTON') card.type = 'button';

      if (!p) {
        card.className = 'seat-card is-empty';
        card.innerHTML =
          '<div class="seat-empty-icon">+</div>' +
          '<div class="seat-meta"><span class="seat-name">Koltuk ' + (i + 1) + '</span><span class="seat-badge bos">BOŞ</span></div>';
      } else {
        const isLocal = p.id === state.localPlayerId;
        card.className = 'seat-card ' + (isLocal ? 'is-local' : p.isBot ? 'is-bot' : 'is-human');
        const cv = document.createElement('canvas');
        cv.width = 32;
        cv.height = 32;
        renderAvatarToCanvas(cv, p.avatarId);
        const meta = document.createElement('div');
        meta.className = 'seat-meta';
        const nm = document.createElement('span');
        nm.className = 'seat-name';
        nm.textContent = p.name;
        const badge = document.createElement('span');
        if (isLocal) {
          badge.className = 'seat-badge sen';
          badge.textContent = 'SEN';
        } else if (p.isHuman) {
          badge.className = 'seat-badge oyuncu';
          badge.textContent = 'OYUNCU';
        } else {
          badge.className = 'seat-badge ' + p.difficulty;
          badge.textContent = DIFF_LABELS[p.difficulty] || 'NORMAL';
        }
        meta.appendChild(nm);
        meta.appendChild(badge);
        card.appendChild(cv);
        card.appendChild(meta);

        if (p.isBot && state.isHost) {
          card.setAttribute('aria-label', p.name + ' bot zorluğunu değiştir');
          card.addEventListener('click', function () {
            AudioEngine.tap();
            const cur = DIFF_ORDER.indexOf(p.difficulty);
            p.difficulty = DIFF_ORDER[(cur + 1) % DIFF_ORDER.length];
            renderSeats();
            syncLobbyStateToClients();
          });
        }
      }
      dom.seatList.appendChild(card);
    }

    if (dom.btnToggleBots) {
      dom.btnToggleBots.textContent = state.autoFillBots ? 'BOT DOLDUR: AÇIK' : 'BOT DOLDUR: KAPALI';
      dom.btnToggleBots.classList.toggle('off', !state.autoFillBots);
      dom.btnToggleBots.disabled = !state.isHost;
    }
  }

  function renderCategoryTabs() {
    if (!dom.lobbyCategoryTabs) return;
    dom.lobbyCategoryTabs.innerHTML = '';
    LOBBY_CATEGORIES.forEach(function (cat) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'lobby-cat-tab' + (state.lobbyCategory === cat ? ' active' : '');
      tab.textContent = cat;
      tab.dataset.cat = cat;
      tab.addEventListener('click', function () {
        AudioEngine.tap();
        state.lobbyCategory = cat;
        renderGameSelector();
      });
      dom.lobbyCategoryTabs.appendChild(tab);
    });
  }

  function getVisibleLobbyGames() {
    if (!state.games.length) return [];
    const visibleGames = state.lobbyCategory === 'Tümü'
      ? state.games
      : state.games.filter(function (g) { return getGameLobbyCategory(g) === state.lobbyCategory; });
    return visibleGames.length ? visibleGames : state.games;
  }

  function stepLobbyGame(dir) {
    if (!state.isHost) return;
    const list = getVisibleLobbyGames();
    if (!list.length) return;
    AudioEngine.tap();
    const curIdx = list.findIndex(function (g) { return g.id === state.selectedGameId; });
    const nextIdx = (curIdx < 0 ? 0 : curIdx + dir + list.length) % list.length;
    state.selectedGameId = list[nextIdx].id;
    renderGameSelector();
    syncLobbyStateToClients();
  }

  function formatGameModeLabel(g) {
    if (!g) return '';
    if (g.turnBased) {
      return 'TUR ESASLI' + (g.totalRounds ? (' • ' + g.totalRounds + ' TUR') : '');
    }
    return (g.duration || 40) + 'sn';
  }

  function renderGameSelector() {
    renderCategoryTabs();
    if (!dom.gameSelectorGrid) return;
    dom.gameSelectorGrid.innerHTML = '';
    if (!state.games.length) {
      const empty = document.createElement('div');
      empty.className = 'game-card-empty';
      empty.textContent = 'Mini oyun modülleri yükleniyor...';
      dom.gameSelectorGrid.appendChild(empty);
      if (dom.lobbyGameHint) dom.lobbyGameHint.textContent = '0 OYUN';
      return;
    }
    const listToShow = getVisibleLobbyGames();

    if (!state.selectedGameId || !getGameById(state.selectedGameId) || !listToShow.some(function (g) { return g.id === state.selectedGameId; })) {
      state.selectedGameId = listToShow[0].id;
    }
    if (dom.lobbyGameHint) {
      dom.lobbyGameHint.textContent = state.lobbyCategory === 'Tümü'
        ? (state.games.length + ' OYUN HAZIR')
        : (state.lobbyCategory.toUpperCase() + ': ' + listToShow.length + ' OYUN');
    }
    let selectedEl = null;
    listToShow.forEach(function (g) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = state.selectedGameId === g.id;
      btn.className = 'game-card' + (isSelected ? ' selected' : '');
      btn.disabled = !state.isHost;
      btn.dataset.gameId = g.id;
      btn.dataset.category = getGameLobbyCategory(g);
      btn.setAttribute('aria-label', (g.number || '00') + ' ' + (g.title || g.id));
      btn.setAttribute('title', (g.number || '00') + ' ' + (g.title || g.id));

      // Pure zero-text custom 160x72 elite pixel art cover canvas
      const cv = document.createElement('canvas');
      cv.width = 160;
      cv.height = 72;
      cv.className = 'game-cover-canvas';
      if (window.LemonShowcase && typeof window.LemonShowcase.renderTileCover === 'function') {
        window.LemonShowcase.renderTileCover(cv, g);
      }
      btn.appendChild(cv);

      btn.addEventListener('click', function () {
        if (!state.isHost) return;
        AudioEngine.tap();
        state.selectedGameId = g.id;
        renderGameSelector();
        syncLobbyStateToClients();
      });
      dom.gameSelectorGrid.appendChild(btn);
      if (isSelected) selectedEl = btn;
    });

    const activeGame = getGameById(state.selectedGameId) || listToShow[0];
    if (activeGame) {
      if (dom.lobbyHeroStage) {
        dom.lobbyHeroStage.style.borderColor = activeGame.accent || '#FFE600';
      }
      if (dom.lobbyHeroCanvas && window.LemonShowcase) {
        if (typeof window.LemonShowcase.renderHeroCover === 'function') {
          window.LemonShowcase.renderHeroCover(dom.lobbyHeroCanvas, activeGame);
        } else if (typeof window.LemonShowcase.renderTileCover === 'function') {
          window.LemonShowcase.renderTileCover(dom.lobbyHeroCanvas, activeGame);
        }
      }
      if (dom.selectedGameTitle) {
        dom.selectedGameTitle.textContent = '#' + (activeGame.number || '01') + ' ' + (activeGame.title || activeGame.id);
        dom.selectedGameTitle.style.color = activeGame.accent || '#FFE600';
      }
      if (dom.selectedGameMeta) {
        dom.selectedGameMeta.textContent = getGameLobbyCategory(activeGame) + ' • ' + formatGameModeLabel(activeGame);
      }
      if (dom.btnHeroPrev) dom.btnHeroPrev.disabled = !state.isHost;
      if (dom.btnHeroNext) dom.btnHeroNext.disabled = !state.isHost;
    }

    if (selectedEl && typeof selectedEl.scrollIntoView === 'function') {
      try {
        selectedEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } catch (_) {}
    }
  }

  function renderLobby() {
    if (dom.playerNameInput && document.activeElement !== dom.playerNameInput) {
      dom.playerNameInput.value = profile.name;
    }
    if (dom.lobbyRoomBadge) {
      if (state.mode === 'solo') {
        dom.lobbyRoomBadge.className = 'room-badge-btn offline';
        dom.lobbyRoomBadge.innerHTML = '<span class="status-dot"></span>YEREL';
      } else if (state.onlineActive && state.netStatus === 'online') {
        dom.lobbyRoomBadge.className = 'room-badge-btn';
        dom.lobbyRoomBadge.innerHTML = '<span class="status-dot"></span>ODA: ' + (state.roomCode || '----') + ' <span class="copy-pill">KOPYALA</span>';
      } else if (state.netStatus === 'connecting') {
        dom.lobbyRoomBadge.className = 'room-badge-btn offline connecting';
        dom.lobbyRoomBadge.innerHTML = '<span class="status-dot"></span>ODA: ' + (state.roomCode || '----') + ' <span class="copy-pill">BAĞL.</span>';
      } else {
        dom.lobbyRoomBadge.className = 'room-badge-btn offline';
        dom.lobbyRoomBadge.innerHTML = '<span class="status-dot"></span>YEREL: ' + (state.roomCode || '----') + ' <span class="copy-pill">ÇEVRİMDIŞI</span>';
      }
    }
    renderAvatarGrid();
    renderSeats();
    renderGameSelector();

    const canStart = state.isHost;
    if (dom.btnStartSelected) dom.btnStartSelected.style.display = canStart ? 'inline-flex' : 'none';
    if (dom.btnMixedTournament) dom.btnMixedTournament.style.display = canStart ? 'inline-flex' : 'none';
    if (dom.btnStartTournament) {
      dom.btnStartTournament.style.display = canStart ? 'inline-flex' : 'none';
      dom.btnStartTournament.textContent = (state.games.length || 5) + ' OYUN TURNUVA';
    }
    if (dom.lobbyWaitBanner) dom.lobbyWaitBanner.classList.toggle('active', !canStart);
  }

  function getGameById(id) {
    for (let i = 0; i < state.games.length; i++) {
      if (state.games[i].id === id) return state.games[i];
    }
    return null;
  }

  function randomRoomCode() {
    return String(1000 + Math.floor(Math.random() * 9000));
  }

  // Enter Modes
  function enterSoloLobby() {
    AudioEngine.unlock();
    AudioEngine.tap();
    Net.destroy();
    state.mode = 'solo';
    state.isHost = true;
    state.roomCode = '';
    state.localPlayerId = 'local-0';
    state.autoFillBots = true;
    state.seats = [makeLocalPlayer(0), null, null, null];
    refillBotsInSeats();
    renderLobby();
    showScreen('lobbyScreen');
  }

  function enterHostLobby() {
    AudioEngine.unlock();
    AudioEngine.tap();
    Net.destroy();
    state.mode = 'host';
    state.isHost = true;
    state.roomCode = randomRoomCode();
    state.localPlayerId = 'host-0';
    state.autoFillBots = true;
    state.netStatus = 'connecting';
    state.seats = [makeLocalPlayer(0), null, null, null];
    refillBotsInSeats();
    renderLobby();
    showScreen('lobbyScreen');
    showToast('PeerJS bağlantısı kuruluyor: ' + state.roomCode, 'info', 2400);
    initPeerHost(state.roomCode, 0);
  }

  function setHostOffline(msg) {
    if (state.mode !== 'host') return;
    state.onlineActive = false;
    state.netStatus = 'offline';
    renderLobby();
    showToast(msg, 'warn', 5000);
  }

  function initPeerHost(code, attempt) {
    if (navigator.onLine === false) {
      setHostOffline('Çevrimdışı / yerel oda (' + code + '): İnternet yok, botlarla oynayabilirsiniz.');
      return;
    }
    Net.loadPeerJS().then(function (ok) {
      if (state.mode !== 'host') return;
      if (!ok || !window.Peer) {
        setHostOffline('Çevrimdışı / yerel oda (' + code + '): PeerJS sunucusuna ulaşılamadı, botlarla oynayabilirsiniz.');
        return;
      }
      try {
        const peer = new window.Peer(PEER_PREFIX + code);
        Net.peer = peer;

        peer.on('open', function () {
          if (state.mode !== 'host') return;
          state.roomCode = code;
          state.onlineActive = true;
          state.netStatus = 'online';
          renderLobby();
          showToast('Online oda açıldı (PeerJS)! Kod: ' + code, 'ok', 2800);
        });

        peer.on('connection', function (conn) {
          handleHostIncomingConn(conn);
        });

        peer.on('disconnected', function () {
          if (state.mode !== 'host') return;
          setHostOffline('Çevrimdışı / yerel mod (' + state.roomCode + '): PeerJS bağlantısı kesildi.');
        });

        peer.on('error', function (err) {
          if (state.mode !== 'host') return;
          const etype = err && err.type ? err.type : '';
          if (etype === 'unavailable-id' && attempt < 4) {
            try { peer.destroy(); } catch (_) {}
            const nextCode = randomRoomCode();
            state.roomCode = nextCode;
            state.netStatus = 'connecting';
            renderLobby();
            initPeerHost(nextCode, attempt + 1);
            return;
          }
          setHostOffline('Çevrimdışı / yerel oda (' + state.roomCode + '): PeerJS hatası, botlarla oynayabilirsiniz.');
        });
      } catch (_) {
        setHostOffline('Çevrimdışı / yerel oda (' + code + '): PeerJS başlatılamadı, botlarla oynayabilirsiniz.');
      }
    });
  }

  function findSeatForGuest() {
    for (let i = 1; i < 4; i++) {
      if (!state.seats[i]) return i;
    }
    for (let i = 1; i < 4; i++) {
      if (state.seats[i] && state.seats[i].isBot) return i;
    }
    return -1;
  }

  function handleHostIncomingConn(conn) {
    conn.on('data', function (data) {
      if (!data || typeof data !== 'object') return;
      if (data.type === 'JOIN') {
        const slot = findSeatForGuest();
        if (slot === -1) {
          try { conn.send({ type: 'ROOM_FULL' }); conn.close(); } catch (_) {}
          return;
        }
        const pid = 'guest-' + conn.peer;
        Net.clientConns.set(pid, conn);
        const safeName = typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 10) : ('Oyuncu ' + (slot + 1));
        const safeAv = Number.isInteger(data.avatarId) ? Math.abs(data.avatarId) % AVATARS.length : slot;
        state.seats[slot] = {
          id: pid,
          slot: slot,
          name: safeName,
          avatarId: safeAv,
          color: SEAT_COLORS[slot],
          isHuman: true,
          isLocal: false,
          isBot: false,
          difficulty: 'normal',
          score: 0
        };
        try {
          conn.send({ type: 'WELCOME', playerId: pid, roomCode: state.roomCode });
        } catch (_) {}
        showToast(safeName + ' odaya katıldı!', 'ok', 2200);
        renderSeats();
        syncLobbyStateToClients();
        return;
      }

      if (data.type === 'UPDATE_PROFILE') {
        const pid = 'guest-' + conn.peer;
        const p = state.seats.find(function (s) { return s && s.id === pid; });
        if (p) {
          if (typeof data.name === 'string' && data.name.trim()) p.name = data.name.trim().slice(0, 10);
          if (Number.isInteger(data.avatarId)) p.avatarId = Math.abs(data.avatarId) % AVATARS.length;
          renderSeats();
          syncLobbyStateToClients();
        }
        return;
      }

      if (data.type === 'PLAYER_READY') {
        const pid = 'guest-' + conn.peer;
        if (state.matchPhase === 'briefing') {
          markPlayerReady(pid);
        }
        return;
      }

      if (data.type === 'ACTION') {
        const pid = 'guest-' + conn.peer;
        if (state.matchPhase === 'playing' && state.activeInstance && typeof state.activeInstance.onRemoteAction === 'function') {
          state.activeInstance.onRemoteAction(pid, data.action);
        }
      }
    });

    conn.on('close', function () {
      const pid = 'guest-' + conn.peer;
      Net.clientConns.delete(pid);
      for (let i = 1; i < 4; i++) {
        if (state.seats[i] && state.seats[i].id === pid) {
          const leftName = state.seats[i].name;
          state.seats[i] = null;
          showToast(leftName + ' ayrıldı', 'warn', 2200);
        }
      }
      refillBotsInSeats();
      renderSeats();
      syncLobbyStateToClients();
    });
  }

  function enterJoinScreen() {
    AudioEngine.unlock();
    AudioEngine.tap();
    state.joinInput = '';
    setJoinStatus('Kod bekleniyor...', false);
    renderJoinCode();
    showScreen('joinScreen');
  }

  function setJoinStatus(text, isErr) {
    if (!dom.joinStatus) return;
    dom.joinStatus.textContent = text;
    dom.joinStatus.classList.toggle('error', Boolean(isErr));
  }

  function renderJoinCode() {
    if (!dom.joinCodeDisplay) return;
    const slots = dom.joinCodeDisplay.children;
    for (let i = 0; i < 4; i++) {
      const el = slots[i];
      const ch = state.joinInput[i];
      el.textContent = ch || '-';
      el.classList.toggle('filled', Boolean(ch));
      el.classList.toggle('cursor', !ch && i === state.joinInput.length);
    }
  }

  function handleJoinKey(key) {
    AudioEngine.unlock();
    AudioEngine.tap();
    if (key === 'del') {
      state.joinInput = state.joinInput.slice(0, -1);
      setJoinStatus('Kod bekleniyor...', false);
      renderJoinCode();
      return;
    }
    if (key === 'enter') {
      attemptJoinRoom();
      return;
    }
    if (/^[0-9]$/.test(key) && state.joinInput.length < 4) {
      state.joinInput += key;
      renderJoinCode();
      if (state.joinInput.length === 4) {
        setJoinStatus('Bağlanmaya hazır — BAĞLAN tuşuna bas', false);
      }
    }
  }

  function attemptJoinRoom() {
    if (state.joinInput.length !== 4) {
      AudioEngine.bad();
      setJoinStatus('Lütfen 4 haneli kodu eksiksiz gir!', true);
      return;
    }
    const code = state.joinInput;
    if (navigator.onLine === false) {
      setJoinStatus('Çevrimdışı / yerel mod: İnternet bağlantısı yok.', true);
      showToast('Çevrimdışı / yerel mod: Online odaya katılmak için internet gerekir.', 'warn', 4500);
      return;
    }
    setJoinStatus('Sunucuya bağlanılıyor...', false);
    Net.destroy();

    Net.loadPeerJS().then(function (ok) {
      if (!ok || !window.Peer) {
        setJoinStatus('Çevrimdışı ortam: Online sunucuya ulaşılamadı.', true);
        showToast('Çevrimdışı ortam: Online sunucuya ulaşılamadı. Yerel oda kodunuz hazır, botlarla hemen oynayabilirsiniz!', 'warn', 5500);
        return;
      }
      try {
        const peer = new window.Peer();
        Net.peer = peer;
        let connected = false;

        const connectTimer = setTimeout(function () {
          if (!connected) {
            setJoinStatus('Oda bulunamadı veya bağlantı zaman aşımı.', true);
            Net.destroy();
          }
        }, 7000);

        peer.on('open', function () {
          const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
          Net.hostConn = conn;

          conn.on('open', function () {
            connected = true;
            clearTimeout(connectTimer);
            state.mode = 'guest';
            state.isHost = false;
            state.onlineActive = true;
            state.netStatus = 'online';
            state.roomCode = code;
            setJoinStatus('Bağlandı! Lobi alınıyor...', false);
            conn.send({
              type: 'JOIN',
              name: profile.name || 'Oyuncu',
              avatarId: profile.avatarId
            });
          });

          conn.on('data', function (data) {
            handleGuestData(data);
          });

          conn.on('close', function () {
            if (state.mode === 'guest') {
              showToast('Kurucuyla bağlantı koptu.', 'err', 3500);
              stopGameLoop();
              Net.destroy();
              showScreen('menuScreen');
            }
          });
        });

        peer.on('error', function () {
          clearTimeout(connectTimer);
          setJoinStatus('Çevrimdışı ortam veya oda bulunamadı.', true);
          showToast('Çevrimdışı ortam: Online sunucuya ulaşılamadı. Yerel oda kodunuz hazır, botlarla hemen oynayabilirsiniz!', 'warn', 5500);
          Net.destroy();
        });
      } catch (_) {
        setJoinStatus('Bağlantı başlatılamadı.', true);
      }
    });
  }

  function handleGuestData(data) {
    if (!data || typeof data !== 'object') return;
    if (data.type === 'ROOM_FULL') {
      setJoinStatus('Oda dolu (4/4)!', true);
      Net.destroy();
      return;
    }
    if (data.type === 'WELCOME') {
      state.localPlayerId = data.playerId;
      state.roomCode = data.roomCode;
      showToast('Odaya katıldın: ' + data.roomCode, 'ok', 2200);
      return;
    }
    if (data.type === 'LOBBY_SYNC') {
      state.roomCode = data.roomCode || state.roomCode;
      state.autoFillBots = Boolean(data.autoFillBots);
      state.selectedGameId = data.selectedGameId || state.selectedGameId;
      state.seats = (data.seats || []).map(function (s) {
        if (!s) return null;
        return Object.assign({}, s, { isLocal: s.id === state.localPlayerId, score: 0 });
      });
      renderLobby();
      if (state.screen !== 'gameScreen') showScreen('lobbyScreen');
      return;
    }
    if (data.type === 'START_GAME') {
      state.tournament = data.tournament || { active: false, index: 0, order: [], totals: {} };
      launchMatch(data.gameId, data.seed, data.players);
      return;
    }
    if (data.type === 'READY_SYNC') {
      if (Array.isArray(data.readyIds)) {
        state.readyMap = {};
        data.readyIds.forEach(function (id) { state.readyMap[id] = true; });
        renderBriefingPlayers();
      }
      return;
    }
    if (data.type === 'BEGIN_COUNTDOWN') {
      if (state.matchPhase === 'briefing') {
        beginMatchCountdown();
      }
      return;
    }
    if (data.type === 'SCORE_SYNC') {
      if (Array.isArray(data.scores)) {
        data.scores.forEach(function (pair) {
          const p = findMatchPlayer(pair[0]);
          if (p) p.score = pair[1];
        });
        updateHudPlayers();
      }
      if (typeof data.turnText === 'string' && data.turnText) {
        state.turnText = data.turnText;
        if (typeof data.turnPct === 'number') state.turnPct = data.turnPct;
        updateHudTimer();
      } else if (typeof data.timeLeft === 'number') {
        state.timeLeft = data.timeLeft;
        updateHudTimer();
      }
      return;
    }
    if (data.type === 'PRIVATE_STATE') {
      if (state.activeInstance && typeof state.activeInstance.onPrivateData === 'function') {
        try { state.activeInstance.onPrivateData(data.payload); } catch (_) {}
      } else {
        state.pendingPrivate.push(data.payload);
      }
      return;
    }
    if (data.type === 'PUBLIC_STATE') {
      if (state.activeInstance && typeof state.activeInstance.onPublicData === 'function') {
        try { state.activeInstance.onPublicData(data.payload); } catch (_) {}
      } else {
        state.pendingPublic.push(data.payload);
      }
      return;
    }
    if (data.type === 'GAME_END') {
      if (Array.isArray(data.scores)) {
        data.scores.forEach(function (pair) {
          const p = findMatchPlayer(pair[0]);
          if (p) p.score = pair[1];
        });
      }
      if (data.tournament) state.tournament = data.tournament;
      finishMatchInternal(true);
    }
  }

  // Match / Game Engine
  function findMatchPlayer(id) {
    for (let i = 0; i < state.matchPlayers.length; i++) {
      if (state.matchPlayers[i].id === id) return state.matchPlayers[i];
    }
    return null;
  }

  function startSelectedMatch() {
    if (!state.isHost) return;
    AudioEngine.unlock();
    AudioEngine.tap();
    if (!state.games.length) {
      showToast('Kayıtlı mini oyun bulunamadı!', 'err', 2500);
      return;
    }
    const gid = state.selectedGameId || state.games[0].id;
    state.tournament = { active: false, index: 0, order: [gid], totals: {} };
    hostDispatchMatch(gid);
  }

  function startMixedTournament() {
    if (!state.isHost) return;
    AudioEngine.unlock();
    AudioEngine.tap();
    if (!state.games.length) {
      showToast('Kayıtlı mini oyun bulunamadı!', 'err', 2500);
      return;
    }
    const cats = MIXED_CATEGORIES.slice();
    for (let i = cats.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = cats[i];
      cats[i] = cats[j];
      cats[j] = tmp;
    }
    const order = [];
    cats.forEach(function (cat) {
      const pool = state.games.filter(function (g) {
        return getGameLobbyCategory(g) === cat && order.indexOf(g.id) === -1;
      });
      if (pool.length) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        order.push(pick.id);
      }
    });
    if (!order.length) {
      order.push(state.games[0].id);
    }
    state.tournament = { active: true, mixed: true, index: 0, order: order, totals: {} };
    showToast('Karışık Turnuva: 5 farklı kategoriden 5 oyun!', 'ok', 2200);
    hostDispatchMatch(order[0]);
  }

  function startTournament() {
    if (!state.isHost) return;
    AudioEngine.unlock();
    AudioEngine.tap();
    if (!state.games.length) {
      showToast('Kayıtlı mini oyun bulunamadı!', 'err', 2500);
      return;
    }
    const order = state.games.map(function (g) { return g.id; });
    state.tournament = { active: true, index: 0, order: order, totals: {} };
    hostDispatchMatch(order[0]);
  }

  function hostDispatchMatch(gameId) {
    refillBotsInSeats();
    let activePlayers = state.seats.filter(Boolean).map(function (s) {
      return {
        id: s.id,
        slot: s.slot,
        name: s.name,
        avatarId: s.avatarId,
        color: s.color,
        isHuman: s.isHuman,
        isLocal: s.id === state.localPlayerId,
        isBot: s.isBot,
        difficulty: s.difficulty,
        score: 0
      };
    });
    if (activePlayers.length === 0) {
      activePlayers = [makeLocalPlayer(0)];
    }
    // Ensure tournament totals exist
    activePlayers.forEach(function (p) {
      if (typeof state.tournament.totals[p.id] !== 'number') {
        state.tournament.totals[p.id] = 0;
      }
    });
    const seed = Math.floor(Math.random() * 2147483640) + 1;
    if (state.onlineActive) {
      Net.broadcast({
        type: 'START_GAME',
        gameId: gameId,
        seed: seed,
        tournament: state.tournament,
        players: activePlayers.map(function (p) {
          return {
            id: p.id,
            slot: p.slot,
            name: p.name,
            avatarId: p.avatarId,
            color: p.color,
            isHuman: p.isHuman,
            isBot: p.isBot,
            difficulty: p.difficulty,
            score: 0
          };
        })
      });
    }
    launchMatch(gameId, seed, activePlayers);
  }

  function clearBotReadyTimers() {
    if (Array.isArray(state.botReadyTimers)) {
      state.botReadyTimers.forEach(function (tId) { clearTimeout(tId); });
    }
    state.botReadyTimers = [];
  }

  function renderBriefingPlayers() {
    if (!dom.briefingPlayers) return;
    dom.briefingPlayers.innerHTML = '';
    let readyCount = 0;
    const total = state.matchPlayers.length;
    state.matchPlayers.forEach(function (p) {
      const isReady = Boolean(state.readyMap[p.id]);
      if (isReady) readyCount++;
      const card = document.createElement('div');
      card.className = 'briefing-p' + (isReady ? ' ready' : '');
      const cv = document.createElement('canvas');
      cv.width = 28;
      cv.height = 28;
      renderAvatarToCanvas(cv, p.avatarId);
      const meta = document.createElement('div');
      meta.className = 'briefing-p-meta';
      const nm = document.createElement('span');
      nm.className = 'briefing-p-name';
      nm.textContent = p.name.slice(0, 8) + (p.isLocal ? ' (SEN)' : '');
      const st = document.createElement('span');
      st.className = 'briefing-p-state';
      st.textContent = isReady ? 'HAZIR ✓' : 'OKUYOR...';
      meta.appendChild(nm);
      meta.appendChild(st);
      card.appendChild(cv);
      card.appendChild(meta);
      dom.briefingPlayers.appendChild(card);
    });
    if (dom.briefingReadyCount) {
      dom.briefingReadyCount.textContent = readyCount + '/' + total + ' HAZIR';
    }
    if (dom.btnMatchReady) {
      const localReady = Boolean(state.readyMap[state.localPlayerId]);
      dom.btnMatchReady.disabled = localReady;
      dom.btnMatchReady.textContent = localReady
        ? '✓ HAZIRSIN — DİĞERLERİ BEKLENİYOR...'
        : '✓ HAZIRIM — BAŞLAT';
    }
  }

  function showBriefingOverlay(def) {
    if (!dom.briefingOverlay) return;
    const guide = (window.LemonShowcase && typeof window.LemonShowcase.getGuide === 'function')
      ? window.LemonShowcase.getGuide(def.id)
      : null;
    if (dom.briefingCoverCanvas && window.LemonShowcase) {
      if (typeof window.LemonShowcase.renderHeroCover === 'function') {
        window.LemonShowcase.renderHeroCover(dom.briefingCoverCanvas, def);
      } else if (typeof window.LemonShowcase.renderTileCover === 'function') {
        window.LemonShowcase.renderTileCover(dom.briefingCoverCanvas, def);
      }
    }
    if (dom.briefingTitle) {
      dom.briefingTitle.textContent = '#' + (def.number || '01') + ' • ' + (def.title || def.id);
      dom.briefingTitle.style.color = def.accent || '#FFE600';
    }
    if (dom.briefingMeta) {
      dom.briefingMeta.textContent = (getGameLobbyCategory(def) || def.genre || 'OYUN').toUpperCase() + ' • ' + formatGameModeLabel(def).toUpperCase();
    }
    if (dom.briefingGoal) {
      dom.briefingGoal.textContent = (guide && guide.goal) || def.ruleText || 'En yüksek puanı topla!';
    }
    if (dom.briefingControls) {
      dom.briefingControls.textContent = (guide && guide.controls) || 'Ekrana dokunarak veya sürükleyerek oyna.';
    }
    if (dom.briefingScoring) {
      dom.briefingScoring.textContent = guide
        ? (guide.scoring + (guide.tip ? (' 💡 ' + guide.tip) : ''))
        : (def.ruleText || '');
    }
    renderBriefingPlayers();
    dom.briefingOverlay.classList.add('active');
  }

  function hideBriefingOverlay() {
    if (dom.briefingOverlay) dom.briefingOverlay.classList.remove('active');
  }

  function beginMatchCountdown() {
    if (state.matchPhase !== 'briefing') return;
    clearBotReadyTimers();
    hideBriefingOverlay();
    state.matchPhase = 'countdown';
    state.countdownLeft = COUNTDOWN_SEC;
    state.lastCountdownTick = 4;
    AudioEngine.tick();
  }

  function markPlayerReady(playerId) {
    if (state.matchPhase !== 'briefing' || !playerId) return;
    state.readyMap[playerId] = true;
    renderBriefingPlayers();
    if (state.isHost) {
      const readyIds = Object.keys(state.readyMap).filter(function (k) { return state.readyMap[k]; });
      if (state.onlineActive) {
        Net.broadcast({ type: 'READY_SYNC', readyIds: readyIds });
      }
      const allReady = state.matchPlayers.length > 0 && state.matchPlayers.every(function (p) {
        return Boolean(state.readyMap[p.id]);
      });
      if (allReady) {
        if (state.onlineActive) {
          Net.broadcast({ type: 'BEGIN_COUNTDOWN' });
        }
        beginMatchCountdown();
      }
    }
  }

  function handleLocalReadyClick() {
    if (state.matchPhase !== 'briefing') return;
    AudioEngine.unlock();
    AudioEngine.good();
    if (state.isHost) {
      markPlayerReady(state.localPlayerId);
    } else {
      state.readyMap[state.localPlayerId] = true;
      renderBriefingPlayers();
      if (state.onlineActive) {
        Net.sendToHost({ type: 'PLAYER_READY' });
      }
    }
  }

  function launchMatch(gameId, seed, playersList) {
    stopGameLoop();
    const def = getGameById(gameId) || state.games[0];
    if (!def) {
      showToast('Oyun yüklenemedi!', 'err', 3000);
      return;
    }

    state.activeGameDef = def;
    state.selectedGameId = def.id;
    state.matchSeed = seed || 12345;
    state.isTurnBased = Boolean(def.turnBased);
    state.turnTotal = Math.max(1, Number(def.totalRounds) || 4);
    state.turnCurrent = 1;
    state.turnText = state.isTurnBased ? ('TUR 1/' + state.turnTotal) : '';
    state.turnPct = state.isTurnBased ? (100 / state.turnTotal) : 100;
    state.matchElapsed = 0;
    state.matchDuration = Math.max(10, Number(def.duration) || 40);
    state.timeLeft = state.matchDuration;
    state.countdownLeft = COUNTDOWN_SEC;
    state.lastCountdownTick = 4;
    state.readyMap = {};
    clearBotReadyTimers();
    state.matchPhase = 'briefing';
    state.particles = [];
    state.popups = [];
    state.shakePower = 0;
    state.lastScoreSyncTs = 0;
    state.hudScoreCache = '';

    state.matchPlayers = (playersList || []).map(function (p, i) {
      return {
        id: p.id,
        slot: Number.isInteger(p.slot) ? p.slot : i,
        name: p.name,
        avatarId: p.avatarId,
        color: p.color || SEAT_COLORS[i % SEAT_COLORS.length],
        isHuman: Boolean(p.isHuman),
        isLocal: p.id === state.localPlayerId,
        isBot: Boolean(p.isBot),
        difficulty: p.difficulty || 'normal',
        score: 0
      };
    });

    // Build HUD
    if (dom.hudTitle) dom.hudTitle.textContent = def.title || def.id;
    if (dom.hudGenre) {
      dom.hudGenre.textContent = def.genre || 'Oyun';
      dom.hudGenre.style.borderColor = def.accent || '#00F0FF';
      dom.hudGenre.style.color = def.accent || '#00F0FF';
    }
    if (dom.hudProgressFill) {
      dom.hudProgressFill.style.background = def.accent || '#00F0FF';
      dom.hudProgressFill.style.width = state.isTurnBased ? (state.turnPct.toFixed(1) + '%') : '100%';
    }
    buildHudPlayers();
    updateHudTimer();

    showScreen('gameScreen');

    // Create game API object
    const rng = createRng(state.matchSeed);
    const api = {
      width: LOGICAL_W,
      height: LOGICAL_H,
      players: state.matchPlayers,
      localPlayerId: state.localPlayerId,
      isHost: state.isHost,
      seed: state.matchSeed,
      rng: rng,
      duration: state.matchDuration,
      turnBased: state.isTurnBased,
      totalRounds: state.turnTotal,
      setTurnInfo: function (currentRound, totalRounds) {
        if (!state.isTurnBased) return;
        const tot = Math.max(1, Math.round(Number(totalRounds) || state.turnTotal));
        const cur = Math.max(1, Math.min(tot, Math.round(Number(currentRound) || 1)));
        state.turnCurrent = cur;
        state.turnTotal = tot;
        state.turnText = 'TUR ' + cur + '/' + tot;
        state.turnPct = (cur / tot) * 100;
        updateHudTimer();
      },
      setScore: function (playerId, newScore) {
        const p = findMatchPlayer(playerId);
        if (!p) return;
        p.score = Math.round(Number(newScore) || 0);
        updateHudPlayers();
      },
      addScore: function (playerId, delta) {
        const p = findMatchPlayer(playerId);
        if (!p) return;
        p.score = Math.round(p.score + (Number(delta) || 0));
        updateHudPlayers();
      },
      setTimeLeft: function (seconds) {
        if (state.isTurnBased) return;
        state.timeLeft = Math.max(0, Math.min(state.matchDuration, Number(seconds) || 0));
        updateHudTimer();
      },
      finish: function () {
        if (state.matchPhase !== 'ended') {
          finishMatch();
        }
      },
      sfx: {
        tap: AudioEngine.tap,
        good: AudioEngine.good,
        bad: AudioEngine.bad,
        combo: AudioEngine.combo,
        tick: AudioEngine.tick,
        win: AudioEngine.win,
        start: AudioEngine.start
      },
      burst: function (x, y, color, count) {
        spawnBurst(x, y, color || '#FFD426', count || 10);
      },
      hitFlash: function (x, y, size) {
        spawnHitFlash(x, y, size || 16);
      },
      drawContactShadow: function (ctx, cx, cy, rx, ry) {
        if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
          window.PixelArt.drawContactShadow(ctx, cx, cy, rx, ry);
        }
      },
      popup: function (x, y, text, color) {
        spawnPopup(x, y, text, color || '#FFD426');
      },
      shake: function (power) {
        state.shakePower = Math.max(state.shakePower, Math.min(18, Number(power) || 6));
      },
      drawAvatar: drawAvatar,
      sendAction: function (actionObj) {
        if (!state.isHost && state.onlineActive) {
          Net.sendToHost({ type: 'ACTION', action: actionObj });
        }
      },
      sendPrivate: function (targetPlayerId, secretPayload) {
        if (!state.isHost) return;
        if (targetPlayerId === state.localPlayerId) {
          if (state.activeInstance && typeof state.activeInstance.onPrivateData === 'function') {
            try { state.activeInstance.onPrivateData(secretPayload); } catch (_) {}
          } else {
            state.pendingPrivate.push(secretPayload);
          }
          return;
        }
        if (state.onlineActive) {
          const conn = Net.clientConns.get(targetPlayerId);
          if (conn && conn.open) {
            try { conn.send({ type: 'PRIVATE_STATE', payload: secretPayload }); } catch (_) {}
          }
        }
      },
      broadcastPublic: function (publicPayload) {
        if (!state.isHost) return;
        if (state.onlineActive) {
          Net.broadcast({ type: 'PUBLIC_STATE', payload: publicPayload });
        }
      }
    };

    state.pendingPrivate = [];
    state.pendingPublic = [];
    try {
      state.activeInstance = def.create(api);
      if (state.activeInstance) {
        while (state.pendingPrivate.length && typeof state.activeInstance.onPrivateData === 'function') {
          try { state.activeInstance.onPrivateData(state.pendingPrivate.shift()); } catch (_) {}
        }
        while (state.pendingPublic.length && typeof state.activeInstance.onPublicData === 'function') {
          try { state.activeInstance.onPublicData(state.pendingPublic.shift()); } catch (_) {}
        }
      }
    } catch (err) {
      showToast('Oyun başlatılamadı: ' + (def.title || def.id), 'err', 4000);
      if (window.console && console.error) console.error(err);
      showScreen('lobbyScreen');
      return;
    }

    showBriefingOverlay(def);

    // Host schedules bots to mark themselves ready smoothly while humans read the guide
    if (state.isHost) {
      let botDelayIdx = 0;
      state.matchPlayers.forEach(function (p) {
        if (p.isBot) {
          const delayMs = 420 + botDelayIdx * 240;
          botDelayIdx++;
          const tid = setTimeout(function () {
            if (state.matchPhase === 'briefing') {
              markPlayerReady(p.id);
            }
          }, delayMs);
          state.botReadyTimers.push(tid);
        }
      });
    }

    state.lastFrameTs = performance.now();
    state.rafId = requestAnimationFrame(gameLoop);
  }

  function buildHudPlayers() {
    if (!dom.hudPlayers) return;
    dom.hudPlayers.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const p = state.matchPlayers[i];
      const cell = document.createElement('div');
      if (!p) {
        cell.className = 'hud-p empty';
        dom.hudPlayers.appendChild(cell);
        continue;
      }
      cell.className = 'hud-p' + (p.isLocal ? ' local' : '');
      cell.dataset.pid = p.id;
      const cv = document.createElement('canvas');
      cv.width = 24;
      cv.height = 24;
      renderAvatarToCanvas(cv, p.avatarId);
      const info = document.createElement('div');
      info.className = 'hud-p-info';
      const nm = document.createElement('span');
      nm.className = 'hud-p-name';
      nm.textContent = p.name.slice(0, 6);
      const sc = document.createElement('span');
      sc.className = 'hud-p-score';
      sc.textContent = String(p.score);
      info.appendChild(nm);
      info.appendChild(sc);
      cell.appendChild(cv);
      cell.appendChild(info);
      dom.hudPlayers.appendChild(cell);
    }
  }

  function updateHudPlayers() {
    if (!dom.hudPlayers) return;
    const key = state.matchPlayers.map(function (p) { return p.score; }).join(',');
    if (key === state.hudScoreCache) return;
    state.hudScoreCache = key;
    const children = dom.hudPlayers.children;
    for (let i = 0; i < children.length; i++) {
      const el = children[i];
      const pid = el.dataset.pid;
      if (!pid) continue;
      const p = findMatchPlayer(pid);
      if (p) {
        const sc = el.querySelector('.hud-p-score');
        if (sc) sc.textContent = String(p.score);
      }
    }
  }

  function updateHudTimer() {
    if (state.isTurnBased) {
      if (dom.hudTimer) {
        dom.hudTimer.textContent = state.turnText || ('TUR ' + state.turnCurrent + '/' + state.turnTotal);
        dom.hudTimer.classList.add('turn-mode');
        dom.hudTimer.classList.remove('urgent');
      }
      if (dom.hudProgressFill) {
        const pct = Math.max(5, Math.min(100, state.turnPct || 100));
        dom.hudProgressFill.style.width = pct.toFixed(1) + '%';
      }
      return;
    }
    const secs = Math.max(0, Math.ceil(state.timeLeft));
    if (dom.hudTimer) {
      dom.hudTimer.textContent = String(secs);
      dom.hudTimer.classList.remove('turn-mode');
      dom.hudTimer.classList.toggle('urgent', state.matchPhase === 'playing' && secs <= 5);
    }
    if (dom.hudProgressFill && state.matchDuration > 0) {
      const pct = Math.max(0, Math.min(100, (state.timeLeft / state.matchDuration) * 100));
      dom.hudProgressFill.style.width = pct.toFixed(1) + '%';
    }
  }

  function spawnHitFlash(x, y, size) {
    const ps = (window.PixelArt && window.PixelArt.PIXEL_SCALE) || 2;
    const sz = Math.max(ps * 3, Math.round((size || 16) / ps) * ps);
    state.hitFlashes.push({
      x: Math.round(x / ps) * ps,
      y: Math.round(y / ps) * ps,
      size: sz,
      frames: 2
    });
  }

  function spawnBurst(x, y, color, count) {
    const ps = (window.PixelArt && window.PixelArt.PIXEL_SCALE) || 2;
    const n = Math.min(24, Math.max(3, count || 10));
    const outlineCol = (window.PixelArt && window.PixelArt.getSelectiveOutline)
      ? window.PixelArt.getSelectiveOutline(color || '#FFD426', false)
      : '#1B1936';
    // 2-frame crisp white hit-flash spark at impact origin
    spawnHitFlash(x, y, count >= 14 ? 14 : 10);
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      const spd = 45 + Math.random() * 140;
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        // Strictly uniform 1x1 or 2x2 virtual pixel squares (no mixels)
        size: (i % 3 === 0) ? ps * 2 : ps,
        color: color,
        outline: outlineCol,
        life: 0.32 + Math.random() * 0.28,
        maxLife: 0.60
      });
    }
  }

  function spawnPopup(x, y, text, color) {
    state.popups.push({
      x: Math.round(Math.max(36, Math.min(LOGICAL_W - 36, x))),
      y: Math.round(Math.max(30, y)),
      text: String(text),
      color: color || '#FFD426',
      life: 0.85,
      maxLife: 0.85
    });
  }

  function updateEffects(dt) {
    state.animClock = (state.animClock || 0) + dt;
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.hitFlashes.length - 1; i >= 0; i--) {
      state.hitFlashes[i].frames -= 1;
      if (state.hitFlashes[i].frames <= 0) state.hitFlashes.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pp = state.popups[i];
      pp.y -= 48 * dt;
      pp.life -= dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }
    if (state.shakePower > 0.1) {
      state.shakePower *= Math.pow(0.001, dt);
    } else {
      state.shakePower = 0;
    }
  }

  function renderEffects(ctx) {
    const ps = (window.PixelArt && window.PixelArt.PIXEL_SCALE) || 2;
    ctx.imageSmoothingEnabled = false;
    // 1-2 frame crisp white pixel hit-flash crosses
    for (let i = 0; i < state.hitFlashes.length; i++) {
      const hf = state.hitFlashes[i];
      const h = Math.round(hf.size / 2);
      ctx.fillStyle = '#FFFBE6';
      ctx.fillRect(hf.x - h, hf.y - ps, hf.size, ps * 2);
      ctx.fillRect(hf.x - ps, hf.y - h, ps * 2, hf.size);
    }
    // Strictly 1x1 / 2x2 grid-snapped square pixel particles (hue-shifted selective backing)
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      const pxX = Math.round(pt.x / ps) * ps;
      const pxY = Math.round(pt.y / ps) * ps;
      ctx.fillStyle = pt.outline || '#1B1936';
      ctx.fillRect(pxX - ps, pxY - ps, pt.size + ps * 2, pt.size + ps * 2);
      ctx.fillStyle = pt.life > pt.maxLife * 0.82 ? '#FFFBE6' : pt.color;
      ctx.fillRect(pxX, pxY, pt.size, pt.size);
    }
    for (let i = 0; i < state.popups.length; i++) {
      const pp = state.popups[i];
      drawPixelText(ctx, pp.text, Math.round(pp.x), Math.round(pp.y), 18, pp.color, 'center', '#121024');
    }
  }

  // Canvas scaling & coordinate mapping
  const canvasMetrics = { dpr: 1, w: 360, h: 640, scale: 1, ox: 0, oy: 0 };

  function resizeGameCanvas() {
    const cv = dom.gameCanvas;
    if (!cv || !cv.parentElement) return;
    const rect = cv.parentElement.getBoundingClientRect();
    const cssW = Math.max(100, Math.floor(rect.width));
    const cssH = Math.max(100, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.floor(cssW * dpr);
    cv.height = Math.floor(cssH * dpr);
    const scale = Math.min(cssW / LOGICAL_W, cssH / LOGICAL_H);
    const ox = (cssW - LOGICAL_W * scale) / 2;
    const oy = (cssH - LOGICAL_H * scale) / 2;
    canvasMetrics.dpr = dpr;
    canvasMetrics.w = cssW;
    canvasMetrics.h = cssH;
    canvasMetrics.scale = scale;
    canvasMetrics.ox = ox;
    canvasMetrics.oy = oy;
  }

  function clientToLogical(clientX, clientY) {
    const cv = dom.gameCanvas;
    if (!cv) return { x: 0, y: 0, inside: false };
    const rect = cv.getBoundingClientRect();
    const lx = (clientX - rect.left - canvasMetrics.ox) / canvasMetrics.scale;
    const ly = (clientY - rect.top - canvasMetrics.oy) / canvasMetrics.scale;
    const inside = lx >= 0 && lx <= LOGICAL_W && ly >= 0 && ly <= LOGICAL_H;
    return {
      x: Math.max(0, Math.min(LOGICAL_W, lx)),
      y: Math.max(0, Math.min(LOGICAL_H, ly)),
      inside: inside
    };
  }

  function renderCountdownBand(ctx) {
    const num = Math.max(1, Math.min(3, Math.ceil((state.countdownLeft / COUNTDOWN_SEC) * 3)));
    const accent = (state.activeGameDef && state.activeGameDef.accent) || '#FFE600';
    ctx.save();
    ctx.fillStyle = 'rgba(11, 12, 24, 0.72)';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    drawPixelBox(ctx, 20, 208, LOGICAL_W - 40, 200, '#1B1E38', accent, '#090A14');
    drawPixelText(ctx, (state.activeGameDef && state.activeGameDef.title) || '', LOGICAL_W / 2, 244, 20, accent, 'center', '#090A14');

    // Big countdown digit
    const numColors = { 3: '#FF3366', 2: '#FFE600', 1: '#00FF9D' };
    drawPixelText(ctx, String(num), LOGICAL_W / 2, 312, 68, numColors[num] || '#FFE600', 'center', '#090A14');

    // Wrapped short ruleText
    const rule = (state.activeGameDef && state.activeGameDef.ruleText) || '';
    const words = rule.split(' ');
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (test.length > 28 && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    const showCount = Math.min(3, lines.length);
    const lineStep = showCount >= 3 ? 15 : 18;
    const startY = showCount >= 3 ? 358 : (showCount === 2 ? 366 : 374);
    for (let i = 0; i < showCount; i++) {
      drawPixelText(ctx, lines[i], LOGICAL_W / 2, startY + i * lineStep, 11.5, '#F4F6FF', 'center', '#090A14');
    }
    ctx.restore();
  }

  function gameLoop(ts) {
    if (state.matchPhase === 'idle' || state.matchPhase === 'ended') return;
    const rawDt = (ts - state.lastFrameTs) / 1000;
    state.lastFrameTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (state.matchPhase === 'briefing') {
      // Wait for all players to tap HAZIRIM; keep canvas gently rendered underneath
    } else if (state.matchPhase === 'countdown') {
      state.countdownLeft -= dt;
      const tickNum = Math.max(1, Math.min(3, Math.ceil((state.countdownLeft / COUNTDOWN_SEC) * 3)));
      if (tickNum !== state.lastCountdownTick && state.countdownLeft > 0) {
        state.lastCountdownTick = tickNum;
        AudioEngine.tick();
      }
      if (state.countdownLeft <= 0) {
        state.matchPhase = 'playing';
        AudioEngine.start();
        if (state.activeInstance && typeof state.activeInstance.start === 'function') {
          try { state.activeInstance.start(); } catch (_) {}
        }
      }
    } else if (state.matchPhase === 'playing') {
      state.matchElapsed += dt;
      if (state.isTurnBased) {
        if (state.activeInstance && typeof state.activeInstance.update === 'function') {
          try { state.activeInstance.update(dt, 999); } catch (_) {}
        }
        updateHudTimer();
        updateHudPlayers();

        if (state.isHost && state.onlineActive && ts - state.lastScoreSyncTs > 220) {
          state.lastScoreSyncTs = ts;
          Net.broadcast({
            type: 'SCORE_SYNC',
            turnText: state.turnText,
            turnPct: state.turnPct,
            scores: state.matchPlayers.map(function (p) { return [p.id, p.score]; })
          });
        }

        if (state.matchElapsed >= 360) {
          finishMatch();
          return;
        }
      } else {
        state.timeLeft -= dt;
        if (state.activeInstance && typeof state.activeInstance.update === 'function') {
          try { state.activeInstance.update(dt, Math.max(0, state.timeLeft)); } catch (_) {}
        }
        updateHudTimer();
        updateHudPlayers();

        // Host periodic score & timer sync
        if (state.isHost && state.onlineActive && ts - state.lastScoreSyncTs > 220) {
          state.lastScoreSyncTs = ts;
          Net.broadcast({
            type: 'SCORE_SYNC',
            timeLeft: Math.max(0, state.timeLeft),
            scores: state.matchPlayers.map(function (p) { return [p.id, p.score]; })
          });
        }

        if (state.timeLeft <= 0) {
          state.timeLeft = 0;
          updateHudTimer();
          finishMatch();
          return;
        }
      }
    }

    updateEffects(dt);

    // Render frame
    const cv = dom.gameCanvas;
    if (cv) {
      const ctx = cv.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.scale(canvasMetrics.dpr, canvasMetrics.dpr);
        // Letterbox background (hue-shifted deep slate)
        ctx.fillStyle = '#121024';
        ctx.fillRect(0, 0, canvasMetrics.w, canvasMetrics.h);

        let sx = 0;
        let sy = 0;
        if (state.shakePower > 0.2) {
          sx = Math.round((Math.random() - 0.5) * 2 * state.shakePower);
          sy = Math.round((Math.random() - 0.5) * 2 * state.shakePower);
        }

        ctx.translate(Math.round(canvasMetrics.ox + sx * canvasMetrics.scale), Math.round(canvasMetrics.oy + sy * canvasMetrics.scale));
        ctx.scale(canvasMetrics.scale, canvasMetrics.scale);
        ctx.imageSmoothingEnabled = false;

        // Clip logical 360x640
        ctx.beginPath();
        ctx.rect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.clip();

        // Default playfield bg (hue-shifted slate)
        ctx.fillStyle = '#1B1936';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        if (state.activeInstance && typeof state.activeInstance.render === 'function') {
          try { state.activeInstance.render(ctx); } catch (_) {}
        }

        renderEffects(ctx);

        if (state.matchPhase === 'countdown') {
          renderCountdownBand(ctx);
        }

        ctx.restore();
      }
    }

    state.rafId = requestAnimationFrame(gameLoop);
  }

  function stopGameLoop() {
    clearBotReadyTimers();
    hideBriefingOverlay();
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (state.activeInstance && typeof state.activeInstance.destroy === 'function') {
      try { state.activeInstance.destroy(); } catch (_) {}
    }
    state.activeInstance = null;
    state.matchPhase = 'idle';
  }

  function finishMatch() {
    if (state.matchPhase === 'ended') return;
    if (state.isHost) {
      // Accumulate tournament totals
      state.matchPlayers.forEach(function (p) {
        if (typeof state.tournament.totals[p.id] !== 'number') {
          state.tournament.totals[p.id] = 0;
        }
        state.tournament.totals[p.id] += p.score;
      });
      if (state.onlineActive) {
        Net.broadcast({
          type: 'GAME_END',
          tournament: state.tournament,
          scores: state.matchPlayers.map(function (p) { return [p.id, p.score]; })
        });
      }
    }
    finishMatchInternal(false);
  }

  function finishMatchInternal(fromRemote) {
    if (state.matchPhase === 'ended') return;
    state.matchPhase = 'ended';
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (state.activeInstance && typeof state.activeInstance.destroy === 'function') {
      try { state.activeInstance.destroy(); } catch (_) {}
    }
    state.activeInstance = null;
    AudioEngine.win();
    renderResults();
    showScreen('resultScreen');
    startConfetti();
    void fromRemote;
  }

  function renderResults() {
    const t = state.tournament;
    const isTournamentEnd = t.active && t.index >= t.order.length - 1;
    const gameTitle = (state.activeGameDef && state.activeGameDef.title) || 'Mini Oyun';

    if (dom.resultTitle) {
      dom.resultTitle.textContent = isTournamentEnd ? 'TURNUVA ŞAMPİYONU!' : 'TUR BİTTİ!';
    }
    if (dom.resultSubtitle) {
      if (t.active) {
        dom.resultSubtitle.textContent = gameTitle + ' • Oyun ' + (t.index + 1) + '/' + t.order.length;
      } else {
        dom.resultSubtitle.textContent = gameTitle;
      }
    }

    const sorted = state.matchPlayers.slice().sort(function (a, b) {
      if (isTournamentEnd) {
        const ta = t.totals[a.id] || a.score;
        const tb = t.totals[b.id] || b.score;
        if (tb !== ta) return tb - ta;
      }
      return b.score - a.score;
    });

    if (dom.resultList) {
      dom.resultList.innerHTML = '';
      sorted.forEach(function (p, i) {
        const row = document.createElement('div');
        row.className = 'result-row rank-' + (i + 1);
        const rank = document.createElement('div');
        rank.className = 'result-rank';
        rank.textContent = i === 0 ? '1' : String(i + 1);
        const cv = document.createElement('canvas');
        cv.width = 36;
        cv.height = 36;
        renderAvatarToCanvas(cv, p.avatarId);
        const info = document.createElement('div');
        info.className = 'result-info';
        const nm = document.createElement('div');
        nm.className = 'result-name';
        nm.textContent = p.name + (p.isLocal ? ' (SEN)' : '');
        const role = document.createElement('div');
        role.className = 'result-role';
        role.textContent = p.isBot ? ('BOT • ' + (DIFF_LABELS[p.difficulty] || 'NORMAL')) : 'OYUNCU';
        info.appendChild(nm);
        info.appendChild(role);

        const sc = document.createElement('div');
        sc.className = 'result-scores';
        const rp = document.createElement('div');
        rp.className = 'result-round-pts';
        rp.textContent = (p.score >= 0 ? '+' : '') + p.score + ' P';
        sc.appendChild(rp);
        if (t.active) {
          const tp = document.createElement('div');
          tp.className = 'result-total-pts';
          tp.textContent = 'TOPLAM: ' + (t.totals[p.id] || 0);
          sc.appendChild(tp);
        }

        row.appendChild(rank);
        row.appendChild(cv);
        row.appendChild(info);
        row.appendChild(sc);
        dom.resultList.appendChild(row);
      });
    }

    if (dom.btnNextGame) {
      dom.btnNextGame.disabled = !state.isHost;
      if (!state.isHost) {
        dom.btnNextGame.textContent = 'Kurucu bekleniyor...';
      } else if (t.active && !isTournamentEnd) {
        dom.btnNextGame.textContent = 'Sonraki Oyun (' + (t.index + 2) + '/' + t.order.length + ')';
      } else if (isTournamentEnd) {
        dom.btnNextGame.textContent = 'Yeni Turnuva Başlat';
      } else {
        dom.btnNextGame.textContent = 'Sonraki Oyun';
      }
    }
    if (dom.btnReplay) dom.btnReplay.disabled = !state.isHost;
  }

  // Confetti overlay on result screen
  function startConfetti() {
    stopConfetti();
    const cv = dom.confettiCanvas;
    if (!cv) return;
    const rect = cv.parentElement.getBoundingClientRect();
    cv.width = Math.max(100, Math.floor(rect.width));
    cv.height = Math.max(100, Math.floor(rect.height));
    const colors = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D', '#B366FF'];
    state.confetti = [];
    for (let i = 0; i < 42; i++) {
      state.confetti.push({
        x: Math.random() * cv.width,
        y: -Math.random() * cv.height,
        vx: (Math.random() - 0.5) * 35,
        vy: 60 + Math.random() * 90,
        size: 5 + Math.floor(Math.random() * 5),
        color: colors[i % colors.length]
      });
    }
    let last = performance.now();
    const step = function (ts) {
      if (state.screen !== 'resultScreen') return;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < state.confetti.length; i++) {
        const c = state.confetti[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        if (c.y > cv.height + 12) {
          c.y = -10;
          c.x = Math.random() * cv.width;
        }
        ctx.fillStyle = c.color;
        ctx.fillRect(Math.round(c.x), Math.round(c.y), c.size, c.size);
      }
      state.confettiRaf = requestAnimationFrame(step);
    };
    state.confettiRaf = requestAnimationFrame(step);
  }

  function stopConfetti() {
    if (state.confettiRaf) {
      cancelAnimationFrame(state.confettiRaf);
      state.confettiRaf = 0;
    }
  }

  // Roadmap Modal
  function buildRoadmapModal() {
    if (!dom.roadmapList) return;
    dom.roadmapList.innerHTML = '';
    ROADMAP_GAMES.forEach(function (g) {
      const row = document.createElement('div');
      row.className = 'roadmap-item' + (g.live ? ' live' : '');
      row.innerHTML =
        '<span class="roadmap-num">' + g.num + '</span>' +
        '<span class="roadmap-name">' + g.name + ' <small style="color:var(--muted);font-weight:700;">(' + g.genre + ')</small></span>' +
        '<span class="roadmap-tag">' + (g.live ? 'AKTİF' : 'YAKINDA') + '</span>';
      dom.roadmapList.appendChild(row);
    });
  }

  // Event Binding
  function bindEvents() {
    // Menu
    dom.btnSolo.addEventListener('click', enterSoloLobby);
    dom.btnHost.addEventListener('click', enterHostLobby);
    dom.btnJoin.addEventListener('click', enterJoinScreen);
    dom.btnAudioMenu.addEventListener('click', toggleAudio);
    dom.btnInfoMenu.addEventListener('click', function () {
      AudioEngine.tap();
      if (window.LemonShowcase && typeof window.LemonShowcase.openGuide === 'function') {
        window.LemonShowcase.openGuide(state.selectedGameId);
      } else {
        buildRoadmapModal();
        dom.roadmapModal.classList.add('open');
      }
    });
    dom.btnCloseModal.addEventListener('click', function () {
      AudioEngine.tap();
      dom.roadmapModal.classList.remove('open');
    });
    dom.roadmapModal.addEventListener('click', function (e) {
      if (e.target === dom.roadmapModal) dom.roadmapModal.classList.remove('open');
    });

    // Join screen
    dom.btnJoinBack.addEventListener('click', function () {
      AudioEngine.tap();
      Net.destroy();
      showScreen('menuScreen');
    });
    document.querySelectorAll('#joinScreen .key-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        handleJoinKey(btn.dataset.key);
      });
    });

    // Lobby screen
    dom.btnLobbyBack.addEventListener('click', function () {
      AudioEngine.tap();
      Net.destroy();
      showScreen('menuScreen');
    });
    dom.btnAudioLobby.addEventListener('click', toggleAudio);
    dom.lobbyRoomBadge.addEventListener('click', function () {
      if (state.mode === 'solo' || !state.roomCode) return;
      AudioEngine.tap();
      const label = state.onlineActive ? 'Oda kodu' : 'Yerel oda kodu';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(state.roomCode).then(function () {
          showToast(label + ' kopyalandı: ' + state.roomCode, 'ok', 2000);
        }).catch(function () {
          showToast(label + ': ' + state.roomCode, 'info', 2500);
        });
      } else {
        showToast(label + ': ' + state.roomCode, 'info', 2500);
      }
    });
    dom.playerNameInput.addEventListener('input', function () {
      const cleaned = dom.playerNameInput.value.slice(0, 10);
      profile.name = cleaned.trim() || 'Oyuncu';
      saveProfile(profile);
      updateLocalPlayerProfile();
      renderSeats();
    });
    dom.btnToggleBots.addEventListener('click', function () {
      if (!state.isHost) return;
      AudioEngine.tap();
      state.autoFillBots = !state.autoFillBots;
      refillBotsInSeats();
      renderSeats();
      syncLobbyStateToClients();
    });
    dom.btnStartSelected.addEventListener('click', startSelectedMatch);
    if (dom.btnMixedTournament) dom.btnMixedTournament.addEventListener('click', startMixedTournament);
    dom.btnStartTournament.addEventListener('click', startTournament);
    if (dom.btnAvPrev && dom.avatarGrid) {
      dom.btnAvPrev.addEventListener('click', function () {
        AudioEngine.tap();
        dom.avatarGrid.scrollBy({ left: -dom.avatarGrid.clientWidth, behavior: 'smooth' });
      });
    }
    if (dom.btnAvNext && dom.avatarGrid) {
      dom.btnAvNext.addEventListener('click', function () {
        AudioEngine.tap();
        dom.avatarGrid.scrollBy({ left: dom.avatarGrid.clientWidth, behavior: 'smooth' });
      });
    }
    if (dom.btnHeroPrev) {
      dom.btnHeroPrev.addEventListener('click', function () { stepLobbyGame(-1); });
    }
    if (dom.btnHeroNext) {
      dom.btnHeroNext.addEventListener('click', function () { stepLobbyGame(1); });
    }
    if (dom.gameSelectorGrid) {
      dom.gameSelectorGrid.addEventListener('wheel', function (e) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          dom.gameSelectorGrid.scrollLeft += e.deltaY;
        }
      }, { passive: false });
    }
    if (dom.btnMatchReady) {
      dom.btnMatchReady.addEventListener('click', handleLocalReadyClick);
    }

    // Game screen
    dom.btnAudioGame.addEventListener('click', toggleAudio);
    dom.btnExitGame.addEventListener('click', function () {
      AudioEngine.tap();
      stopGameLoop();
      renderLobby();
      showScreen('lobbyScreen');
    });

    // Pointer events directly mapped to 360x640 logical space (zero double-tap delay)
    dom.gameCanvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      AudioEngine.unlock();
      if (state.matchPhase !== 'playing' || !state.activeInstance) return;
      const pt = clientToLogical(e.clientX, e.clientY);
      if (typeof state.activeInstance.onPointerDown === 'function') {
        try { state.activeInstance.onPointerDown(pt.x, pt.y, state.localPlayerId); } catch (_) {}
      }
    });

    dom.gameCanvas.addEventListener('pointermove', function (e) {
      if (state.matchPhase !== 'playing' || !state.activeInstance) return;
      if (typeof state.activeInstance.onPointerMove !== 'function') return;
      const pt = clientToLogical(e.clientX, e.clientY);
      try { state.activeInstance.onPointerMove(pt.x, pt.y, state.localPlayerId); } catch (_) {}
    });

    dom.gameCanvas.addEventListener('pointerup', function (e) {
      if (state.matchPhase !== 'playing' || !state.activeInstance) return;
      if (typeof state.activeInstance.onPointerUp !== 'function') return;
      const pt = clientToLogical(e.clientX, e.clientY);
      try { state.activeInstance.onPointerUp(pt.x, pt.y, state.localPlayerId); } catch (_) {}
    });

    // Result screen
    dom.btnReplay.addEventListener('click', function () {
      if (!state.isHost || !state.activeGameDef) return;
      AudioEngine.tap();
      hostDispatchMatch(state.activeGameDef.id);
    });
    dom.btnNextGame.addEventListener('click', function () {
      if (!state.isHost || !state.games.length) return;
      AudioEngine.tap();
      const t = state.tournament;
      if (t.active && t.index < t.order.length - 1) {
        t.index += 1;
        hostDispatchMatch(t.order[t.index]);
      } else if (t.active && t.index >= t.order.length - 1) {
        startTournament();
      } else {
        const curIdx = state.games.findIndex(function (g) { return g.id === state.selectedGameId; });
        const nextIdx = (curIdx + 1) % state.games.length;
        state.selectedGameId = state.games[nextIdx].id;
        hostDispatchMatch(state.selectedGameId);
      }
    });
    dom.btnResultLobby.addEventListener('click', function () {
      AudioEngine.tap();
      stopConfetti();
      renderLobby();
      showScreen('lobbyScreen');
    });

    // Physical keyboard support (join keypad & active game)
    window.addEventListener('keydown', function (e) {
      if (state.screen === 'joinScreen') {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          handleJoinKey(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          handleJoinKey('del');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          handleJoinKey('enter');
        }
        return;
      }
      if (state.screen === 'gameScreen' && state.matchPhase === 'briefing') {
        if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          handleLocalReadyClick();
        }
        return;
      }
      if (state.screen === 'gameScreen' && state.matchPhase === 'playing' && state.activeInstance) {
        if (e.repeat) {
          if (e.key === ' ' || e.key === 'Spacebar') e.preventDefault();
          return;
        }
        if (e.key === ' ' || e.key === 'Spacebar') e.preventDefault();
        if (typeof state.activeInstance.onKeyDown === 'function') {
          try { state.activeInstance.onKeyDown(e.key); } catch (_) {}
        }
      }
    });

    window.addEventListener('keyup', function (e) {
      if (state.screen === 'gameScreen' && state.matchPhase === 'playing' && state.activeInstance) {
        if (typeof state.activeInstance.onKeyUp === 'function') {
          try { state.activeInstance.onKeyUp(e.key); } catch (_) {}
        }
      }
    });

    window.addEventListener('resize', function () {
      if (state.screen === 'gameScreen') resizeGameCanvas();
    });
  }

  // Public LemonBox API
  window.LemonBox = {
    pixelArt: window.PixelArt || null,
    avatars: AVATARS,
    drawAvatar: drawAvatar,
    drawPixelBox: drawPixelBox,
    drawPixelText: drawPixelText,
    showScreen: showScreen,
    playTap: function () { AudioEngine.unlock(); AudioEngine.tap(); },
    getSelectedGameId: function () { return state.selectedGameId; },
    refreshGameCovers: function () { renderGameSelector(); },
    enterMainMenuFromIntro: function () {
      AudioEngine.unlock();
      AudioEngine.start();
      showScreen('menuScreen');
    },
    selectGameFromGuide: function (gameId) {
      if (!gameId) return;
      AudioEngine.unlock();
      AudioEngine.tap();
      if (state.screen === 'lobbyScreen' && state.isHost) {
        state.lobbyCategory = 'Tümü';
        state.selectedGameId = gameId;
        renderGameSelector();
        syncLobbyStateToClients();
      } else if (state.screen === 'menuScreen') {
        state.lobbyCategory = 'Tümü';
        state.selectedGameId = gameId;
        enterSoloLobby();
        state.selectedGameId = gameId;
        renderGameSelector();
      }
    },
    registerGame: function (def) {
      if (!def || !def.id || typeof def.create !== 'function') return;
      const existing = state.games.findIndex(function (g) { return g.id === def.id; });
      if (existing >= 0) {
        state.games[existing] = def;
      } else {
        state.games.push(def);
      }
      state.games.sort(function (a, b) {
        return String(a.number || '99').localeCompare(String(b.number || '99'));
      });
      if (!state.selectedGameId && state.games.length > 0) {
        state.selectedGameId = state.games[0].id;
      }
      if (state.screen === 'lobbyScreen') {
        renderGameSelector();
      }
    },
    getGames: function () {
      return state.games.slice();
    }
  };

  function init() {
    ensureAvatarsBaked();
    cacheDom();
    renderAvatarToCanvas(dom.logoLemonCanvas, 0);
    updateAudioButtons();
    bindEvents();
    renderLobby();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
