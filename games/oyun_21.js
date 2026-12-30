/* Lemon Interactive - Social Box
 * Mini Game 21: Kostebek Kim? (Blof)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kostebek-kim';
  var GAME_NUMBER = '21';
  var GAME_TITLE = 'Köstebek Kim?';
  var GAME_GENRE = 'Blöf';
  var GAME_CATEGORY = 'Blöf';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = 'Köstebek gizli kelimeyi görmez! İpucu seç ve köstebeği oyla!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Match pacing (4 turn-based rounds with comfortable phase timers + fast early-advance)
  var TOTAL_ROUNDS = 4;
  var CLUE_DURATION = 18.0;
  var VOTE_DURATION = 18.0;
  var REVEAL_DURATION = 3.8;
  var FAST_FINISH_BUFFER = 0.75;

  // Scoring rules
  var SCORE_CORRECT_VOTE = 25;
  var SCORE_MOLE_ESCAPE = 35;
  var SCORE_MOLE_CAUGHT = 0;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58;

  var SECRET_X = 12;
  var SECRET_Y = 76;
  var SECRET_W = 336;
  var SECRET_H = 62;

  var ARENA_X = 12;
  var ARENA_Y = 146;
  var ARENA_W = 336;
  var ARENA_H = 358;

  // Phase 1: 6 large pixel icon cards (3 cols x 2 rows)
  var ICON_GRID_X = 20;
  var ICON_GRID_Y = 186;
  var ICON_CARD_W = 100;
  var ICON_CARD_H = 118;
  var ICON_GAP_X = 10;
  var ICON_GAP_Y = 12;

  // Phase 2 & 3: 4 large player cards (2 cols x 2 rows)
  var VOTE_GRID_X = 20;
  var VOTE_GRID_Y = 184;
  var VOTE_CARD_W = 154;
  var VOTE_CARD_H = 130;
  var VOTE_GAP_X = 12;
  var VOTE_GAP_Y = 12;

  // Bottom 4-player live scoreboard cards (contract: y:514..626, w:82, h:112, x:10 + i*86)
  var SCORE_Y = 514;
  var SCORE_W = 82;
  var SCORE_H = 112;
  var SCORE_START_X = 10;
  var SCORE_STEP_X = 86;

  var FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Shared 32-bit sprite color palette
  var PAL = {
    K: '#0B0C18',
    W: '#F4F6FF',
    H: '#FFFFFF',
    S: '#9CA7C9',
    D: '#49527A',
    Y: '#FFE600',
    L: '#FFF799',
    O: '#FF9933',
    A: '#CC6611',
    B: '#7A4421',
    M: '#4D2812',
    R: '#FF3366',
    E: '#B81441',
    P: '#FF85B3',
    G: '#00FF9D',
    F: '#00A86B',
    C: '#00F0FF',
    U: '#2B6CE4',
    N: '#1D336B',
    V: '#B366FF',
    Q: '#7429CC'
  };

  // 48 custom 12x12 pixel art clue icons (3 per theme across 16 themes)
  var ICONS = {
    // KAHVE
    fincan: {
      id: 'fincan',
      label: 'FİNCAN',
      themeId: 'kahve',
      strength: 2,
      accent: '#FF9933',
      rows: [
        '...C..C.....',
        '....C..C....',
        '.KKKKKKKK...',
        'KBBBBBBBBKK.',
        'KWWWWWWWWKHK',
        'KWWWHWWWWK.K',
        'KWWWHWWWWKHK',
        'KWWWWWWWWKK.',
        'KSSSSSSSSK..',
        '.KKKKKKKK...',
        'KKKKKKKKKK..',
        '............'
      ]
    },
    cekirdek: {
      id: 'cekirdek',
      label: 'ÇEKİRDEK',
      themeId: 'kahve',
      strength: 2,
      accent: '#FF9933',
      rows: [
        '....KKKK....',
        '..KKBBBBKK..',
        '.KBOBBMBBBK.',
        '.KBBBMABBBK.',
        'KBOOBMBBBBBK',
        'KBBBBKBBBBBK',
        'KBBBBKBBBBBK',
        'KBBBBBMBBBBK',
        '.KBBBMABBBK.',
        '.KBBBBMBBBK.',
        '..KKBBBBKK..',
        '....KKKK....'
      ]
    },
    corek: {
      id: 'corek',
      label: 'ÇÖREK',
      themeId: 'kahve',
      strength: 1,
      accent: '#FFE600',
      rows: [
        '............',
        '....KKKK....',
        '..KKOOOOOK..',
        '.KOLLOOOOOK.',
        'KOOKOOOKOOOK',
        'KOOOKOOOKOOK',
        'KAAAKOOOKAAK',
        'KAAK.KK.KAAK',
        '.KK......KK.',
        '............',
        '............',
        '............'
      ]
    },

    // UZAY
    mekik: {
      id: 'mekik',
      label: 'MEKİK',
      themeId: 'uzay',
      strength: 2,
      accent: '#00F0FF',
      rows: [
        '.....KK.....',
        '....KRRK....',
        '...KRRRRK...',
        '...KWWWWK...',
        '..KWWCCWWK..',
        '..KWWCHWWK..',
        '..KWWWWWWK..',
        '.KRKWWWWKRK.',
        'KRRKSSSSKRRK',
        'KK.KOYOYK.KK',
        '....KYYK....',
        '.....KK.....'
      ]
    },
    gezegen: {
      id: 'gezegen',
      label: 'GEZEGEN',
      themeId: 'uzay',
      strength: 2,
      accent: '#B366FF',
      rows: [
        '.........KK.',
        '...KKKK.KYYK',
        '..KVVVVKKYK.',
        '.KVVHVVKYK..',
        '.KVVVVKYVK..',
        'KVVVVKYVVVK.',
        'KVVVKYQVVVK.',
        '.KVKYQQQVK..',
        '.KKYKQQQKK..',
        'KYYKKQQKK...',
        '.KK..KK.....',
        '............'
      ]
    },
    kask: {
      id: 'kask',
      label: 'KASK',
      themeId: 'uzay',
      strength: 1,
      accent: '#00F0FF',
      rows: [
        '...KKKKKK...',
        '..KWWWWWWK..',
        '.KWHWWWWWWK.',
        '.KWKKKKKKWK.',
        'KWKCCCHCCKWK',
        'KWKCCCCCCKWK',
        'KWKCCUUUUWK.',
        'KWWKKKKKKWWK',
        '.KSSSSSSSSK.',
        '..KRRWWYYK..',
        '...KKKKKK...',
        '............'
      ]
    },

    // PİZZA
    dilim: {
      id: 'dilim',
      label: 'DİLİM',
      themeId: 'pizza',
      strength: 2,
      accent: '#FF3366',
      rows: [
        '.KKKKKKKKKK.',
        'KOOOOOOOOOOK',
        'KAAYYYYYYAAK',
        '.KYYRRYYYYK.',
        '.KYYRRYYYYK.',
        '..KYYYYRRK..',
        '..KYYYRRYK..',
        '...KYYYYK...',
        '...KYRRYK...',
        '....KYYK....',
        '.....KK.....',
        '............'
      ]
    },
    peynir: {
      id: 'peynir',
      label: 'PEYNİR',
      themeId: 'pizza',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '.......KK...',
        '.....KKYYK..',
        '...KKYYYYYK.',
        '.KKYYYOYYYYK',
        'KLLLLLLLLLLK',
        'KYYOOYYYYYYK',
        'KYYOOYYYOOYK',
        'KYYYYYYYOOYK',
        'KYYYYOYYYYYK',
        'KOOOOOOOOOOK',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    domates: {
      id: 'domates',
      label: 'DOMATES',
      themeId: 'pizza',
      strength: 1,
      accent: '#FF3366',
      rows: [
        '.....KK.....',
        '...KKGGKK...',
        '..KGGGGGGK..',
        '.KKRRRRRRKK.',
        'KRRHHRRRRRRK',
        'KRRHHRRRRRRK',
        'KRRRRRRRRRRK',
        'KRRRRRRRRERK',
        'KRRRRRRRREEK',
        '.KRRREEEEEK.',
        '..KKKKKKKK..',
        '............'
      ]
    },

    // KEDİ
    pati: {
      id: 'pati',
      label: 'PATİ',
      themeId: 'kedi',
      strength: 2,
      accent: '#FF85B3',
      rows: [
        '...KK..KK...',
        '..KPPKKPPK..',
        'KKKPPKKPPKKK',
        'KPPK.KK.KPPK',
        'KPPK....KPPK',
        '.KK.KKKK.KK.',
        '...KPPPPK...',
        '..KPPWWPPK..',
        '..KPPPPPPK..',
        '..KPPKKPPK..',
        '...KK..KK...',
        '............'
      ]
    },
    balik: {
      id: 'balik',
      label: 'BALIK',
      themeId: 'kedi',
      strength: 2,
      accent: '#00F0FF',
      rows: [
        '............',
        '.....KKKK...',
        '...KKCCCCKK.',
        'KKKCCCHCCCCK',
        'KCKCCKCCCCCK',
        'KCCKCCCCCCCK',
        'KCCKCCUUUCCK',
        'KCKCCUUUUCCK',
        'KKKUUUUUUCCK',
        '...KKUUUUUK.',
        '.....KKKK...',
        '............'
      ]
    },
    yumak: {
      id: 'yumak',
      label: 'YUMAK',
      themeId: 'kedi',
      strength: 1,
      accent: '#B366FF',
      rows: [
        '...KKKKKK...',
        '..KVVQVVVK..',
        '.KVVKVVQVVK.',
        'KVVKVVVVQVVK',
        'KVVVVVVQVVVK',
        'KVQQQQVVVVVK',
        'KVVVVVVQQVVK',
        '.KVQQVVVVVK.',
        '.KVVVVQVVVK.',
        '..KKKKKKKK..',
        '.......KVVKK',
        '.........KK.'
      ]
    },

    // LİMON
    meyve: {
      id: 'meyve',
      label: 'MEYVE',
      themeId: 'limon',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '......KKKK..',
        '.....KGGFGK.',
        '....KKGGGGK.',
        '..KKYYYYYKK.',
        '.KYYHYYYYYYK',
        'KYHHYYYYYYYK',
        'KYYYYYYYYYYK',
        'KYYYYYYYYYOK',
        '.KYYYYYYYOK.',
        '..KKYYYYOK..',
        '....KKKKK...',
        '............'
      ]
    },
    bardak: {
      id: 'bardak',
      label: 'BARDAK',
      themeId: 'limon',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '.......KKR..',
        '......KWRK..',
        '..KKKKKKKK..',
        '..KWWWRWWK..',
        '..KYYYYYYK..',
        '..KYYLYYYK..',
        '...KYYYYK...',
        '...KYYLYK...',
        '...KYYYYK...',
        '...KOOOOK...',
        '...KKKKKK...',
        '............'
      ]
    },
    buz: {
      id: 'buz',
      label: 'BUZ',
      themeId: 'limon',
      strength: 1,
      accent: '#00F0FF',
      rows: [
        '............',
        '..KKKKKKKK..',
        '.KCCCCCCCCK.',
        '.KCHHCCCCCK.',
        '.KCHCCCCCCK.',
        '.KCCCCHCCCK.',
        '.KCCCCCCCWK.',
        '.KCCUUUUCCK.',
        '.KCUUUUUCCK.',
        '..KKKKKKKK..',
        '............',
        '............'
      ]
    },

    // PLAJ
    gunes: {
      id: 'gunes',
      label: 'GÜNEŞ',
      themeId: 'plaj',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '.....YY.....',
        '..O..YY..O..',
        '...O.KK.O...',
        '...KYYYYK...',
        '..KYYHHYYK..',
        'YYKYYYYYYKYY',
        'YYKYYYYYYKYY',
        '..KYYOOYYK..',
        '...KYYYYK...',
        '...O.KK.O...',
        '..O..YY..O..',
        '.....YY.....'
      ]
    },
    palmiye: {
      id: 'palmiye',
      label: 'PALMİYE',
      themeId: 'plaj',
      strength: 2,
      accent: '#00FF9D',
      rows: [
        '..KKK..KKK..',
        '.KGGGKGGGGK.',
        'KGGFFKKFFGGK',
        'KFFK.BB.KFFK',
        '.KK..BB..KK.',
        '....KBBK....',
        '....KBAK....',
        '.....KBBK...',
        '.....KBAK...',
        '....KBBBBK..',
        '...KYYYYYYK.',
        '...KKKKKKKK.'
      ]
    },
    gozluk: {
      id: 'gozluk',
      label: 'GÖZLÜK',
      themeId: 'plaj',
      strength: 1,
      accent: '#00FF9D',
      rows: [
        '............',
        '............',
        '.KKKKKKKKKK.',
        'KRRRRRRRRRRK',
        'KRKNNKRKNNRK',
        'KRKWNKRKWNRK',
        'KRKNNKRKNNRK',
        'KRRKKRRKKRRK',
        '.KKKKKKKKKK.',
        '............',
        '............',
        '............'
      ]
    },

    // SİNEMA
    klaket: {
      id: 'klaket',
      label: 'KLAKET',
      themeId: 'sinema',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '.KKKKKKKKKK.',
        'KWWKKWWKKWWK',
        'KKWWKKWWKKWK',
        'KKKKKKKKKKKK',
        'KDDDDDDDDDDK',
        'KDDWWWWWWDDK',
        'KDDDDDDDDDDK',
        'KDDSSDDSSDDK',
        'KDDDDDDDDDDK',
        'KDDYYYYYYDDK',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    misir: {
      id: 'misir',
      label: 'MISIR',
      themeId: 'sinema',
      strength: 2,
      accent: '#FF3366',
      rows: [
        '...KK..KK...',
        '..KYYKKYYK..',
        '.KYYLLYYLLK.',
        '.KLLYYYYYYK.',
        '.KKKKKKKKKK.',
        '..KRRWWRRK..',
        '..KRRWWRRK..',
        '..KRREERRK..',
        '...KRRWRK...',
        '...KRRWRK...',
        '...KKKKKK...',
        '............'
      ]
    },
    bilet: {
      id: 'bilet',
      label: 'BİLET',
      themeId: 'sinema',
      strength: 1,
      accent: '#FFE600',
      rows: [
        '............',
        '.KKKKKKKKKK.',
        'KYYYYYYYYYYK',
        'KYKYYYYYYKYK',
        '.KKYYRRYYKK.',
        '.KKYRRRRYKK.',
        'KYKYYRRYYKYK',
        'KYYYYYYYYYYK',
        'KOOOOOOOOOOK',
        '.KKKKKKKKKK.',
        '............',
        '............'
      ]
    },

    // KORSAN
    sandik: {
      id: 'sandik',
      label: 'SANDIK',
      themeId: 'korsan',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '............',
        '..KKKKKKKK..',
        '.KBBBBBBBBK.',
        'KBBYYYYYYBBK',
        'KBBBBBBBBBBK',
        'KKKKKKKKKKKK',
        'KBBYYKKYYBBK',
        'KBBYYKKYYBBK',
        'KBBYYYYYYBBK',
        'KMMBBBBBBMMK',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    kanca: {
      id: 'kanca',
      label: 'KANCA',
      themeId: 'korsan',
      strength: 2,
      accent: '#9CA7C9',
      rows: [
        '.....KKKK...',
        '....KSSSSK..',
        '...KSWWSSSK.',
        '...KSK..KSK.',
        '........KSK.',
        '.......KSSK.',
        '......KSSK..',
        '.....KSSK...',
        '....KBBBBK..',
        '...KBBMMBBK.',
        '...KKKKKKKK.',
        '............'
      ]
    },
    bayrak: {
      id: 'bayrak',
      label: 'BAYRAK',
      themeId: 'korsan',
      strength: 1,
      accent: '#F4F6FF',
      rows: [
        '.KK.........',
        '.KBKKKKKKKK.',
        '.KBKDDDDDDK.',
        '.KBKDDWWDDK.',
        '.KBKDWKKWDK.',
        '.KBKDWWWWDK.',
        '.KBKDDWWDDK.',
        '.KBKDDDDDDK.',
        '.KBKKKKKKKK.',
        '.KBK........',
        '.KBK........',
        '.KK.........'
      ]
    },

    // MÜZİK
    nota: {
      id: 'nota',
      label: 'NOTA',
      themeId: 'muzik',
      strength: 2,
      accent: '#B366FF',
      rows: [
        '.....KKKKKK.',
        '....KVVVVVVK',
        '....KVVQQVVK',
        '....KVK..KVK',
        '....KVK..KVK',
        '....KVK..KVK',
        '..KKKVK.KKVK',
        '.KVVVVK.KVVK',
        '.KVHVVK.KVVK',
        '..KKKK...KK.',
        '............',
        '............'
      ]
    },
    gitar: {
      id: 'gitar',
      label: 'GİTAR',
      themeId: 'muzik',
      strength: 2,
      accent: '#FF9933',
      rows: [
        '........KKK.',
        '.......KBBK.',
        '......KBBK..',
        '.....KBBK...',
        '...KKKBBK...',
        '..KOOOKK....',
        '.KOLLOOOK...',
        '.KOOOKOOOK..',
        '.KOOOKOOOK..',
        '..KOOOOOK...',
        '...KKKKK....',
        '............'
      ]
    },
    kulaklik: {
      id: 'kulaklik',
      label: 'KULAKLIK',
      themeId: 'muzik',
      strength: 1,
      accent: '#00F0FF',
      rows: [
        '...KKKKKK...',
        '..KCCCCCCK..',
        '.KCKKKKKKCK.',
        '.KCK....KCK.',
        'KKCK....KCKK',
        'KRCK....KCRK',
        'KRCK....KCRK',
        'KRRK....KRRK',
        'KRRK....KRRK',
        '.KK......KK.',
        '............',
        '............'
      ]
    },

    // ORMAN
    agac: {
      id: 'agac',
      label: 'AĞAÇ',
      themeId: 'orman',
      strength: 2,
      accent: '#00FF9D',
      rows: [
        '....KKKK....',
        '...KGGGGK...',
        '..KGGFFGGK..',
        '.KGGGGGGGGK.',
        'KGGFFGGFFGGK',
        'KGGGGGGGGGGK',
        '.KKFFFFFFKK.',
        '....KBBK....',
        '....KBMK....',
        '....KBBK....',
        '...KBBBBK...',
        '...KKKKKK...'
      ]
    },
    mantar: {
      id: 'mantar',
      label: 'MANTAR',
      themeId: 'orman',
      strength: 2,
      accent: '#FF3366',
      rows: [
        '...KKKKKK...',
        '..KRRRRRRK..',
        '.KRWWWRRRRK.',
        'KRWWWRRRWWRK',
        'KRRRRRRRWWRK',
        'KRRRRRRRRRRK',
        '.KKKKKKKKKK.',
        '...KWWWWK...',
        '...KWWSSK...',
        '...KWWWWK...',
        '...KKKKKK...',
        '............'
      ]
    },
    yaprak: {
      id: 'yaprak',
      label: 'YAPRAK',
      themeId: 'orman',
      strength: 1,
      accent: '#00FF9D',
      rows: [
        '......KKKK..',
        '....KKGGGGK.',
        '...KGGHGGGFK',
        '..KGGGGGGFFK',
        '.KGGGFFGGFFK',
        '.KGGFFGGFFK.',
        '.KGGFFGFFK..',
        '..KGGFFFK...',
        '..KKFKKK....',
        '.KFFK.......',
        '.KKK........',
        '............'
      ]
    },

    // FUTBOL
    top: {
      id: 'top',
      label: 'TOP',
      themeId: 'futbol',
      strength: 2,
      accent: '#F4F6FF',
      rows: [
        '...KKKKKK...',
        '..KWWKKWWK..',
        '.KWWKKKKWWK.',
        'KWWWWKKWWWWK',
        'KKWWWWWWWWKK',
        'KWWKKWWKKWWK',
        'KWWKKWWKKWWK',
        'KKWWWWWWWWKK',
        'KWWWWKKWWWWK',
        '.KSSKKKKSSK.',
        '..KSSKKSSK..',
        '...KKKKKK...'
      ]
    },
    kale: {
      id: 'kale',
      label: 'KALE',
      themeId: 'futbol',
      strength: 2,
      accent: '#00FF9D',
      rows: [
        '............',
        '.KKKKKKKKKK.',
        'KWWWWWWWWWWK',
        'KWKCSCSCSKWK',
        'KWKSCSCSCKWK',
        'KWKCSCSCSKWK',
        'KWKSCSCSCKWK',
        'KWKCSCSCSKWK',
        'KWK......KWK',
        'KGK......KGK',
        '.KK......KK.',
        '............'
      ]
    },
    duduk: {
      id: 'duduk',
      label: 'DÜDÜK',
      themeId: 'futbol',
      strength: 1,
      accent: '#FFE600',
      rows: [
        '............',
        '.....KKKKK..',
        '....KSSSSSK.',
        '.KKKKSSWWSSK',
        'KYYYYSSSSSSK',
        'KYYKKSSSSSSK',
        '.KKKKSSSSSK.',
        '....KSSSSK..',
        '.....KKKK...',
        '............',
        '............',
        '............'
      ]
    },

    // SİBER
    cip: {
      id: 'cip',
      label: 'ÇİP',
      themeId: 'siber',
      strength: 2,
      accent: '#00F0FF',
      rows: [
        '...K.K.K.K..',
        '..KKKKKKKK..',
        '.KDDDDDDDDK.',
        'KKDCCCCCCDK.',
        '.KDCCKKCCDK.',
        'KKDCCKKCCDK.',
        '.KDCCHHCCDK.',
        'KKDCCCCCCDK.',
        '.KDDDDDDDDK.',
        '..KKKKKKKK..',
        '...K.K.K.K..',
        '............'
      ]
    },
    ekran: {
      id: 'ekran',
      label: 'EKRAN',
      themeId: 'siber',
      strength: 2,
      accent: '#00FF9D',
      rows: [
        '.KKKKKKKKKK.',
        'KDDDDDDDDDDK',
        'KDKGGGGGGKDK',
        'KDKGKKKKGKDK',
        'KDKGKGKGGKDK',
        'KDKGGGGGGKDK',
        'KDKGGGGGGKDK',
        'KDDDDDDDDDDK',
        '.KKKKKKKKKK.',
        '....KDDK....',
        '..KKKKKKKK..',
        '............'
      ]
    },
    kilit: {
      id: 'kilit',
      label: 'KİLİT',
      themeId: 'siber',
      strength: 1,
      accent: '#FFE600',
      rows: [
        '...KKKKKK...',
        '..KSSSSSSK..',
        '..KSKKKKSK..',
        '..KSK..KSK..',
        '.KKKKKKKKKK.',
        '.KYYYYYYYYK.',
        '.KYYYKKYYYK.',
        '.KYYYKKYYYK.',
        '.KYYYYYYYYK.',
        '.KOOOOOOOOK.',
        '.KKKKKKKKKK.',
        '............'
      ]
    },

    // MUTFAK
    tava: {
      id: 'tava',
      label: 'TAVA',
      themeId: 'mutfak',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '............',
        '...KKKKKK...',
        '..KDDDDDDK..',
        '.KDDWWWWDDK.',
        '.KDWWYYWWDK.',
        '.KDWWYYWWDK.',
        '.KDDWWWWDDK.',
        '..KDDDDDDK..',
        '...KKKKKK...',
        '.....KBBK...',
        '.....KBBK...',
        '......KK....'
      ]
    },
    sef_sapka: {
      id: 'sef_sapka',
      label: 'ŞEF ŞAPKA',
      themeId: 'mutfak',
      strength: 2,
      accent: '#F4F6FF',
      rows: [
        '..KK.KK.KK..',
        '.KWWKWWKWWK.',
        'KWWWWWWWWWWK',
        'KWHWWWWWWWWK',
        'KWWWWWWWWWWK',
        '.KWWSSSSWWK.',
        '..KWWWWWWK..',
        '..KWWWWWWK..',
        '..KRRWWWRK..',
        '..KKKKKKKK..',
        '............',
        '............'
      ]
    },
    bicak: {
      id: 'bicak',
      label: 'BIÇAK',
      themeId: 'mutfak',
      strength: 1,
      accent: '#9CA7C9',
      rows: [
        '........KK..',
        '.......KWWK.',
        '......KWWSSK',
        '.....KWWSSK.',
        '....KWWSSK..',
        '...KWWSSK...',
        '..KWWSSK....',
        '..KKSSK.....',
        '..KBBK......',
        '.KBBK.......',
        '.KKK........',
        '............'
      ]
    },

    // DAĞ KAMPI
    cadir: {
      id: 'cadir',
      label: 'ÇADIR',
      themeId: 'dag_kampi',
      strength: 2,
      accent: '#00FF9D',
      rows: [
        '.....KK.....',
        '....KGGK....',
        '...KGGGGK...',
        '..KGGFFGGK..',
        '..KGGKKGGK..',
        '.KGGKDDKGGK.',
        '.KGGKDDKGGK.',
        'KGGGKDDKGGGK',
        'KGGGKDDKGGGK',
        'KKKKKKKKKKKK',
        '.BBBBBBBBBB.',
        '............'
      ]
    },
    ates: {
      id: 'ates',
      label: 'ATEŞ',
      themeId: 'dag_kampi',
      strength: 2,
      accent: '#FF9933',
      rows: [
        '.....KK.....',
        '....KRRK....',
        '...KRORK....',
        '..KRROORK...',
        '..KROYYOK...',
        '.KROYYYYOK..',
        '.KROYLRYOK..',
        '..KOOYYOK...',
        '.KKBKKKKBKK.',
        'KBBBBMMBBBBK',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    canta: {
      id: 'canta',
      label: 'ÇANTA',
      themeId: 'dag_kampi',
      strength: 1,
      accent: '#00F0FF',
      rows: [
        '...KKKKKK...',
        '..KUKKKKUK..',
        '..KKKKKKKK..',
        '.KUUUUUUUUK.',
        '.KUCCCCCCUK.',
        '.KUUUUUUUUK.',
        '.KUKYYYYKUK.',
        '.KUKYOOYKUK.',
        '.KUKKKKKKUK.',
        '.KUUUUUUUUK.',
        '..KKKKKKKK..',
        '............'
      ]
    },

    // LABORATUVAR
    tup: {
      id: 'tup',
      label: 'TÜP',
      themeId: 'laboratuvar',
      strength: 2,
      accent: '#00FF9D',
      rows: [
        '...KKKKKK...',
        '...KWWWWK...',
        '....KWWK....',
        '....KWWK....',
        '...KWWWWK...',
        '..KWWGGWWK..',
        '.KWWGGGGWWK.',
        '.KWGHHGGGWK.',
        '.KGGGGGGGGK.',
        '.KGGFFFFGGK.',
        '..KKKKKKKK..',
        '............'
      ]
    },
    mikroskop: {
      id: 'mikroskop',
      label: 'MİKROSKOP',
      themeId: 'laboratuvar',
      strength: 2,
      accent: '#00F0FF',
      rows: [
        '.....KKK....',
        '....KWWWK...',
        '....KWCCK...',
        '.....KWWK...',
        '....KWWWWK..',
        '...KWWKWWK..',
        '...KWK.KK...',
        '..KWWK......',
        '..KWWKKKKK..',
        '.KDDDDDDDDK.',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    atom: {
      id: 'atom',
      label: 'ATOM',
      themeId: 'laboratuvar',
      strength: 1,
      accent: '#B366FF',
      rows: [
        '....KKKK....',
        '..KKCCCCKK..',
        '.KC.K..K.CK.',
        '.K..KVVKK.K.',
        'KC.KVVVVK.CK',
        'K..KVYYVK..K',
        'K..KVYYVK..K',
        'KC.KVVVVK.CK',
        '.K.KKVVK..K.',
        '.KC.K..K.CK.',
        '..KKCCCCKK..',
        '....KKKK....'
      ]
    },

    // HASTANE
    saglik: {
      id: 'saglik',
      label: 'SAĞLIK',
      themeId: 'hastane',
      strength: 2,
      accent: '#FF3366',
      rows: [
        '...KKKKKK...',
        '...KWKKWK...',
        '.KKKKKKKKKK.',
        'KWWWWWWWWWWK',
        'KWWWWRRWWWWK',
        'KWWWRRRRWWWK',
        'KWWWRRRRWWWK',
        'KWWWWRRWWWWK',
        'KWWWWWWWWWWK',
        'KSSSSSSSSSSK',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    hap: {
      id: 'hap',
      label: 'HAP',
      themeId: 'hastane',
      strength: 2,
      accent: '#FFE600',
      rows: [
        '............',
        '......KKKK..',
        '.....KRRRRK.',
        '....KRRHHRRK',
        '...KRRRRRRK.',
        '..KYYYYRRK..',
        '.KYYLLYYK...',
        '.KYYYYYK....',
        '.KYYYYK.....',
        '..KKKK......',
        '............',
        '............'
      ]
    },
    siringa: {
      id: 'siringa',
      label: 'ŞIRINGA',
      themeId: 'hastane',
      strength: 1,
      accent: '#00F0FF',
      rows: [
        '.........KK.',
        '........KSSK',
        '......KKSSK.',
        '.....KWWKK..',
        '....KWWCCK..',
        '...KWWCCK...',
        '..KWWCCK....',
        '.KKWCKK.....',
        '.KSSK.......',
        'KSSK........',
        '.KK.........',
        '............'
      ]
    }
  };

  // Decorative 12x12 pixel Spy Mole icon
  var SPRITE_MOLE = [
    '...KKKKKK...',
    '..KRRRRRRK..',
    '.KKKKKKKKKK.',
    '..KBBBBBBK..',
    '.KBBKKKKBBK.',
    '.KBKCNNCKBK.',
    '.KBBKKKKBBK.',
    '.KBBPPPPBBK.',
    '..KBBBBBBK..',
    '.KKDDDDDDKK.',
    'KDDDDYYDDDDK',
    'KKKKKKKKKKKK'
  ];

  // Decorative 10x8 pixel Secret Eye icon
  var SPRITE_EYE = [
    '..KKKKKK..',
    '.KWWWWWWK.',
    'KWWCCCCWWK',
    'KWCCKKCCWK',
    'KWCCKKCCWK',
    'KWWCCCCWWK',
    '.KWWWWWWK.',
    '..KKKKKK..'
  ];

  // 16 Secret Meeting Themes x 4 unique Turkish words = 64 secret words
  var THEMES = [
    { id: 'kahve', name: 'KAHVE', words: ['ESPRESSO', 'LATTE', 'TÜRK KAHVESİ', 'TERMOS'], accent: '#FF9933', icons: ['fincan', 'cekirdek', 'corek'] },
    { id: 'uzay', name: 'UZAY', words: ['ROKET', 'ASTRONOT', 'KARA DELİK', 'UYDU'], accent: '#00F0FF', icons: ['mekik', 'gezegen', 'kask'] },
    { id: 'pizza', name: 'PİZZA', words: ['MARGARİTA', 'TAŞ FIRIN', 'PEPPERONİ', 'KURYE'], accent: '#FF3366', icons: ['dilim', 'peynir', 'domates'] },
    { id: 'kedi', name: 'KEDİ', words: ['TEKİR', 'MAMA KABI', 'TIRMALAMA', 'MİRLAMA'], accent: '#B366FF', icons: ['pati', 'balik', 'yumak'] },
    { id: 'limon', name: 'LİMON', words: ['LİMONATA', 'EKŞİ SOS', 'NARENCİYE', 'C VİTAMİNİ'], accent: '#FFE600', icons: ['meyve', 'bardak', 'buz'] },
    { id: 'plaj', name: 'PLAJ', words: ['ŞEZLONG', 'DALGA', 'KUM KALESİ', 'GÜNEŞ KREMİ'], accent: '#00FF9D', icons: ['gunes', 'palmiye', 'gozluk'] },
    { id: 'sinema', name: 'SİNEMA', words: ['PATLAMIŞ MISIR', 'YÖNETMEN', 'BEYAZ PERDE', 'FRAGMAN'], accent: '#FF3366', icons: ['klaket', 'misir', 'bilet'] },
    { id: 'korsan', name: 'KORSAN', words: ['HAZİNE', 'KAPTAN', 'KORSAN GEMİSİ', 'GÖZ BANDI'], accent: '#FF9933', icons: ['sandik', 'kanca', 'bayrak'] },
    { id: 'muzik', name: 'MÜZİK', words: ['ELEKTRO GİTAR', 'KONSER', 'MELODİ', 'RİTİM'], accent: '#B366FF', icons: ['nota', 'gitar', 'kulaklik'] },
    { id: 'orman', name: 'ORMAN', words: ['AĞAÇ EV', 'PATİKA', 'ŞELALE', 'VAHŞİ DOĞA'], accent: '#00FF9D', icons: ['agac', 'mantar', 'yaprak'] },
    { id: 'futbol', name: 'FUTBOL', words: ['PENALTI', 'STADYUM', 'OFSAYT', 'ŞAMPİYON'], accent: '#00FF9D', icons: ['top', 'kale', 'duduk'] },
    { id: 'siber', name: 'SİBER', words: ['YAPAY ZEKA', 'HACKER', 'ŞİFRELEME', 'ROBOT'], accent: '#00F0FF', icons: ['cip', 'ekran', 'kilit'] },
    { id: 'mutfak', name: 'MUTFAK', words: ['BAŞ AŞÇI', 'BAHARAT', 'ÇORBA', 'TARİF'], accent: '#FF9933', icons: ['tava', 'sef_sapka', 'bicak'] },
    { id: 'dag_kampi', name: 'DAĞ KAMPI', words: ['KAMP ATEŞİ', 'ZİRVE', 'UYKU TULUMU', 'MATARA'], accent: '#FF9933', icons: ['cadir', 'ates', 'canta'] },
    { id: 'laboratuvar', name: 'LABORATUVAR', words: ['DENEY TÜPÜ', 'FORMÜL', 'KİMYAGER', 'MOLEKÜL'], accent: '#00FF9D', icons: ['tup', 'mikroskop', 'atom'] },
    { id: 'hastane', name: 'HASTANE', words: ['ACİL SERVİS', 'CERRAH', 'REÇETE', 'AMBULANS'], accent: '#FF3366', icons: ['saglik', 'hap', 'siringa'] }
  ];

  function getThemeById(tid) {
    for (var i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === tid) return THEMES[i];
    }
    return THEMES[0];
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function pointInRect(px, py, rx, ry, rw, rh) {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var ix = Math.round(x);
    var iy = Math.round(y);
    var iw = Math.round(w);
    var ih = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(ix + 3, iy + 3, iw, ih);
    }
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(ix, iy, iw, ih);
    if (border) {
      ctx.fillStyle = border;
      ctx.fillRect(ix, iy, iw, 3);
      ctx.fillRect(ix, iy + ih - 3, iw, 3);
      ctx.fillRect(ix, iy, 3, ih);
      ctx.fillRect(ix + iw - 3, iy, 3, ih);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px "Courier New", monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    var tx = Math.round(x);
    var ty = Math.round(y);
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), tx - 1, ty);
      ctx.fillText(String(text), tx + 1, ty);
      ctx.fillText(String(text), tx, ty - 1);
      ctx.fillText(String(text), tx, ty + 1);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), tx, ty);
    ctx.restore();
  }

  function drawSprite(ctx, rows, x, y, scale) {
    if (!rows || !rows.length) return;
    var s = Math.max(1, Math.round(scale));
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = PAL[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function shuffleArray(arr, rng) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function createGame(api) {
    var players = api.players || [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    // Public game state (synced to all players; NEVER holds secret mole/word during clue/vote!)
    var state = {
      started: false,
      ended: false,
      round: 1,
      phase: 'waiting', // 'waiting' | 'clue' | 'vote' | 'reveal'
      phaseTimer: 0,
      phaseDuration: CLUE_DURATION,
      iconOptions: [], // [{ id, label }]
      clueSubmittedIds: {}, // playerId -> true (during clue phase)
      clues: {}, // playerId -> iconId (populated publicly in vote & reveal phases)
      votedIds: {}, // playerId -> true (during vote phase)
      reveal: null, // populated ONLY in reveal phase: { moleId, secretWord, themeId, relatedIds, moleCaught, votes, voteCounts, scoreDeltas }
      animTime: 0,
      phaseFlash: 0,
      secretFlash: 0,
      lastTickSec: -1,
      hoverCardIdx: -1,
      localClueChoice: null,
      localVoteChoice: null
    };

    // Private screen state for the local player ONLY (updated via onPrivateData)
    var localSecret = null; // { round, isMole, secretWord, themeId, iconOptions }

    // Host-only confidential state (NEVER broadcast until reveal!)
    var hostSecret = {
      usedThemeIds: [],
      usedWords: [],
      lastMoleId: null,
      moleId: null,
      theme: null,
      secretWord: null,
      relatedIds: [],
      distractorIds: [],
      clues: {}, // playerId -> iconId (live during clue phase on Host)
      clueOrder: [], // order of playerIds who submitted
      votes: {}, // voterId -> targetId (live during vote phase on Host)
      botClueTimers: {}, // botId -> seconds remaining until pick
      botVoteTimers: {}, // botId -> seconds remaining until vote
      fastAdvanceArmed: false
    };

    function getPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getPlayerIndex(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return i;
      }
      return -1;
    }

    function getPlayerColor(p, idx) {
      return (p && p.color) || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
    }

    function getIconCardRect(idx) {
      var col = idx % 3;
      var row = Math.floor(idx / 3);
      return {
        x: ICON_GRID_X + col * (ICON_CARD_W + ICON_GAP_X),
        y: ICON_GRID_Y + row * (ICON_CARD_H + ICON_GAP_Y),
        w: ICON_CARD_W,
        h: ICON_CARD_H
      };
    }

    function getVoteCardRect(idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      return {
        x: VOTE_GRID_X + col * (VOTE_CARD_W + VOTE_GAP_X),
        y: VOTE_GRID_Y + row * (VOTE_CARD_H + VOTE_GAP_Y),
        w: VOTE_CARD_W,
        h: VOTE_CARD_H
      };
    }

    function countKeys(obj) {
      var n = 0;
      for (var k in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k]) n++;
      }
      return n;
    }

    function broadcastPublicState() {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      var publicPayload = {
        round: state.round,
        phase: state.phase,
        phaseTimer: Number(state.phaseTimer.toFixed(2)),
        phaseDuration: state.phaseDuration,
        iconOptions: state.iconOptions,
        clueSubmittedIds: state.clueSubmittedIds,
        clues: state.phase === 'clue' ? {} : state.clues,
        votedIds: state.votedIds,
        reveal: state.phase === 'reveal' ? state.reveal : null
      };
      api.broadcastPublic(publicPayload);
    }

    // Host: generate round secrets and distribute individually via api.sendPrivate
    function hostStartRound(roundNum) {
      if (!isHost) return;

      var roundIndex = roundNum - 1;
      state.round = roundNum;
      if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundIndex + 1, TOTAL_ROUNDS);
      state.phase = 'clue';
      state.phaseDuration = CLUE_DURATION;
      state.phaseTimer = CLUE_DURATION;
      state.clueSubmittedIds = {};
      state.clues = {};
      state.votedIds = {};
      state.reveal = null;
      state.phaseFlash = 1.0;
      state.lastTickSec = -1;
      state.localClueChoice = null;
      state.localVoteChoice = null;

      hostSecret.clues = {};
      hostSecret.clueOrder = [];
      hostSecret.votes = {};
      hostSecret.botClueTimers = {};
      hostSecret.botVoteTimers = {};
      hostSecret.fastAdvanceArmed = false;

      // Pick a theme not used yet across rounds of this match
      var availThemes = [];
      for (var t = 0; t < THEMES.length; t++) {
        if (hostSecret.usedThemeIds.indexOf(THEMES[t].id) < 0) {
          availThemes.push(THEMES[t]);
        }
      }
      if (!availThemes.length) availThemes = THEMES.slice();
      var chosenTheme = availThemes[Math.floor(rng() * availThemes.length)];
      hostSecret.usedThemeIds.push(chosenTheme.id);
      hostSecret.theme = chosenTheme;

      // Pick a fresh secret word from the chosen theme's word pool
      var availWords = [];
      for (var w = 0; w < chosenTheme.words.length; w++) {
        if (hostSecret.usedWords.indexOf(chosenTheme.words[w]) < 0) {
          availWords.push(chosenTheme.words[w]);
        }
      }
      if (!availWords.length) availWords = chosenTheme.words.slice();
      var chosenWord = availWords[Math.floor(rng() * availWords.length)];
      hostSecret.usedWords.push(chosenWord);
      hostSecret.secretWord = chosenWord;

      // Pick Mole randomly (prefer different player from previous round)
      var moleCandidates = [];
      for (var p = 0; p < players.length; p++) {
        if (players.length <= 1 || players[p].id !== hostSecret.lastMoleId) {
          moleCandidates.push(players[p]);
        }
      }
      if (!moleCandidates.length) moleCandidates = players.slice();
      var chosenMole = moleCandidates[Math.floor(rng() * moleCandidates.length)];
      hostSecret.moleId = chosenMole ? chosenMole.id : null;
      hostSecret.lastMoleId = hostSecret.moleId;

      // Build 6 icon options: 3 related to chosenTheme + 3 distractors (2 from a decoy theme + 1 from a 3rd theme)
      var otherThemes = [];
      for (var k = 0; k < THEMES.length; k++) {
        if (THEMES[k].id !== chosenTheme.id) otherThemes.push(THEMES[k]);
      }
      otherThemes = shuffleArray(otherThemes, rng);
      var decoyThemeA = otherThemes[0];
      var decoyThemeB = otherThemes[1];

      var relatedIds = chosenTheme.icons.slice();
      var decoyA = shuffleArray(decoyThemeA.icons, rng).slice(0, 2);
      var decoyB = shuffleArray(decoyThemeB.icons, rng).slice(0, 1);
      var distractorIds = decoyA.concat(decoyB);

      hostSecret.relatedIds = relatedIds.slice();
      hostSecret.distractorIds = distractorIds.slice();

      var allIds = shuffleArray(relatedIds.concat(distractorIds), rng);
      var publicIconOptions = [];
      for (var m = 0; m < allIds.length; m++) {
        var ic = ICONS[allIds[m]];
        publicIconOptions.push({
          id: ic.id,
          label: ic.label
        });
      }
      state.iconOptions = publicIconOptions;

      // Schedule bot thinking delays for Phase 1
      for (var b = 0; b < players.length; b++) {
        var bp = players[b];
        if (!bp.isBot) continue;
        var isBotMole = bp.id === hostSecret.moleId;
        var diff = bp.difficulty || 'normal';
        if (isBotMole) {
          // Mole bots wait slightly longer so they can observe/mimic early picks
          if (diff === 'hard') {
            hostSecret.botClueTimers[bp.id] = 3.2 + rng() * 2.1;
          } else if (diff === 'normal') {
            hostSecret.botClueTimers[bp.id] = 2.5 + rng() * 2.4;
          } else {
            hostSecret.botClueTimers[bp.id] = 1.9 + rng() * 2.5;
          }
        } else {
          if (diff === 'hard') {
            hostSecret.botClueTimers[bp.id] = 1.1 + rng() * 1.6;
          } else if (diff === 'normal') {
            hostSecret.botClueTimers[bp.id] = 1.5 + rng() * 2.2;
          } else {
            hostSecret.botClueTimers[bp.id] = 1.8 + rng() * 2.8;
          }
        }
      }

      // Send INDIVIDUAL private payloads (NEVER leak other players' roles or secret word to Mole!)
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var plIsMole = pl.id === hostSecret.moleId;
        var privatePayload = {
          round: roundNum,
          isMole: plIsMole,
          secretWord: plIsMole ? '??? (KÖSTEBEK)' : hostSecret.secretWord,
          themeId: plIsMole ? null : chosenTheme.id,
          iconOptions: publicIconOptions
        };
        if (typeof api.sendPrivate === 'function') {
          api.sendPrivate(pl.id, privatePayload);
        }
      }

      broadcastPublicState();
    }

    // Smart Bot Decision Logic — Phase 1 (Clue Selection)
    function hostPickBotClue(bot) {
      var diff = bot.difficulty || 'normal';
      var isBotMole = bot.id === hostSecret.moleId;
      var related = hostSecret.relatedIds;
      var distractors = hostSecret.distractorIds;
      var allOpts = state.iconOptions;

      // Count already chosen icons to create natural variety
      var usedCounts = {};
      for (var pid in hostSecret.clues) {
        if (Object.prototype.hasOwnProperty.call(hostSecret.clues, pid)) {
          var cid = hostSecret.clues[pid];
          usedCounts[cid] = (usedCounts[cid] || 0) + 1;
        }
      }

      if (!isBotMole) {
        // Normal bots know the secret word and pick among its 3 related icons
        var strongIds = [];
        var weakIds = [];
        for (var r = 0; r < related.length; r++) {
          var iconObj = ICONS[related[r]];
          if (iconObj && iconObj.strength >= 2) strongIds.push(related[r]);
          else weakIds.push(related[r]);
        }

        if (diff === 'easy') {
          // Easy bot: 25% chance to pick a weak/questionable relation
          if (rng() < 0.25) {
            if (rng() < 0.55 && weakIds.length) {
              return weakIds[Math.floor(rng() * weakIds.length)];
            }
            if (distractors.length) {
              return distractors[Math.floor(rng() * distractors.length)];
            }
          }
          return related[Math.floor(rng() * related.length)];
        }

        if (diff === 'normal') {
          // Prefer unused related icon for clarity
          var unusedRel = [];
          for (var u = 0; u < related.length; u++) {
            if (!usedCounts[related[u]]) unusedRel.push(related[u]);
          }
          var poolN = unusedRel.length ? unusedRel : related;
          return poolN[Math.floor(rng() * poolN.length)];
        }

        // Hard normal bot: prefers strong related icons not yet heavily duplicated
        var unusedStrong = [];
        for (var s = 0; s < strongIds.length; s++) {
          if (!usedCounts[strongIds[s]]) unusedStrong.push(strongIds[s]);
        }
        if (unusedStrong.length) {
          return unusedStrong[Math.floor(rng() * unusedStrong.length)];
        }
        return related[Math.floor(rng() * related.length)];
      }

      // Mole bot: mimics already-picked icons or majority theme pool without reading secretWord directly
      var firstSubmittedIconId = hostSecret.clueOrder.length ? hostSecret.clues[hostSecret.clueOrder[0]] : null;
      var firstThemeId = firstSubmittedIconId && ICONS[firstSubmittedIconId] ? ICONS[firstSubmittedIconId].themeId : null;

      // Build theme clusters visible on the board
      var clusterMap = {};
      for (var o = 0; o < allOpts.length; o++) {
        var optIc = ICONS[allOpts[o].id];
        if (!optIc) continue;
        if (!clusterMap[optIc.themeId]) clusterMap[optIc.themeId] = [];
        clusterMap[optIc.themeId].push(optIc.id);
      }

      // Find largest cluster & second largest cluster on board
      var clusterList = [];
      for (var tid in clusterMap) {
        if (Object.prototype.hasOwnProperty.call(clusterMap, tid)) {
          clusterList.push({ themeId: tid, ids: clusterMap[tid] });
        }
      }
      clusterList.sort(function (a, b) { return b.ids.length - a.ids.length; });

      if (diff === 'hard') {
        // Hard mole bot specifically matches the theme of the first icon picked by others!
        if (firstThemeId && clusterMap[firstThemeId] && clusterMap[firstThemeId].length) {
          var matching = clusterMap[firstThemeId];
          var diffFromFirst = [];
          for (var f = 0; f < matching.length; f++) {
            if (matching[f] !== firstSubmittedIconId) diffFromFirst.push(matching[f]);
          }
          var pickPool = diffFromFirst.length ? diffFromFirst : matching;
          return pickPool[Math.floor(rng() * pickPool.length)];
        }
        // Fallback if hard mole picks first: 80% mimics largest cluster
        if (clusterList.length && rng() < 0.8) {
          var topCluster = clusterList[0].ids;
          return topCluster[Math.floor(rng() * topCluster.length)];
        }
      } else if (diff === 'normal') {
        // Normal mole bot mimics majority tendency ~55% of the time
        if (firstThemeId && clusterMap[firstThemeId] && rng() < 0.55) {
          var normMatch = clusterMap[firstThemeId];
          return normMatch[Math.floor(rng() * normMatch.length)];
        }
        if (clusterList.length >= 2) {
          var chosenC = rng() < 0.55 ? clusterList[0].ids : clusterList[1].ids;
          return chosenC[Math.floor(rng() * chosenC.length)];
        }
      } else {
        // Easy mole bot: occasionally blends in (~35%), otherwise picks a distractor
        if (clusterList.length && rng() < 0.35) {
          var easyC = clusterList[0].ids;
          return easyC[Math.floor(rng() * easyC.length)];
        }
        if (distractors.length) {
          return distractors[Math.floor(rng() * distractors.length)];
        }
      }

      return allOpts[Math.floor(rng() * allOpts.length)].id;
    }

    // Smart Bot Decision Logic — Phase 2 (Voting via Suspicion Score)
    function hostPickBotVote(bot) {
      var diff = bot.difficulty || 'normal';
      var isBotMole = bot.id === hostSecret.moleId;
      var related = hostSecret.relatedIds;

      // Tally theme frequencies across all submitted clues on the table
      var themeFreq = {};
      for (var i = 0; i < players.length; i++) {
        var cid = hostSecret.clues[players[i].id];
        var ic = cid ? ICONS[cid] : null;
        if (ic) {
          themeFreq[ic.themeId] = (themeFreq[ic.themeId] || 0) + 1;
        }
      }

      var bestTarget = null;
      var bestScore = -9999;

      for (var c = 0; c < players.length; c++) {
        var cand = players[c];
        if (cand.id === bot.id) continue; // NEVER vote for self

        var candIconId = hostSecret.clues[cand.id];
        var candIcon = candIconId ? ICONS[candIconId] : null;
        var suspicion = 0;

        if (!isBotMole) {
          // Normal bot analyzes relevance against secret word + table outlier status
          var isRelated = candIconId && related.indexOf(candIconId) >= 0;
          if (!isRelated) {
            suspicion += diff === 'hard' ? 88 : (diff === 'normal' ? 68 : 44);
          } else if (candIcon && candIcon.strength === 1) {
            suspicion += diff === 'hard' ? 14 : 18;
          } else {
            suspicion += 4;
          }

          // Outlier penalty: theme picked by only 1 player on the table
          if (candIcon && (themeFreq[candIcon.themeId] || 0) <= 1) {
            suspicion += diff === 'hard' ? 32 : (diff === 'normal' ? 22 : 12);
          }

          // Hesitation bonus for hard bots: last player to lock clue looks slightly suspicious
          if (diff === 'hard' && hostSecret.clueOrder.length && hostSecret.clueOrder[hostSecret.clueOrder.length - 1] === cand.id) {
            suspicion += 10;
          }

          var noiseScale = diff === 'hard' ? 12 : (diff === 'normal' ? 26 : 52);
          suspicion += rng() * noiseScale;
        } else {
          // Mole bot deflects blame onto whoever looks most outlier-like among innocents
          if (candIcon) {
            var freq = themeFreq[candIcon.themeId] || 0;
            suspicion += (4 - freq) * 22;
            if (candIcon.strength === 1) suspicion += 18;
          }
          suspicion += rng() * (diff === 'hard' ? 16 : 36);
        }

        if (suspicion > bestScore) {
          bestScore = suspicion;
          bestTarget = cand.id;
        }
      }

      return bestTarget;
    }

    function hostRecordClue(playerId, iconId) {
      if (!isHost || state.phase !== 'clue') return;
      if (hostSecret.clues[playerId]) return;
      // Validate iconId exists in current round options
      var valid = false;
      for (var i = 0; i < state.iconOptions.length; i++) {
        if (state.iconOptions[i].id === iconId) {
          valid = true;
          break;
        }
      }
      if (!valid) return;

      hostSecret.clues[playerId] = iconId;
      hostSecret.clueOrder.push(playerId);
      state.clueSubmittedIds[playerId] = true;

      if (playerId === localId) {
        state.localClueChoice = iconId;
      }

      // If all players have picked, shorten remaining timer to a snappy transition beat
      if (countKeys(state.clueSubmittedIds) >= players.length && !hostSecret.fastAdvanceArmed) {
        hostSecret.fastAdvanceArmed = true;
        if (state.phaseTimer > FAST_FINISH_BUFFER) {
          state.phaseTimer = FAST_FINISH_BUFFER;
        }
      }

      broadcastPublicState();
    }

    function hostEnterVotePhase() {
      if (!isHost) return;

      // Auto-assign an icon for anyone who timed out during Phase 1
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!hostSecret.clues[pl.id] && state.iconOptions.length) {
          var fallbackIcon = pl.isBot ? hostPickBotClue(pl) : state.iconOptions[Math.floor(rng() * state.iconOptions.length)].id;
          hostSecret.clues[pl.id] = fallbackIcon;
          hostSecret.clueOrder.push(pl.id);
          state.clueSubmittedIds[pl.id] = true;
        }
      }

      state.phase = 'vote';
      state.phaseDuration = VOTE_DURATION;
      state.phaseTimer = VOTE_DURATION;
      state.clues = {};
      for (var k in hostSecret.clues) {
        if (Object.prototype.hasOwnProperty.call(hostSecret.clues, k)) {
          state.clues[k] = hostSecret.clues[k];
        }
      }
      state.votedIds = {};
      state.localVoteChoice = null;
      state.phaseFlash = 1.0;
      state.lastTickSec = -1;
      hostSecret.votes = {};
      hostSecret.botVoteTimers = {};
      hostSecret.fastAdvanceArmed = false;

      // Schedule bot vote delays
      for (var b = 0; b < players.length; b++) {
        var bp = players[b];
        if (!bp.isBot) continue;
        var diff = bp.difficulty || 'normal';
        if (diff === 'hard') {
          hostSecret.botVoteTimers[bp.id] = 1.4 + rng() * 2.0;
        } else if (diff === 'normal') {
          hostSecret.botVoteTimers[bp.id] = 1.8 + rng() * 2.6;
        } else {
          hostSecret.botVoteTimers[bp.id] = 2.0 + rng() * 3.0;
        }
      }

      if (api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
      broadcastPublicState();
    }

    function hostRecordVote(voterId, targetId) {
      if (!isHost || state.phase !== 'vote') return;
      if (hostSecret.votes[voterId]) return;
      if (!targetId || targetId === voterId) return;
      if (!getPlayer(targetId)) return;

      hostSecret.votes[voterId] = targetId;
      state.votedIds[voterId] = true;

      if (voterId === localId) {
        state.localVoteChoice = targetId;
      }

      if (countKeys(state.votedIds) >= players.length && !hostSecret.fastAdvanceArmed) {
        hostSecret.fastAdvanceArmed = true;
        if (state.phaseTimer > FAST_FINISH_BUFFER) {
          state.phaseTimer = FAST_FINISH_BUFFER;
        }
      }

      broadcastPublicState();
    }

    function hostEnterRevealPhase() {
      if (!isHost) return;

      // Ensure any remaining bots cast their vote before tally
      for (var b = 0; b < players.length; b++) {
        var bp = players[b];
        if (bp.isBot && !hostSecret.votes[bp.id]) {
          var pick = hostPickBotVote(bp);
          if (pick) {
            hostSecret.votes[bp.id] = pick;
            state.votedIds[bp.id] = true;
          }
        }
      }

      // Tally votes
      var voteCounts = {};
      for (var p = 0; p < players.length; p++) {
        voteCounts[players[p].id] = 0;
      }
      for (var vid in hostSecret.votes) {
        if (Object.prototype.hasOwnProperty.call(hostSecret.votes, vid)) {
          var tid = hostSecret.votes[vid];
          if (typeof voteCounts[tid] === 'number') {
            voteCounts[tid] += 1;
          }
        }
      }

      var moleId = hostSecret.moleId;
      var moleVotes = voteCounts[moleId] || 0;
      var maxOtherVotes = 0;
      for (var m = 0; m < players.length; m++) {
        var pid = players[m].id;
        if (pid !== moleId && (voteCounts[pid] || 0) > maxOtherVotes) {
          maxOtherVotes = voteCounts[pid];
        }
      }

      // Mole is caught if they have strictly the most votes (or >=1 vote in a 2-player room)
      var moleCaught = players.length <= 2
        ? (moleVotes >= 1)
        : (moleVotes > 0 && moleVotes > maxOtherVotes);

      // Compute and apply round scores
      var scoreDeltas = {};
      for (var s = 0; s < players.length; s++) {
        var pl = players[s];
        var delta = 0;
        if (pl.id === moleId) {
          delta = moleCaught ? SCORE_MOLE_CAUGHT : SCORE_MOLE_ESCAPE;
        } else {
          if (hostSecret.votes[pl.id] === moleId) {
            delta = SCORE_CORRECT_VOTE;
          }
        }
        scoreDeltas[pl.id] = delta;
        if (delta !== 0 && typeof api.addScore === 'function') {
          api.addScore(pl.id, delta);
        }
      }

      var votesCopy = {};
      for (var vk in hostSecret.votes) {
        if (Object.prototype.hasOwnProperty.call(hostSecret.votes, vk)) {
          votesCopy[vk] = hostSecret.votes[vk];
        }
      }

      state.phase = 'reveal';
      state.phaseDuration = REVEAL_DURATION;
      state.phaseTimer = REVEAL_DURATION;
      state.phaseFlash = 1.0;
      state.lastTickSec = -1;
      state.reveal = {
        moleId: moleId,
        secretWord: hostSecret.secretWord || '',
        themeId: hostSecret.theme ? hostSecret.theme.id : null,
        relatedIds: hostSecret.relatedIds.slice(),
        moleCaught: moleCaught,
        votes: votesCopy,
        voteCounts: voteCounts,
        scoreDeltas: scoreDeltas
      };

      triggerRevealFeedback(state.reveal);
      broadcastPublicState();
    }

    function triggerRevealFeedback(rev) {
      if (!rev) return;
      var moleIdx = getPlayerIndex(rev.moleId);
      if (moleIdx >= 0) {
        var mRect = getVoteCardRect(moleIdx);
        var mx = mRect.x + mRect.w / 2;
        var my = mRect.y + mRect.h / 2;
        if (typeof api.burst === 'function') {
          api.burst(mx, my, rev.moleCaught ? '#00FF9D' : '#FF3366', 20);
        }
        if (typeof api.popup === 'function') {
          api.popup(mx, my - 18, rev.moleCaught ? 'YAKALANDI!' : 'KAÇTI! +35', rev.moleCaught ? '#00FF9D' : '#FFE600');
        }
      }
      if (typeof api.shake === 'function') {
        api.shake(rev.moleCaught ? 9 : 11);
      }

      // Popups for players who earned points
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var d = (rev.scoreDeltas && rev.scoreDeltas[p.id]) || 0;
        if (d > 0) {
          var sx = SCORE_START_X + i * SCORE_STEP_X + SCORE_W / 2;
          if (typeof api.popup === 'function') {
            api.popup(sx, SCORE_Y - 6, '+' + d, p.id === rev.moleId ? '#FFE600' : '#00FF9D');
          }
          if (typeof api.burst === 'function') {
            api.burst(sx, SCORE_Y + 20, p.id === rev.moleId ? '#FFE600' : '#00FF9D', 8);
          }
        }
      }

      // Play SFX based on local player's outcome
      var localDelta = (rev.scoreDeltas && rev.scoreDeltas[localId]) || 0;
      if (api.sfx) {
        if (localDelta >= SCORE_MOLE_ESCAPE && typeof api.sfx.combo === 'function') {
          api.sfx.combo(3);
        } else if (localDelta > 0 && typeof api.sfx.good === 'function') {
          api.sfx.good();
        } else if (typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
      }
    }

    function submitLocalClue(iconId, cardRect) {
      if (state.phase !== 'clue' || state.localClueChoice) return;
      state.localClueChoice = iconId;
      state.clueSubmittedIds[localId] = true;

      if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      if (cardRect) {
        var cx = cardRect.x + cardRect.w / 2;
        var cy = cardRect.y + cardRect.h / 2;
        if (typeof api.burst === 'function') api.burst(cx, cy, '#00FF9D', 12);
        if (typeof api.popup === 'function') api.popup(cx, cy - 12, 'SEÇİLDİ!', '#00FF9D');
      }

      if (isHost) {
        hostRecordClue(localId, iconId);
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'CLUE', round: state.round, iconId: iconId });
      }
    }

    function submitLocalVote(targetId, cardRect) {
      if (state.phase !== 'vote' || state.localVoteChoice) return;
      if (targetId === localId) {
        if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        if (cardRect && typeof api.popup === 'function') {
          api.popup(cardRect.x + cardRect.w / 2, cardRect.y + 36, 'KENDİNE OLMAZ!', '#FF3366');
        }
        return;
      }

      state.localVoteChoice = targetId;
      state.votedIds[localId] = true;

      if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      if (cardRect) {
        var cx = cardRect.x + cardRect.w / 2;
        var cy = cardRect.y + cardRect.h / 2;
        if (typeof api.burst === 'function') api.burst(cx, cy, '#FF3366', 12);
        if (typeof api.popup === 'function') api.popup(cx, cy - 12, 'OY VERDİN!', '#FFE600');
      }

      if (isHost) {
        hostRecordVote(localId, targetId);
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'VOTE', round: state.round, targetId: targetId });
      }
    }

    // Lifecycle methods
    function start() {
      state.started = true;
      state.ended = false;
      state.animTime = 0;
      if (isHost) {
        hostStartRound(1);
      }
    }

    function update(dt) {
      state.animTime += dt;
      if (state.phaseFlash > 0) state.phaseFlash = Math.max(0, state.phaseFlash - dt * 2.6);
      if (state.secretFlash > 0) state.secretFlash = Math.max(0, state.secretFlash - dt * 1.8);

      if (!state.started || state.ended) return;

      // Countdown phase timer smoothly on both Host & Guests
      state.phaseTimer = Math.max(0, state.phaseTimer - dt);

      // Urgent countdown tick on final 3 seconds of clue or vote phase
      if (state.phase === 'clue' || state.phase === 'vote') {
        var secCeil = Math.ceil(state.phaseTimer);
        if (secCeil >= 1 && secCeil <= 3 && secCeil !== state.lastTickSec) {
          state.lastTickSec = secCeil;
          if (api.sfx && typeof api.sfx.tick === 'function') api.sfx.tick();
        }
      }

      if (!isHost) return;

      // Host bot AI execution
      if (state.phase === 'clue') {
        for (var i = 0; i < players.length; i++) {
          var bp = players[i];
          if (!bp.isBot || hostSecret.clues[bp.id]) continue;
          if (typeof hostSecret.botClueTimers[bp.id] === 'number') {
            hostSecret.botClueTimers[bp.id] -= dt;
            if (hostSecret.botClueTimers[bp.id] <= 0) {
              var botIcon = hostPickBotClue(bp);
              hostRecordClue(bp.id, botIcon);
            }
          }
        }
        if (state.phaseTimer <= 0) {
          hostEnterVotePhase();
        }
      } else if (state.phase === 'vote') {
        for (var j = 0; j < players.length; j++) {
          var vb = players[j];
          if (!vb.isBot || hostSecret.votes[vb.id]) continue;
          if (typeof hostSecret.botVoteTimers[vb.id] === 'number') {
            hostSecret.botVoteTimers[vb.id] -= dt;
            if (hostSecret.botVoteTimers[vb.id] <= 0) {
              var target = hostPickBotVote(vb);
              if (target) hostRecordVote(vb.id, target);
            }
          }
        }
        if (state.phaseTimer <= 0) {
          hostEnterRevealPhase();
        }
      } else if (state.phase === 'reveal') {
        if (state.phaseTimer <= 0) {
          if (state.round < TOTAL_ROUNDS) {
            hostStartRound(state.round + 1);
          } else {
            state.ended = true;
            if (typeof api.finish === 'function') api.finish();
          }
        }
      }
    }

    function onPrivateData(payload) {
      if (!payload || typeof payload !== 'object') return;
      localSecret = {
        round: payload.round || state.round,
        isMole: Boolean(payload.isMole),
        secretWord: String(payload.secretWord || '??? (KÖSTEBEK)'),
        themeId: payload.themeId || null,
        iconOptions: Array.isArray(payload.iconOptions) ? payload.iconOptions : state.iconOptions
      };
      if (Array.isArray(payload.iconOptions) && payload.iconOptions.length) {
        state.iconOptions = payload.iconOptions;
      }
      state.secretFlash = 1.0;
    }

    function onPublicData(payload) {
      if (isHost || !payload || typeof payload !== 'object') return;
      var prevPhase = state.phase;
      var prevRound = state.round;

      if (typeof payload.round === 'number') state.round = payload.round;
      if (typeof payload.phase === 'string') state.phase = payload.phase;
      if (typeof payload.phaseTimer === 'number') state.phaseTimer = payload.phaseTimer;
      if (typeof payload.phaseDuration === 'number') state.phaseDuration = payload.phaseDuration;
      if (Array.isArray(payload.iconOptions) && payload.iconOptions.length) {
        state.iconOptions = payload.iconOptions;
      }
      if (payload.clueSubmittedIds) state.clueSubmittedIds = payload.clueSubmittedIds;
      if (payload.clues && state.phase !== 'clue') state.clues = payload.clues;
      if (payload.votedIds) state.votedIds = payload.votedIds;

      if (state.round !== prevRound) {
        state.localClueChoice = null;
        state.localVoteChoice = null;
        state.reveal = null;
        state.clues = {};
        state.lastTickSec = -1;
        if (typeof api.setTurnInfo === 'function') api.setTurnInfo(state.round, TOTAL_ROUNDS);
      } else if (prevPhase === 'waiting' && state.phase !== 'waiting') {
        if (typeof api.setTurnInfo === 'function') api.setTurnInfo(state.round, TOTAL_ROUNDS);
      }

      if (state.phase !== prevPhase) {
        state.phaseFlash = 1.0;
        state.lastTickSec = -1;
        if (state.phase === 'vote') {
          state.localVoteChoice = null;
          if (api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
        }
        if (state.phase === 'reveal' && payload.reveal) {
          state.reveal = payload.reveal;
          triggerRevealFeedback(state.reveal);
        }
      } else if (state.phase === 'reveal' && payload.reveal) {
        state.reveal = payload.reveal;
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || typeof action !== 'object') return;
      if (typeof action.round === 'number' && action.round !== state.round) return;
      if (action.type === 'CLUE' && typeof action.iconId === 'string') {
        hostRecordClue(playerId, action.iconId);
      } else if (action.type === 'VOTE' && typeof action.targetId === 'string') {
        hostRecordVote(playerId, action.targetId);
      }
    }

    function onPointerDown(x, y, playerId) {
      if (!state.started || state.ended) return;
      if (playerId && playerId !== localId) return;

      if (state.phase === 'clue' && !state.localClueChoice) {
        for (var i = 0; i < state.iconOptions.length; i++) {
          var rect = getIconCardRect(i);
          if (pointInRect(x, y, rect.x, rect.y, rect.w, rect.h)) {
            submitLocalClue(state.iconOptions[i].id, rect);
            return;
          }
        }
      } else if (state.phase === 'vote' && !state.localVoteChoice) {
        for (var j = 0; j < players.length; j++) {
          var vRect = getVoteCardRect(j);
          if (pointInRect(x, y, vRect.x, vRect.y, vRect.w, vRect.h)) {
            submitLocalVote(players[j].id, vRect);
            return;
          }
        }
      }
    }

    function onPointerMove(x, y) {
      state.hoverCardIdx = -1;
      if (state.phase === 'clue') {
        for (var i = 0; i < state.iconOptions.length; i++) {
          var rect = getIconCardRect(i);
          if (pointInRect(x, y, rect.x, rect.y, rect.w, rect.h)) {
            state.hoverCardIdx = i;
            return;
          }
        }
      } else if (state.phase === 'vote') {
        for (var j = 0; j < players.length; j++) {
          var vRect = getVoteCardRect(j);
          if (pointInRect(x, y, vRect.x, vRect.y, vRect.w, vRect.h)) {
            state.hoverCardIdx = j;
            return;
          }
        }
      }
    }

    function onPointerUp() {
      // No drag action needed; tap triggers immediately on pointerdown
    }

    function onKeyDown(key) {
      if (!state.started || state.ended) return;
      var num = parseInt(key, 10);
      if (isNaN(num)) return;
      var idx = num - 1;
      if (state.phase === 'clue' && !state.localClueChoice && idx >= 0 && idx < state.iconOptions.length) {
        submitLocalClue(state.iconOptions[idx].id, getIconCardRect(idx));
      } else if (state.phase === 'vote' && !state.localVoteChoice && idx >= 0 && idx < players.length) {
        submitLocalVote(players[idx].id, getVoteCardRect(idx));
      }
    }

    function destroy() {
      state.ended = true;
    }

    // =========================================================================
    // RENDERING (32-bit Modern Pixel Art — Secret Neon Briefing Room)
    // =========================================================================

    function renderBackground(ctx) {
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle architectural briefing-room floor tiles
      ctx.fillStyle = '#121324';
      ctx.fillRect(6, 6, LOGICAL_W - 12, LOGICAL_H - 12);

      ctx.fillStyle = '#171930';
      for (var gx = 16; gx < LOGICAL_W - 12; gx += 24) {
        ctx.fillRect(gx, 10, 2, LOGICAL_H - 20);
      }
      for (var gy = 16; gy < LOGICAL_H - 12; gy += 24) {
        ctx.fillRect(10, gy, LOGICAL_W - 20, 2);
      }

      // Corner neon rivets
      var corners = [[10, 10], [344, 10], [10, 624], [344, 624]];
      ctx.fillStyle = '#2B3058';
      for (var c = 0; c < corners.length; c++) {
        ctx.fillRect(corners[c][0], corners[c][1], 6, 6);
      }
    }

    function renderTopBanner(ctx) {
      var phaseAccent = '#00F0FF';
      var phaseTitle = 'TOPLANTI BAŞLIYOR';
      if (state.phase === 'clue') {
        phaseAccent = '#00F0FF';
        phaseTitle = 'AŞAMA 1: İPUCU SEÇ';
      } else if (state.phase === 'vote') {
        phaseAccent = '#FF3366';
        phaseTitle = 'AŞAMA 2: KÖSTEBEĞİ OYLA';
      } else if (state.phase === 'reveal') {
        phaseAccent = '#FFE600';
        phaseTitle = 'AŞAMA 3: AÇIKLAMA!';
      }

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', phaseAccent, '#080912');

      // Round pill (left)
      drawBox(ctx, TOP_X + 8, TOP_Y + 8, 66, 28, '#121324', '#FFE600', null);
      drawText(ctx, 'TUR ' + state.round + '/' + TOTAL_ROUNDS, TOP_X + 41, TOP_Y + 22, 10, '#FFE600', 'center', '#0B0C18');

      // Phase title (center)
      drawText(ctx, phaseTitle, TOP_X + 180, TOP_Y + 23, 12, phaseAccent, 'center', '#0B0C18');

      // Phase timer pill (right)
      var secNum = Math.max(0, Math.ceil(state.phaseTimer));
      var urgent = (state.phase === 'clue' || state.phase === 'vote') && secNum <= 3 && secNum > 0;
      var timerCol = urgent && (Math.floor(state.animTime * 8) % 2 === 0) ? '#FF3366' : '#F4F6FF';
      var timerBorder = urgent ? '#FF3366' : phaseAccent;
      drawBox(ctx, TOP_X + TOP_W - 58, TOP_Y + 8, 50, 28, '#121324', timerBorder, null);
      drawText(ctx, state.phase === 'waiting' ? '--' : (secNum + 's'), TOP_X + TOP_W - 33, TOP_Y + 22, 12, timerCol, 'center', '#0B0C18');

      // Phase progress bar (bottom of banner)
      var barX = TOP_X + 10;
      var barY = TOP_Y + 44;
      var barW = TOP_W - 20;
      var barH = 8;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(barX, barY, barW, barH);
      var pct = state.phaseDuration > 0 ? clamp(state.phaseTimer / state.phaseDuration, 0, 1) : 1;
      if (state.phase === 'waiting') pct = 1;
      var fillW = Math.round(barW * pct);
      ctx.fillStyle = urgent ? '#FF3366' : phaseAccent;
      ctx.fillRect(barX, barY, fillW, barH);
      // Pixel gloss highlight on progress bar
      if (fillW > 4) {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(barX, barY, fillW, 2);
      }
    }

    function renderPrivateStrip(ctx) {
      // During Reveal phase, show the dramatic public verdict & actual secret word
      if (state.phase === 'reveal' && state.reveal) {
        var caught = Boolean(state.reveal.moleCaught);
        var revBorder = caught ? '#00FF9D' : '#FF3366';
        var revBg = caught ? '#102B26' : '#2E1122';
        drawBox(ctx, SECRET_X, SECRET_Y, SECRET_W, SECRET_H, revBg, revBorder, '#080912');

        // Left pixel mole emblem
        drawSprite(ctx, SPRITE_MOLE, SECRET_X + 12, SECRET_Y + 13, 3);

        var verdictText = caught ? 'KÖSTEBEK YAKALANDI!' : 'KÖSTEBEK KAÇTI!';
        drawText(ctx, verdictText, SECRET_X + 190, SECRET_Y + 21, 14, revBorder, 'center', '#0B0C18');
        var revWordLine = 'GİZLİ KELİME: ' + state.reveal.secretWord;
        var revWordSize = revWordLine.length > 24 ? 11 : 12.5;
        drawText(ctx, revWordLine, SECRET_X + 190, SECRET_Y + 45, revWordSize, '#FFE600', 'center', '#0B0C18');
        return;
      }

      // Otherwise render the local player's PRIVATE SCREEN ("GİZLİ EKRAN")
      var hasSecret = Boolean(localSecret);
      var isMole = hasSecret && localSecret.isMole;
      var borderCol = !hasSecret ? '#00F0FF' : (isMole ? '#FF3366' : '#00FF9D');
      var bgCol = !hasSecret ? '#161933' : (isMole ? '#2B1120' : '#112926');

      if (state.secretFlash > 0.25 && Math.floor(state.animTime * 16) % 2 === 0) {
        bgCol = isMole ? '#441630' : '#1A423C';
      }

      drawBox(ctx, SECRET_X, SECRET_Y, SECRET_W, SECRET_H, bgCol, borderCol, '#080912');

      // Left secret emblem
      if (isMole) {
        drawSprite(ctx, SPRITE_MOLE, SECRET_X + 12, SECRET_Y + 13, 3);
      } else {
        drawSprite(ctx, SPRITE_EYE, SECRET_X + 12, SECRET_Y + 19, 3);
      }

      // Top micro-label (17px from top edge)
      var secretTheme = (!isMole && localSecret && localSecret.themeId) ? getThemeById(localSecret.themeId) : null;
      var topSecretLabel = secretTheme ? ('GİZLİ • ' + secretTheme.name) : 'GİZLİ EKRAN • SADECE SEN';
      drawText(ctx, topSecretLabel, SECRET_X + 54, SECRET_Y + 18, 9.5, '#FFE600', 'left', '#0B0C18');

      // Main secret word / role (20px from bottom edge)
      if (!hasSecret) {
        drawText(ctx, 'GİZLİ ROL DAĞITILIYOR...', SECRET_X + 54, SECRET_Y + 42, 13, '#F4F6FF', 'left', '#0B0C18');
      } else if (isMole) {
        drawText(ctx, localSecret.secretWord, SECRET_X + 54, SECRET_Y + 42, 15, '#FF3366', 'left', '#0B0C18');
      } else {
        var wordColor = secretTheme ? secretTheme.accent : '#00FF9D';
        var wordFontSize = localSecret.secretWord.length > 11 ? 14 : (localSecret.secretWord.length > 8 ? 16 : 18);
        drawText(ctx, localSecret.secretWord, SECRET_X + 54, SECRET_Y + 42, wordFontSize, wordColor, 'left', '#0B0C18');
      }

      // Right role badge pill
      var pillW = 74;
      var pillX = SECRET_X + SECRET_W - pillW - 10;
      var pillY = SECRET_Y + 16;
      var pillLabel = !hasSecret ? 'BEKLE' : (isMole ? 'BLÖF YAP' : 'MASUM');
      var pillCol = !hasSecret ? '#00F0FF' : (isMole ? '#FF3366' : '#00FF9D');
      drawBox(ctx, pillX, pillY, pillW, 30, '#0B0C18', pillCol, null);
      drawText(ctx, pillLabel, pillX + pillW / 2, pillY + 15, 10, pillCol, 'center', '#0B0C18');
    }

    function renderMeetingTableFrame(ctx) {
      // Conference table body
      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#161A30', '#2E355E', '#080912');

      // Inner wooden/neon boardroom felt trim
      ctx.fillStyle = '#1E2340';
      ctx.fillRect(ARENA_X + 6, ARENA_Y + 6, ARENA_W - 12, ARENA_H - 12);

      // Subtle inner dashed-pixel table border
      ctx.fillStyle = '#2A3159';
      ctx.fillRect(ARENA_X + 8, ARENA_Y + 34, ARENA_W - 16, 2);

      // Decorative conference table center line
      ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.fillRect(ARENA_X + 12, ARENA_Y + 178, ARENA_W - 24, 2);
    }

    function renderWaitingArena(ctx) {
      drawText(ctx, 'TOPLANTI MASASI HAZIR', ARENA_X + ARENA_W / 2, ARENA_Y + 20, 11, '#00F0FF', 'center', '#0B0C18');

      // Preview 6 mysterious face-down pixel cards during 3-2-1 countdown
      for (var i = 0; i < 6; i++) {
        var r = getIconCardRect(i);
        drawBox(ctx, r.x, r.y, r.w, r.h, '#121324', '#394170', '#090A14');
        drawText(ctx, '?', r.x + r.w / 2, r.y + r.h / 2 - 6, 30, '#3D487A', 'center', '#0B0C18');
        drawText(ctx, 'İPUCU ' + (i + 1), r.x + r.w / 2, r.y + r.h - 20, 9.5, '#6C75A3', 'center', '#0B0C18');
      }

      drawText(ctx, 'KARTLAR DAĞITILIYOR...', ARENA_X + ARENA_W / 2, ARENA_Y + ARENA_H - 22, 11, '#FFE600', 'center', '#0B0C18');
    }

    function renderCluePhaseArena(ctx) {
      var isMole = Boolean(localSecret && localSecret.isMole);
      var promptText = '';
      var promptCol = '#00F0FF';
      if (state.localClueChoice) {
        promptText = 'İPUCUN MASADA! DİĞERLERİ BEKLENİYOR...';
        promptCol = '#00FF9D';
      } else if (isMole) {
        promptText = 'TAKLİT ET! 1 SAHTE İPUCU KARTI SEÇ';
        promptCol = '#FF3366';
      } else {
        promptText = 'KELİMEYE UYGUN 1 İKON KARTI SEÇ';
        promptCol = '#00F0FF';
      }
      drawText(ctx, promptText, ARENA_X + ARENA_W / 2, ARENA_Y + 20, 10.5, promptCol, 'center', '#0B0C18');

      // 6 Large Pixel Icon Cards (3 x 2)
      for (var i = 0; i < state.iconOptions.length; i++) {
        var opt = state.iconOptions[i];
        var iconDef = ICONS[opt.id];
        var rect = getIconCardRect(i);
        var isPicked = state.localClueChoice === opt.id;
        var isHover = !state.localClueChoice && state.hoverCardIdx === i;
        var dimmed = Boolean(state.localClueChoice && !isPicked);

        var liftY = isPicked ? -3 : (isHover ? -2 : 0);
        var fillCol = isPicked ? '#153830' : (isHover ? '#242A4F' : '#14172B');
        var borderCol = isPicked ? '#00FF9D' : (isHover ? '#FFE600' : (iconDef ? iconDef.accent : '#4B558A'));
        if (dimmed) {
          fillCol = '#101222';
          borderCol = '#2A2F52';
        }

        drawBox(ctx, rect.x, rect.y + liftY, rect.w, rect.h, fillCol, borderCol, '#080912');

        // Key badge (top-left inside card, text >= 14px from top border)
        ctx.fillStyle = isPicked ? '#00FF9D' : '#23284A';
        ctx.fillRect(rect.x + 5, rect.y + liftY + 5, 16, 16);
        drawText(ctx, String(i + 1), rect.x + 13, rect.y + liftY + 14, 9, isPicked ? '#0B0C18' : '#A9B2D9', 'center', null);

        // Selected check badge (top-right)
        if (isPicked) {
          ctx.fillStyle = '#00FF9D';
          ctx.fillRect(rect.x + rect.w - 46, rect.y + liftY + 5, 41, 16);
          drawText(ctx, 'SEÇTİN', rect.x + rect.w - 25, rect.y + liftY + 14, 8.5, '#0B0C18', 'center', null);
        }

        // Pixel art icon sprite (12x12 at scale 5 = 60x60)
        if (iconDef) {
          ctx.save();
          if (dimmed) ctx.globalAlpha = 0.45;
          drawSprite(ctx, iconDef.rows, rect.x + 20, rect.y + liftY + 22, 5);
          ctx.restore();
        }

        // Icon label (20px from card bottom)
        var labelCol = dimmed ? '#6C739C' : (isPicked ? '#00FF9D' : '#F4F6FF');
        drawText(ctx, opt.label, rect.x + rect.w / 2, rect.y + liftY + rect.h - 19, 10.5, labelCol, 'center', '#0B0C18');
      }

      // Bottom of table: Face-down table readiness strip (y: 446..496)
      var stripY = 448;
      var stripH = 46;
      drawBox(ctx, ARENA_X + 8, stripY, ARENA_W - 16, stripH, '#121426', '#2D345C', null);

      var readyCount = countKeys(state.clueSubmittedIds);
      drawText(ctx, 'MASADAKİ KARTLAR: ' + readyCount + '/' + players.length, ARENA_X + ARENA_W / 2, stripY + 14, 9.5, '#FFE600', 'center', '#0B0C18');

      // 4 mini face-down card indicators
      var slotW = 72;
      var gap = 6;
      var totalW = players.length * slotW + Math.max(0, players.length - 1) * gap;
      var startX = Math.round(ARENA_X + (ARENA_W - totalW) / 2);
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        var done = Boolean(state.clueSubmittedIds[pl.id]);
        var sx = startX + p * (slotW + gap);
        ctx.fillStyle = done ? '#00FF9D' : '#242947';
        ctx.fillRect(sx, stripY + 25, slotW, 14);
        drawText(
          ctx,
          pl.name.slice(0, 6) + (done ? ' ✓' : '..'),
          sx + slotW / 2,
          stripY + 32,
          8.5,
          done ? '#0B0C18' : '#8F98BF',
          'center',
          null
        );
      }
    }

    function renderVoteOrRevealArena(ctx) {
      var isReveal = state.phase === 'reveal' && Boolean(state.reveal);
      var headerText = '';
      var headerCol = '#FF3366';

      if (isReveal) {
        headerText = 'TOPLANTI SONUCU • İPUÇLARI VE OYLAR';
        headerCol = '#FFE600';
      } else if (state.localVoteChoice) {
        headerText = 'OYUN KİLİTLENDİ! DİĞERLERİ BEKLENİYOR...';
        headerCol = '#00FF9D';
      } else {
        headerText = 'KÖSTEBEK KİM? ŞÜPHELİ KARTINA DOKUN!';
        headerCol = '#FF3366';
      }
      drawText(ctx, headerText, ARENA_X + ARENA_W / 2, ARENA_Y + 20, 10.5, headerCol, 'center', '#0B0C18');

      var rev = state.reveal;
      var pulse = Math.sin(state.animTime * 9) * 0.5 + 0.5;

      // 4 Large Player Suspect Cards (2 x 2)
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var pCol = getPlayerColor(pl, i);
        var rect = getVoteCardRect(i);
        var isSelf = pl.id === localId;
        var isVotedTarget = !isReveal && state.localVoteChoice === pl.id;
        var isHover = !isReveal && !state.localVoteChoice && !isSelf && state.hoverCardIdx === i;
        var isMoleCard = isReveal && rev && rev.moleId === pl.id;

        var chosenIconId = state.clues[pl.id];
        var iconDef = chosenIconId ? ICONS[chosenIconId] : null;

        var fillCol = '#14172B';
        var borderCol = pCol;
        if (isReveal) {
          if (isMoleCard) {
            fillCol = pulse > 0.5 ? '#3D1025' : '#2C0D1D';
            borderCol = '#FF3366';
          } else {
            fillCol = '#141A2E';
            borderCol = '#3A4373';
          }
        } else {
          if (isVotedTarget) {
            fillCol = '#361325';
            borderCol = '#FF3366';
          } else if (isHover) {
            fillCol = '#23284A';
            borderCol = '#FFE600';
          } else if (isSelf) {
            fillCol = '#131628';
            borderCol = '#3C446E';
          }
        }

        drawBox(ctx, rect.x, rect.y, rect.w, rect.h, fillCol, borderCol, '#080912');

        // Top row: Player avatar + name + tag
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, rect.x + 8, rect.y + 8, 24);
        }
        drawText(ctx, pl.name.slice(0, 7), rect.x + 38, rect.y + 20, 10.5, isMoleCard ? '#FF3366' : '#F4F6FF', 'left', '#0B0C18');

        // Top-right badge: SEN / KÖSTEBEK / Key number
        if (isMoleCard) {
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(rect.x + rect.w - 64, rect.y + 8, 56, 18);
          drawText(ctx, 'KÖSTEBEK', rect.x + rect.w - 36, rect.y + 17, 8.5, '#FFFFFF', 'center', '#0B0C18');
        } else if (isSelf) {
          ctx.fillStyle = '#2A3159';
          ctx.fillRect(rect.x + rect.w - 36, rect.y + 8, 28, 18);
          drawText(ctx, 'SEN', rect.x + rect.w - 22, rect.y + 17, 8.5, '#00F0FF', 'center', null);
        } else if (!isReveal) {
          ctx.fillStyle = '#23284A';
          ctx.fillRect(rect.x + rect.w - 24, rect.y + 8, 16, 16);
          drawText(ctx, String(i + 1), rect.x + rect.w - 16, rect.y + 16, 8.5, '#A9B2D9', 'center', null);
        }

        // Middle-left: Framed pixel icon sprite (48x48)
        var iconFrameX = rect.x + 10;
        var iconFrameY = rect.y + 40;
        var iconRelStatus = null;
        if (isReveal && rev && Array.isArray(rev.relatedIds)) {
          iconRelStatus = chosenIconId && rev.relatedIds.indexOf(chosenIconId) >= 0 ? 'rel' : 'out';
        }
        var iconBorder = iconRelStatus === 'rel' ? '#00FF9D' : (iconRelStatus === 'out' ? '#FF3366' : (iconDef ? iconDef.accent : '#4A5282'));
        drawBox(ctx, iconFrameX, iconFrameY, 54, 54, '#0D0F1F', iconBorder, null);
        if (iconDef) {
          drawSprite(ctx, iconDef.rows, iconFrameX + 3, iconFrameY + 3, 4);
        } else {
          drawText(ctx, '?', iconFrameX + 27, iconFrameY + 27, 20, '#5A638E', 'center', null);
        }

        // Middle-right: Clue label + status/vote details
        var infoX = rect.x + 110;
        drawText(ctx, iconDef ? iconDef.label : 'YOK', infoX, rect.y + 54, 10, '#F4F6FF', 'center', '#0B0C18');

        if (isReveal && rev) {
          // Relevance tag
          var relText = iconRelStatus === 'rel' ? 'UYUMLU ✓' : 'AYKIRI ✗';
          var relColor = iconRelStatus === 'rel' ? '#00FF9D' : '#FF3366';
          drawText(ctx, relText, infoX, rect.y + 74, 9, relColor, 'center', '#0B0C18');

          // Vote count received + score delta
          var vCount = (rev.voteCounts && rev.voteCounts[pl.id]) || 0;
          var sDelta = (rev.scoreDeltas && rev.scoreDeltas[pl.id]) || 0;

          // Bottom reveal footer bar inside card
          ctx.fillStyle = '#0D0F1F';
          ctx.fillRect(rect.x + 8, rect.y + 100, rect.w - 16, 22);
          drawText(ctx, vCount + ' OY', rect.x + 36, rect.y + 111, 9.5, vCount > 0 ? '#FFE600' : '#7E86AE', 'center', '#0B0C18');

          var ptsText = sDelta > 0 ? ('+' + sDelta + ' PUAN') : '0 PUAN';
          var ptsCol = sDelta > 0 ? (isMoleCard ? '#FFE600' : '#00FF9D') : '#7E86AE';
          drawText(ctx, ptsText, rect.x + 106, rect.y + 111, 9.5, ptsCol, 'center', '#0B0C18');
        } else {
          // Voting phase interactive button / indicator
          var btnY = rect.y + 71;
          if (isSelf) {
            drawText(ctx, 'SENİN İPUCUN', infoX, rect.y + 84, 8.5, '#7D85AD', 'center', null);
          } else if (isVotedTarget) {
            drawBox(ctx, rect.x + 70, btnY, 74, 26, '#FF3366', '#FFE600', null);
            drawText(ctx, 'OYUN BU!', rect.x + 107, btnY + 13, 9.5, '#FFFFFF', 'center', '#0B0C18');
          } else if (state.localVoteChoice) {
            drawText(ctx, 'OY BEKLENİYOR', infoX, rect.y + 84, 8.5, '#6B7399', 'center', null);
          } else {
            drawBox(ctx, rect.x + 72, btnY, 70, 26, '#242A4F', '#FFE600', null);
            drawText(ctx, 'OYLA!', rect.x + 107, btnY + 13, 10, '#FFE600', 'center', '#0B0C18');
          }

          // Bottom micro status showing if this player has voted
          var hasVoted = Boolean(state.votedIds[pl.id]);
          drawText(
            ctx,
            hasVoted ? 'OY KULLANDI ✓' : 'DÜŞÜNÜYOR...',
            rect.x + rect.w / 2,
            rect.y + 113,
            8.5,
            hasVoted ? '#00F0FF' : '#7D85AD',
            'center',
            null
          );
        }
      }

      // Bottom of arena status bar (y: 462..496)
      var footY = 462;
      var footH = 34;
      drawBox(ctx, ARENA_X + 8, footY, ARENA_W - 16, footH, '#121426', '#2D345C', null);
      if (isReveal) {
        var nextMsg = state.round < TOTAL_ROUNDS ? ((state.round + 1) + '. TUR HAZIRLANIYOR...') : 'FİNAL SONUÇLARI HAZIRLANIYOR...';
        drawText(ctx, nextMsg, ARENA_X + ARENA_W / 2, footY + 17, 10.5, '#FFE600', 'center', '#0B0C18');
      } else {
        var votedCount = countKeys(state.votedIds);
        drawText(
          ctx,
          'VERİLEN OYLAR: ' + votedCount + '/' + players.length + ' • DOĞRU OY +25',
          ARENA_X + ARENA_W / 2,
          footY + 17,
          10,
          '#00F0FF',
          'center',
          '#0B0C18'
        );
      }
    }

    function renderScoreboard(ctx) {
      var isReveal = state.phase === 'reveal' && Boolean(state.reveal);
      var rev = state.reveal;

      for (var i = 0; i < 4; i++) {
        var sx = SCORE_START_X + i * SCORE_STEP_X;
        var sy = SCORE_Y;
        var pl = players[i];

        if (!pl) {
          drawBox(ctx, sx, sy, SCORE_W, SCORE_H, '#101222', '#252A47', '#080912');
          drawText(ctx, 'BOŞ', sx + SCORE_W / 2, sy + SCORE_H / 2, 11, '#48507A', 'center', null);
          continue;
        }

        var pCol = getPlayerColor(pl, i);
        var isLocal = pl.id === localId;
        var isMoleRevealed = isReveal && rev && rev.moleId === pl.id;
        var cardBorder = isMoleRevealed ? '#FF3366' : (isLocal ? '#FFE600' : pCol);
        var cardFill = isMoleRevealed ? '#2E1122' : (isLocal ? '#1E2242' : '#161932');

        drawBox(ctx, sx, sy, SCORE_W, SCORE_H, cardFill, cardBorder, '#080912');

        // Top accent bar inside card
        ctx.fillStyle = cardBorder;
        ctx.fillRect(sx + 3, sy + 3, SCORE_W - 6, 4);

        // Player avatar (32x32 centered horizontally)
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, sx + Math.round((SCORE_W - 32) / 2), sy + 12, 32);
        }

        // Truncated player name (max 7 chars)
        drawText(ctx, pl.name.slice(0, 7), sx + SCORE_W / 2, sy + 56, 9.5, isLocal ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

        // Live score
        drawText(ctx, String(pl.score || 0), sx + SCORE_W / 2, sy + 76, 15, '#FFE600', 'center', '#0B0C18');

        // Bottom live status tag (14px above bottom edge 626)
        var tagText = 'HAZIR';
        var tagCol = '#8E97BF';
        if (state.phase === 'waiting') {
          tagText = isLocal ? 'SEN' : 'HAZIR';
          tagCol = isLocal ? '#00F0FF' : '#8E97BF';
        } else if (state.phase === 'clue') {
          if (state.clueSubmittedIds[pl.id]) {
            tagText = 'SEÇTİ ✓';
            tagCol = '#00FF9D';
          } else {
            tagText = 'SEÇİYOR';
            tagCol = '#8E97BF';
          }
        } else if (state.phase === 'vote') {
          if (state.votedIds[pl.id]) {
            tagText = 'OYLADI ✓';
            tagCol = '#00F0FF';
          } else {
            tagText = 'OYLUYOR';
            tagCol = '#8E97BF';
          }
        } else if (isReveal && rev) {
          var delta = (rev.scoreDeltas && rev.scoreDeltas[pl.id]) || 0;
          if (isMoleRevealed) {
            tagText = rev.moleCaught ? 'YAKALANDI' : 'KÖSTEBEK';
            tagCol = '#FF3366';
          } else if (delta > 0) {
            tagText = '+' + delta + ' P';
            tagCol = '#00FF9D';
          } else {
            tagText = 'MASUM';
            tagCol = '#8E97BF';
          }
        }

        drawText(ctx, tagText, sx + SCORE_W / 2, sy + 98, 8.5, tagCol, 'center', '#0B0C18');
      }
    }

    function render(ctx) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      renderBackground(ctx);
      renderTopBanner(ctx);
      renderPrivateStrip(ctx);
      renderMeetingTableFrame(ctx);

      if (state.phase === 'waiting') {
        renderWaitingArena(ctx);
      } else if (state.phase === 'clue') {
        renderCluePhaseArena(ctx);
      } else {
        renderVoteOrRevealArena(ctx);
      }

      renderScoreboard(ctx);

      // Brief neon phase-transition flash overlay
      if (state.phaseFlash > 0.02) {
        ctx.fillStyle = state.phase === 'reveal'
          ? 'rgba(255, 51, 102, ' + (state.phaseFlash * 0.16).toFixed(3) + ')'
          : 'rgba(0, 240, 255, ' + (state.phaseFlash * 0.12).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      ctx.restore();
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onRemoteAction: onRemoteAction,
      onPrivateData: onPrivateData,
      onPublicData: onPublicData,
      onKeyDown: onKeyDown,
      destroy: destroy
    };
  }

  if (window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: GAME_ID,
      number: GAME_NUMBER,
      title: GAME_TITLE,
      genre: GAME_GENRE,
      category: GAME_CATEGORY,
      duration: GAME_DURATION,
      turnBased: true,
      totalRounds: 4,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
