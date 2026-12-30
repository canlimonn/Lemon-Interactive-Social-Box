/* Lemon Interactive - Social Box
 * Mini Game 16: Pikselli Kayip (Hafiza)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'pikselli-kayip';
  var GAME_NUMBER = '16';
  var GAME_TITLE = 'Pikselli Kay\u0131p';
  var GAME_GENRE = 'Haf\u0131za';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = 'Tablodaki simgeleri ezberle, gizlenen kay\u0131p simgeyi ilk bul!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var SHOW_X = 16;
  var SHOW_Y = 84;
  var SHOW_W = 328;
  var SHOW_H = 242;

  var CHOICE_W = 156;
  var CHOICE_H = 76;
  var CHOICE_RECTS = [
    { x: 18, y: 338, w: CHOICE_W, h: CHOICE_H, keyNum: '1', keyAlt: 'Q' },
    { x: 186, y: 338, w: CHOICE_W, h: CHOICE_H, keyNum: '2', keyAlt: 'W' },
    { x: 18, y: 424, w: CHOICE_W, h: CHOICE_H, keyNum: '3', keyAlt: 'A' },
    { x: 186, y: 424, w: CHOICE_W, h: CHOICE_H, keyNum: '4', keyAlt: 'S' }
  ];

  var CARDS_START_X = 11;
  var CARDS_Y = 514;
  var CARD_W = 80;
  var CARD_H = 112;
  var CARD_GAP = 6;

  // Timing & scoring constants
  var FLASH_DURATION = 0.22;
  var CHOOSE_DURATION = 3.4;
  var REVEAL_DURATION = 0.8;

  var ORDER_POINTS = [30, 22, 15, 10];
  var FIRST_BONUS = 5;
  var WRONG_PENALTY = -8;

  // Bot difficulty tuning (exact spec)
  var BOT_CONFIG = {
    easy: { minTime: 1.3, maxTime: 2.3, accuracy: 0.58 },
    normal: { minTime: 0.85, maxTime: 1.65, accuracy: 0.75 },
    hard: { minTime: 0.55, maxTime: 1.15, accuracy: 0.88 }
  };

  var PLAYER_COLORS = ['#00F0FF', '#FF3366', '#00FF9D', '#FFE600'];

  // 32-bit pixel palette for 12x12 item sprites
  var PALETTE = {
    K: '#0B0C18',
    W: '#FFFFFF',
    Y: '#FFE600',
    y: '#D49B00',
    L: '#F2FF3B',
    l: '#B8CC00',
    G: '#00FF9D',
    g: '#00A364',
    C: '#00F0FF',
    c: '#008FC4',
    B: '#4D88FF',
    b: '#23449E',
    S: '#E2ECFF',
    s: '#8A9BCC',
    P: '#C855FF',
    p: '#7A20CC',
    M: '#FF66DD',
    R: '#FF3366',
    r: '#B5143D',
    H: '#FFA3BE',
    O: '#FF9933',
    o: '#BF5B08',
    D: '#FFD166',
    T: '#B06E3C',
    t: '#6E3F1C',
    E: '#B3F8FF'
  };

  // 10 distinct 12x12 pixel art items + Turkish names
  var ITEMS = [
    {
      id: 'limon',
      name: 'Limon',
      color: '#FFE600',
      group: 'yellow',
      grid: [
        '.......KGGK.',
        '......KGgGK.',
        '....KKKGGK..',
        '...KLLLLLK..',
        '..KLWLLLLlK.',
        '.KLWLLLLLLlK',
        'KLLLLLLLLllK',
        'KLLLLLLLllK.',
        '.KLLLLLllK..',
        '..KLLLllK...',
        '...KKKKK....',
        '............'
      ]
    },
    {
      id: 'elmas',
      name: 'Elmas',
      color: '#00F0FF',
      group: 'blue',
      grid: [
        '............',
        '..KKKKKKKK..',
        '.KCEWCCcCCK.',
        'KCEWCCCCccCK',
        'KCCCCCCCCccK',
        'KccWCCCCcccK',
        '.KccCCCCccK.',
        '..KccCCccK..',
        '...KccCcK...',
        '....KccK....',
        '.....KK.....',
        '............'
      ]
    },
    {
      id: 'iksir',
      name: '\u0130ksir',
      color: '#C855FF',
      group: 'purple',
      grid: [
        '....KKKK....',
        '....KTtK....',
        '...KSSSSK...',
        '....KSSK....',
        '...KCSSCK...',
        '..KCSMMSSK..',
        '.KCPWMPPPpK.',
        '.KCPWPPPPpK.',
        '.KCPPPPMppK.',
        '..KPPPPPpK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 'anahtar',
      name: 'Anahtar',
      color: '#FF9933',
      group: 'gold',
      grid: [
        '............',
        '............',
        '.KKKKK......',
        'KWWDDDK.....',
        'KDKKKODKKKKK',
        'KDK.KDDDDDDK',
        'KOKKKOOoOOOK',
        'KOOoOOKOKKOK',
        '.KKKKKKOKKOK',
        '......KKKKKK',
        '............',
        '............'
      ]
    },
    {
      id: 'tac',
      name: 'Ta\u00e7',
      color: '#FFE600',
      group: 'gold',
      grid: [
        '............',
        '.....KK.....',
        '.K..KWWK..K.',
        'KYK.KYYK.KYK',
        'KYYKKYYKKYYK',
        'KYWYYYYYYyYK',
        'KYYCYYRYYCyK',
        'KYYYYYYYYyyK',
        'KOOoOOOOooOK',
        '.KyyyyyyyyK.',
        '..KKKKKKKK..',
        '............'
      ]
    },
    {
      id: 'kalkan',
      name: 'Kalkan',
      color: '#4D88FF',
      group: 'blue',
      grid: [
        '..KKKKKKKK..',
        '.KSSSSSSSSK.',
        'KSBWSBBBSbSK',
        'KSBBSBBBSbSK',
        'KSBBSSSSBbSK',
        'KSBBBSSBBbSK',
        '.KSBBSBBbSK.',
        '.KSBBSSBbSK.',
        '..KSBBBbSK..',
        '...KSBbSK...',
        '....KSSK....',
        '.....KK.....'
      ]
    },
    {
      id: 'kalp',
      name: 'Kalp',
      color: '#FF3366',
      group: 'red',
      grid: [
        '............',
        '.KKK....KKK.',
        'KRRRK..KRRRK',
        'KRWHRKKRRRRK',
        'KRWWRRRRRrrK',
        'KRRRRRRRRrrK',
        '.KRRRRRRrrK.',
        '..KRRRRrrK..',
        '...KRRrrK...',
        '....KRrK....',
        '.....KK.....',
        '............'
      ]
    },
    {
      id: 'yaprak',
      name: 'Yaprak',
      color: '#00FF9D',
      group: 'green',
      grid: [
        '......KKKKKK',
        '....KKGGGGGK',
        '...KGGWGGgGK',
        '..KGGWGGgGGK',
        '.KGGGGWgGGgK',
        '.KGGGgWGGgK.',
        'KGGGgGGGggK.',
        'KGGgGGGGgK..',
        '.KKgGGggK...',
        '.KgKKKKK....',
        'KgK.........',
        'KK..........'
      ]
    },
    {
      id: 'yildiz',
      name: 'Y\u0131ld\u0131z',
      color: '#FFCC00',
      group: 'yellow',
      grid: [
        '.....KK.....',
        '....KYYK....',
        '....KWWK....',
        'KKKKYYYYKKKK',
        'KYYYYYYYYOOK',
        '.KYYWYYYYOK.',
        '..KYYYYOOK..',
        '..KYYOOYOK..',
        '.KYYOKKOYOK.',
        '.KYOK..KOOK.',
        'KOOOK..KOOOK',
        '.KKK....KKK.'
      ]
    },
    {
      id: 'simsek',
      name: '\u015eim\u015fek',
      color: '#00F0FF',
      group: 'yellow',
      grid: [
        '.....KKKKK..',
        '....KYYWWK..',
        '...KYYWCK...',
        '..KYYWCK....',
        '.KYYWCKKKKK.',
        '.KWWWWYYECK.',
        '.KKKKKYWCK..',
        '.....KYWCK..',
        '....KYWCK...',
        '...KYWCK....',
        '..KYCCK.....',
        '..KKKK......'
      ]
    }
  ];

  // 12x12 pixel question-mark sprite for missing pedestal
  var SPRITE_QUESTION = [
    '...KKKKKK...',
    '..KYYYYYYK..',
    '.KYYWWWWYYK.',
    '.KYYKKKWWYK.',
    '.KKK..KWWYK.',
    '.....KWWYK..',
    '....KWWYK...',
    '....KYYK....',
    '....KKKK....',
    '....KYYK....',
    '....KWWK....',
    '....KKKK....'
  ];

  // 8x6 mini crown sprite for rank #1
  var SPRITE_CROWN = [
    'K..KK..K',
    'KYKYYKYK',
    'KYWYYWYK',
    'KYYRRYyK',
    'KyyyyyyK',
    'KKKKKKKK'
  ];

  // ==================== HELPERS ====================

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function truncateName(name, maxLen) {
    var limit = Math.max(7, maxLen || 7);
    var s = String(name || 'Oyuncu').trim();
    if (s.length <= limit) return s;
    return s.slice(0, limit);
  }

  function enforceCrisp(ctx) {
    if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
      window.PixelArt.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function drawDitherBand(ctx, x, y, w, h, topCol, botCol) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherBand === 'function') {
      window.PixelArt.fillDitherBand(ctx, x, y, w, h, topCol, botCol);
      return;
    }
    var s = 2;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = botCol;
    var rows = Math.max(1, Math.ceil(rh / s));
    for (var r = 0; r < rows; r++) {
      var ratio = r / Math.max(1, rows - 1);
      if (ratio >= 0.75) {
        ctx.fillRect(rx, ry + r * s, rw, s);
      } else if (ratio >= 0.25) {
        var step = ratio >= 0.5 ? s * 2 : s * 4;
        var off = (r % 2) * s;
        for (var cx = off; cx < rw; cx += step) {
          ctx.fillRect(rx + cx, ry + r * s, s, s);
        }
      }
    }
  }

  function drawDitherRadial(ctx, cx, cy, r, col, density) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, cx, cy, r, col, density);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    ctx.fillStyle = col;
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        if ((dx * dx + dy * dy) <= gr * gr && ((dx + dy) & 1) === 0) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function drawContactShadow(ctx, cx, cy, rx, ry) {
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, cx, cy, rx, ry);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(2, Math.round((rx || 14) / s));
    var gry = Math.max(1, Math.round((ry || 4) / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow);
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
    ctx.fillStyle = fill || '#1B1936';
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = border || '#B366FF';
    ctx.fillRect(ix, iy, iw, 3);
    ctx.fillRect(ix, iy + ih - 3, iw, 3);
    ctx.fillRect(ix, iy, 3, ih);
    ctx.fillRect(ix + iw - 3, iy, 3, ih);
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size || 12) + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    var str = String(text);
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round((size || 12) * 0.24));
      ctx.strokeStyle = outlineColor;
      ctx.lineJoin = 'round';
      ctx.strokeText(str, Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(str, Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawSpriteGrid(ctx, grid, x, y, scale) {
    var sc = scale || 3;
    var bx = Math.round(x);
    var by = Math.round(y);
    for (var row = 0; row < grid.length; row++) {
      var line = grid[row];
      var py = Math.round(by + row * sc);
      var ph = Math.max(1, Math.round(by + (row + 1) * sc) - py);
      for (var col = 0; col < line.length; col++) {
        var ch = line.charAt(col);
        if (ch === '.') continue;
        var colHex = PALETTE[ch];
        if (!colHex) continue;
        var px = Math.round(bx + col * sc);
        var pw = Math.max(1, Math.round(bx + (col + 1) * sc) - px);
        ctx.fillStyle = colHex;
        ctx.fillRect(px, py, pw, ph);
      }
    }
  }

  // Deterministic round PRNG so Host and Guest always build identical rounds
  function hashSeedValue(seedVal) {
    var str = String(seedVal == null ? 16001 : seedVal);
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRoundRng(baseHash, roundNum) {
    var a = (baseHash ^ Math.imul(roundNum + 17, 0x9e3779b9)) >>> 0;
    if (a === 0) a = 0x6d2b79f5;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleWithRng(arr, rFunc) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rFunc() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getRoundSpec(roundNum) {
    // Progression: 4 -> 5 -> 6 -> 7 -> 8 items; memorize 1.65s -> 1.35s
    if (roundNum <= 1) return { count: 4, memTime: 1.65, shuffle: false };
    if (roundNum === 2) return { count: 5, memTime: 1.6, shuffle: false };
    if (roundNum === 3) return { count: 5, memTime: 1.55, shuffle: true };
    if (roundNum === 4) return { count: 6, memTime: 1.5, shuffle: true };
    if (roundNum === 5) return { count: 6, memTime: 1.45, shuffle: true };
    if (roundNum === 6) return { count: 7, memTime: 1.4, shuffle: true };
    if (roundNum === 7) return { count: 7, memTime: 1.38, shuffle: true };
    return { count: 8, memTime: 1.35, shuffle: true };
  }

  // ==================== GAME INSTANCE ====================

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var seedHash = hashSeedValue(api.seed);

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Round state
    var roundNum = 0;
    var phase = 'memorize'; // 'memorize' | 'flash' | 'choose' | 'reveal'
    var phaseTime = 0;
    var phaseDuration = 1.65;
    var roundSpec = getRoundSpec(1);

    // Current round puzzle data
    var displaySlots = []; // Array of { itemIdx: number | -1 (missing), x, y, w, h, appearAnim }
    var preFlashSlots = [];
    var postFlashSlots = [];
    var missingItemIdx = 0;
    var missingSlotIdx = 0;
    var choiceItemIndices = [0, 1, 2, 3];
    var correctChoiceIdx = 0;
    var roundCorrectCount = 0;
    var roundShuffled = false;

    // Visual effects
    var bgStars = [];
    var sparkles = [];
    var btnPress = [0, 0, 0, 0];
    var flashAlpha = 0;
    var revealBounce = 0;
    var lastLocalResult = null; // 'correct' | 'wrong' | null
    var lastRoundRewardText = '';
    var lastRoundRewardColor = '#00FF9D';

    // Per-player state map
    var stateById = {};

    function initStars() {
      bgStars = [];
      var starRng = makeRoundRng(seedHash, 999);
      var starCols = ['#B366FF', '#00F0FF', '#FFE600', '#6370B3'];
      for (var i = 0; i < 34; i++) {
        bgStars.push({
          x: 6 + starRng() * (LOGICAL_W - 12),
          y: 6 + starRng() * (LOGICAL_H - 12),
          size: starRng() > 0.72 ? 3 : 2,
          phase: starRng() * Math.PI * 2,
          color: starCols[i % starCols.length]
        });
      }
    }

    function getPlayerColor(pl, idx) {
      if (pl && pl.color) return pl.color;
      return PLAYER_COLORS[idx % PLAYER_COLORS.length];
    }

    function ensurePlayerState(playerId, idx) {
      if (!playerId) return null;
      if (!stateById[playerId]) {
        var pl = null;
        for (var i = 0; i < players.length; i++) {
          if (players[i].id === playerId) {
            pl = players[i];
            if (typeof idx !== 'number') idx = i;
            break;
          }
        }
        var initScore = pl ? (Number(pl.score) || 0) : 0;
        stateById[playerId] = {
          id: playerId,
          slotIndex: typeof idx === 'number' ? idx : 0,
          score: initScore,
          lastSeenApiScore: initScore,
          streak: 0,
          answered: false,
          choiceIdx: -1,
          result: null, // 'correct' | 'wrong' | null
          answerOrder: -1,
          lastDelta: 0,
          statusFlash: 0,
          scoreFlash: 0,
          scoreFlashColor: '#00FF9D',
          botDelay: 1.5,
          botChoiceIdx: 0
        };
      }
      return stateById[playerId];
    }

    function safeSfx(name, arg) {
      if (!api || !api.sfx) return;
      var fn = api.sfx[name];
      if (typeof fn === 'function') {
        if (typeof arg !== 'undefined') fn(arg);
        else fn();
      }
    }

    function spawnSparkles(x, y, color, count) {
      var n = count || 10;
      for (var i = 0; i < n; i++) {
        var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
        var spd = 38 + Math.random() * 90;
        sparkles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          size: Math.random() > 0.5 ? 4 : 3,
          color: color || '#FFE600'
        });
      }
    }

    function computeSlotLayout(count) {
      var topCount = Math.ceil(count / 2);
      var botCount = count - topCount;
      var maxCols = Math.max(topCount, botCount);
      var slotW = maxCols <= 2 ? 104 : (maxCols === 3 ? 88 : 72);
      var slotH = 90;
      var gapX = maxCols <= 2 ? 22 : (maxCols === 3 ? 12 : 6);
      var gapY = 12;

      var areaCenterX = SHOW_X + SHOW_W / 2;
      var row1Y = SHOW_Y + 34; // 118
      var row2Y = row1Y + slotH + gapY; // 220

      var rects = [];
      var row1TotalW = topCount * slotW + (topCount - 1) * gapX;
      var row1StartX = Math.round(areaCenterX - row1TotalW / 2);
      for (var c1 = 0; c1 < topCount; c1++) {
        rects.push({
          x: row1StartX + c1 * (slotW + gapX),
          y: row1Y,
          w: slotW,
          h: slotH
        });
      }

      var row2TotalW = botCount * slotW + (botCount - 1) * gapX;
      var row2StartX = Math.round(areaCenterX - row2TotalW / 2);
      for (var c2 = 0; c2 < botCount; c2++) {
        rects.push({
          x: row2StartX + c2 * (slotW + gapX),
          y: row2Y,
          w: slotW,
          h: slotH
        });
      }
      return rects;
    }

    function buildRound(nextRoundNum) {
      roundNum = nextRoundNum;
      roundSpec = getRoundSpec(roundNum);
      roundShuffled = roundSpec.shuffle;
      roundCorrectCount = 0;
      lastLocalResult = null;
      lastRoundRewardText = '';
      revealBounce = 0;
      flashAlpha = 0;

      var rRng = makeRoundRng(seedHash, roundNum);

      // Select N unique items out of 10
      var allIdx = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
      var shuffledAll = shuffleWithRng(allIdx, rRng);
      var selected = shuffledAll.slice(0, roundSpec.count);
      var offTable = shuffledAll.slice(roundSpec.count);

      // Pick which slot disappears
      var originalMissingPos = Math.floor(rRng() * selected.length);
      missingItemIdx = selected[originalMissingPos];

      var layoutRects = computeSlotLayout(roundSpec.count);
      preFlashSlots = [];
      for (var i = 0; i < selected.length; i++) {
        preFlashSlots.push({
          itemIdx: selected[i],
          x: layoutRects[i].x,
          y: layoutRects[i].y,
          w: layoutRects[i].w,
          h: layoutRects[i].h,
          isMissingSlot: false
        });
      }

      // Build post-flash slot arrangement (replace missing with -1, mild shuffle in round >= 3)
      var postItems = [];
      for (var k = 0; k < selected.length; k++) {
        postItems.push(k === originalMissingPos ? -1 : selected[k]);
      }

      if (roundSpec.shuffle) {
        if (roundNum <= 4) {
          // Mild shuffle: 2 deterministic swaps
          for (var sw = 0; sw < 2; sw++) {
            var a = Math.floor(rRng() * postItems.length);
            var b = (a + 1 + Math.floor(rRng() * (postItems.length - 1))) % postItems.length;
            var tmp = postItems[a];
            postItems[a] = postItems[b];
            postItems[b] = tmp;
          }
        } else {
          // Stronger shuffle in later rounds
          postItems = shuffleWithRng(postItems, rRng);
        }
      }

      postFlashSlots = [];
      missingSlotIdx = 0;
      for (var m = 0; m < postItems.length; m++) {
        var isMiss = postItems[m] === -1;
        if (isMiss) missingSlotIdx = m;
        postFlashSlots.push({
          itemIdx: postItems[m],
          x: layoutRects[m].x,
          y: layoutRects[m].y,
          w: layoutRects[m].w,
          h: layoutRects[m].h,
          isMissingSlot: isMiss
        });
      }

      // Smart distractor generation (1 correct + 3 distractors)
      var missingGroup = ITEMS[missingItemIdx].group;
      var offSameGroup = [];
      var offOtherGroup = [];
      for (var o = 0; o < offTable.length; o++) {
        if (ITEMS[offTable[o]].group === missingGroup) {
          offSameGroup.push(offTable[o]);
        } else {
          offOtherGroup.push(offTable[o]);
        }
      }
      var prioritizedOff = offSameGroup.concat(offOtherGroup);

      var stillVisible = [];
      for (var v = 0; v < selected.length; v++) {
        if (selected[v] !== missingItemIdx) stillVisible.push(selected[v]);
      }
      stillVisible = shuffleWithRng(stillVisible, rRng);

      var distractors = [];
      var takeOff = Math.min(2, prioritizedOff.length);
      for (var d1 = 0; d1 < takeOff; d1++) {
        distractors.push(prioritizedOff[d1]);
      }
      var vCursor = 0;
      while (distractors.length < 3 && vCursor < stillVisible.length) {
        distractors.push(stillVisible[vCursor]);
        vCursor++;
      }
      var oCursor = takeOff;
      while (distractors.length < 3 && oCursor < prioritizedOff.length) {
        distractors.push(prioritizedOff[oCursor]);
        oCursor++;
      }

      var rawChoices = [missingItemIdx, distractors[0], distractors[1], distractors[2]];
      choiceItemIndices = shuffleWithRng(rawChoices, rRng);
      correctChoiceIdx = 0;
      for (var ci = 0; ci < choiceItemIndices.length; ci++) {
        if (choiceItemIndices[ci] === missingItemIdx) {
          correctChoiceIdx = ci;
          break;
        }
      }

      // Active display starts with pre-flash items
      displaySlots = preFlashSlots;
      phase = 'memorize';
      phaseTime = 0;
      phaseDuration = roundSpec.memTime;

      // Reset per-round player states and plan Bot AI decisions
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        var st = ensurePlayerState(pl.id, p);
        if (!st) continue;
        st.answered = false;
        st.choiceIdx = -1;
        st.result = null;
        st.answerOrder = -1;
        st.lastDelta = 0;

        if (isHost && pl.isBot) {
          var diffKey = pl.difficulty === 'easy' || pl.difficulty === 'hard' ? pl.difficulty : 'normal';
          var cfg = BOT_CONFIG[diffKey];
          st.botDelay = cfg.minTime + rng() * (cfg.maxTime - cfg.minTime);
          var isAcc = rng() < cfg.accuracy;
          if (isAcc) {
            st.botChoiceIdx = correctChoiceIdx;
          } else {
            var wrongChoices = [];
            for (var wc = 0; wc < 4; wc++) {
              if (wc !== correctChoiceIdx) wrongChoices.push(wc);
            }
            st.botChoiceIdx = wrongChoices[Math.floor(rng() * wrongChoices.length)];
          }
        }
      }
    }

    function enterFlashPhase() {
      phase = 'flash';
      phaseTime = 0;
      phaseDuration = FLASH_DURATION;
      flashAlpha = 1;
      safeSfx('tick');
    }

    function enterChoosePhase() {
      phase = 'choose';
      phaseTime = 0;
      phaseDuration = CHOOSE_DURATION;
      displaySlots = postFlashSlots;
      flashAlpha = 0.45;
      safeSfx('tap');
    }

    function enterRevealPhase() {
      if (phase === 'reveal') return;
      phase = 'reveal';
      phaseTime = 0;
      phaseDuration = REVEAL_DURATION;
      revealBounce = 1;

      // Reset streak for players who timed out without answering
      for (var i = 0; i < players.length; i++) {
        var st = ensurePlayerState(players[i].id, i);
        if (st && !st.answered) {
          st.streak = 0;
        }
      }

      // Illuminate missing slot
      var mSlot = displaySlots[missingSlotIdx];
      if (mSlot) {
        var cx = mSlot.x + mSlot.w / 2;
        var cy = mSlot.y + mSlot.h / 2 - 6;
        spawnSparkles(cx, cy, '#00FF9D', 14);
        if (typeof api.burst === 'function') {
          api.burst(cx, cy, '#FFE600', 12);
        }
      }
    }

    function haveAllPlayersAnswered() {
      if (players.length === 0) return false;
      for (var i = 0; i < players.length; i++) {
        var st = ensurePlayerState(players[i].id, i);
        if (!st || !st.answered) return false;
      }
      return true;
    }

    function getPlayerCardCenter(playerId) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          var cx = CARDS_START_X + i * (CARD_W + CARD_GAP) + CARD_W / 2;
          return { x: cx, y: CARDS_Y + 42 };
        }
      }
      return { x: LOGICAL_W / 2, y: CARDS_Y + 42 };
    }

    function applyGuess(playerId, choiceIdx, authoritative) {
      if (phase !== 'choose') return;
      if (choiceIdx < 0 || choiceIdx > 3) return;
      var st = ensurePlayerState(playerId);
      if (!st || st.answered) return;

      st.answered = true;
      st.choiceIdx = choiceIdx;
      st.statusFlash = 0.45;

      var isCorrect = choiceIdx === correctChoiceIdx;
      var isLocal = playerId === localId;
      var delta = 0;

      if (isCorrect) {
        var orderIdx = Math.min(roundCorrectCount, ORDER_POINTS.length - 1);
        roundCorrectCount += 1;
        st.answerOrder = orderIdx;
        st.result = 'correct';
        st.streak += 1;

        delta = ORDER_POINTS[orderIdx];
        if (orderIdx === 0 && (phaseTime <= 1.45 || st.streak >= 2)) {
          delta += FIRST_BONUS;
        }
        st.lastDelta = delta;
        st.scoreFlash = 0.45;
        st.scoreFlashColor = orderIdx === 0 ? '#FFE600' : '#00FF9D';

        if (authoritative && typeof api.addScore === 'function') {
          api.addScore(playerId, delta);
        }
        // Sync local display score
        for (var i = 0; i < players.length; i++) {
          if (players[i].id === playerId) {
            if (authoritative) {
              st.score = Number(players[i].score) || Math.max(0, st.score + delta);
              st.lastSeenApiScore = st.score;
            }
            break;
          }
        }

        var btnRect = CHOICE_RECTS[choiceIdx];
        var cardPt = getPlayerCardCenter(playerId);
        if (isLocal) {
          lastLocalResult = 'correct';
          lastRoundRewardText = '+' + delta + (orderIdx === 0 ? ' \u0130LK!' : '');
          lastRoundRewardColor = orderIdx === 0 ? '#FFE600' : '#00FF9D';
          if (st.streak >= 2) {
            safeSfx('combo', st.streak);
          } else {
            safeSfx('good');
          }
          spawnSparkles(btnRect.x + btnRect.w / 2, btnRect.y + btnRect.h / 2, '#00FF9D', 14);
          if (typeof api.burst === 'function') {
            api.burst(btnRect.x + btnRect.w / 2, btnRect.y + btnRect.h / 2, '#00FF9D', 14);
          }
          if (typeof api.popup === 'function') {
            api.popup(btnRect.x + btnRect.w / 2, btnRect.y - 6, '+' + delta, orderIdx === 0 ? '#FFE600' : '#00FF9D');
          }
        } else {
          spawnSparkles(cardPt.x, cardPt.y, '#00FF9D', 6);
          if (typeof api.popup === 'function') {
            api.popup(cardPt.x, CARDS_Y - 8, '+' + delta, '#00FF9D');
          }
        }
      } else {
        st.result = 'wrong';
        st.streak = 0;
        delta = WRONG_PENALTY;
        st.lastDelta = delta;
        st.scoreFlash = 0.45;
        st.scoreFlashColor = '#FF3366';

        if (authoritative && typeof api.addScore === 'function') {
          api.addScore(playerId, delta);
        }
        for (var j = 0; j < players.length; j++) {
          if (players[j].id === playerId) {
            if (authoritative) {
              st.score = Number(players[j].score) || Math.max(0, st.score + delta);
              st.lastSeenApiScore = st.score;
            }
            break;
          }
        }

        var wRect = CHOICE_RECTS[choiceIdx];
        var wCardPt = getPlayerCardCenter(playerId);
        if (isLocal) {
          lastLocalResult = 'wrong';
          lastRoundRewardText = String(WRONG_PENALTY);
          lastRoundRewardColor = '#FF3366';
          safeSfx('bad');
          if (typeof api.shake === 'function') {
            api.shake(5);
          }
          if (typeof api.burst === 'function') {
            api.burst(wRect.x + wRect.w / 2, wRect.y + wRect.h / 2, '#FF3366', 10);
          }
          if (typeof api.popup === 'function') {
            api.popup(wRect.x + wRect.w / 2, wRect.y - 6, String(WRONG_PENALTY), '#FF3366');
          }
        } else {
          if (typeof api.popup === 'function') {
            api.popup(wCardPt.x, CARDS_Y - 8, String(WRONG_PENALTY), '#FF3366');
          }
        }
      }

      // If everyone answered, finish choose phase early
      if (haveAllPlayersAnswered()) {
        if (isHost && typeof api.sendAction === 'function') {
          api.sendAction({ type: 'phase', phase: 'reveal', round: roundNum });
        }
        enterRevealPhase();
      }
    }

    function handleLocalChoice(choiceIdx) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (phase !== 'choose') return;
      if (choiceIdx < 0 || choiceIdx > 3) return;
      var localSt = ensurePlayerState(localId);
      if (!localSt || localSt.answered) return;

      btnPress[choiceIdx] = 1;

      if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'guess', choiceIdx: choiceIdx, round: roundNum });
      }

      applyGuess(localId, choiceIdx, isHost);
    }

    // ==================== LIFECYCLE ====================

    function start() {
      started = true;
      destroyed = false;
      elapsed = 0;
      animTime = 0;
      currentTimeLeft = duration;
      sparkles = [];
      btnPress = [0, 0, 0, 0];
      stateById = {};
      initStars();

      for (var i = 0; i < players.length; i++) {
        ensurePlayerState(players[i].id, i);
      }

      buildRound(1);
      safeSfx('start');
    }

    function update(dt, timeLeft) {
      if (destroyed || !started) return;
      var safeDt = clamp(Number(dt) || 0, 0, 0.1);
      animTime += safeDt;
      elapsed += safeDt;

      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay UI animations
      for (var b = 0; b < 4; b++) {
        if (btnPress[b] > 0) btnPress[b] = Math.max(0, btnPress[b] - safeDt * 6);
      }
      if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - safeDt * 4.2);
      if (revealBounce > 0) revealBounce = Math.max(0, revealBounce - safeDt * 3.4);

      for (var sp = sparkles.length - 1; sp >= 0; sp--) {
        var pt = sparkles[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 180 * safeDt;
        if (pt.life <= 0) sparkles.splice(sp, 1);
      }

      // Sync player scores & timers
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id, i);
        if (!st) continue;
        st.slotIndex = i;

        if (st.statusFlash > 0) st.statusFlash = Math.max(0, st.statusFlash - safeDt);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);

        var apiScore = Number(pl.score) || 0;
        if (!isHost && apiScore !== st.lastSeenApiScore) {
          var diff = apiScore - st.lastSeenApiScore;
          st.score = apiScore;
          st.lastSeenApiScore = apiScore;
          st.scoreFlash = 0.45;
          st.scoreFlashColor = diff > 0 ? '#00FF9D' : '#FF3366';
          if (pl.id !== localId && phase === 'choose' && !st.answered) {
            st.answered = true;
            st.result = diff > 0 ? 'correct' : 'wrong';
            st.statusFlash = 0.45;
            if (diff > 0) {
              st.streak += 1;
              roundCorrectCount += 1;
            } else {
              st.streak = 0;
            }
          }
        } else if (isHost) {
          st.score = apiScore;
          st.lastSeenApiScore = apiScore;
        }
      }

      if (currentTimeLeft <= 0) return;

      // Advance phase state machine
      phaseTime += safeDt;

      if (phase === 'memorize') {
        if (phaseTime >= phaseDuration) {
          enterFlashPhase();
        }
      } else if (phase === 'flash') {
        if (phaseTime >= phaseDuration) {
          enterChoosePhase();
        }
      } else if (phase === 'choose') {
        // Host runs active bot AI
        if (isHost) {
          for (var bi = 0; bi < players.length; bi++) {
            var bpl = players[bi];
            if (!bpl.isBot) continue;
            var bst = ensurePlayerState(bpl.id, bi);
            if (!bst || bst.answered) continue;
            bst.botDelay -= safeDt;
            if (bst.botDelay <= 0) {
              applyGuess(bpl.id, bst.botChoiceIdx, true);
              if (phase !== 'choose') break;
            }
          }
        }

        if (phase === 'choose' && (phaseTime >= phaseDuration || (!isHost && haveAllPlayersAnswered()))) {
          enterRevealPhase();
        }
      } else if (phase === 'reveal') {
        if (phaseTime >= phaseDuration && currentTimeLeft > 0.35) {
          buildRound(roundNum + 1);
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      if (phase !== 'choose') return;

      for (var i = 0; i < CHOICE_RECTS.length; i++) {
        var r = CHOICE_RECTS[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          handleLocalChoice(i);
          return;
        }
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!action) return;

      if (action.type === 'guess') {
        if (!playerId || playerId === localId) return;
        if (typeof action.choiceIdx !== 'number') return;
        if (typeof action.round === 'number' && action.round !== roundNum) return;
        applyGuess(playerId, Math.floor(action.choiceIdx), isHost);
      } else if (!isHost && action.type === 'phase' && action.phase === 'reveal') {
        if (typeof action.round !== 'number' || action.round === roundNum) {
          if (phase === 'choose') enterRevealPhase();
        }
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (phase !== 'choose') return;
      var k = String(key || '').toLowerCase();
      if (k === '1' || k === 'q') {
        handleLocalChoice(0);
      } else if (k === '2' || k === 'w') {
        handleLocalChoice(1);
      } else if (k === '3' || k === 'a') {
        handleLocalChoice(2);
      } else if (k === '4' || k === 's') {
        handleLocalChoice(3);
      }
    }

    function destroy() {
      destroyed = true;
      sparkles = [];
      bgStars = [];
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx) {
      ctx.fillStyle = '#121024';
      ctx.fillRect(0, 0, LOGICAL_W, 140);
      drawDitherBand(ctx, 0, 140, LOGICAL_W, 64, '#121024', '#1B1936');
      ctx.fillStyle = '#1B1936';
      ctx.fillRect(0, 204, LOGICAL_W, 232);
      drawDitherBand(ctx, 0, 436, LOGICAL_W, 64, '#1B1936', '#121024');
      ctx.fillStyle = '#121024';
      ctx.fillRect(0, 500, LOGICAL_W, LOGICAL_H - 500);

      // Subtle 32-bit pixel grid
      ctx.fillStyle = 'rgba(179, 102, 255, 0.05)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }

      // Ambient neon pixels
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(animTime * 3.1 + st.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }
      ctx.globalAlpha = 1;
    }

    function renderTopBand(ctx) {
      var localSt = ensurePlayerState(localId);
      var streak = localSt ? localSt.streak : 0;

      var phaseColor = '#B366FF';
      var phaseLabel = 'EZBERLE!';
      var phaseRatio = 1;

      if (phase === 'memorize') {
        phaseColor = '#B366FF';
        phaseLabel = 'EZBERLE!';
        phaseRatio = 1 - clamp(phaseTime / Math.max(0.1, phaseDuration), 0, 1);
      } else if (phase === 'flash') {
        phaseColor = '#FFFFFF';
        phaseLabel = 'G\u0130ZLEN\u0130YOR...';
        phaseRatio = 1 - clamp(phaseTime / Math.max(0.05, phaseDuration), 0, 1);
      } else if (phase === 'choose') {
        phaseColor = '#FFE600';
        phaseLabel = 'HANG\u0130S\u0130 KAYBOLDU?';
        phaseRatio = 1 - clamp(phaseTime / Math.max(0.1, phaseDuration), 0, 1);
      } else {
        phaseColor = '#00FF9D';
        phaseLabel = 'SONU\u00c7';
        phaseRatio = 1 - clamp(phaseTime / Math.max(0.1, phaseDuration), 0, 1);
      }

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', phaseColor, '#090A14');

      // Corner pixel studs
      ctx.fillStyle = phaseColor;
      ctx.fillRect(TOP_X + 4, TOP_Y + 4, 4, 4);
      ctx.fillRect(TOP_X + TOP_W - 8, TOP_Y + 4, 4, 4);

      // Row 1 (y = 24): Round & item count + Streak badge
      var roundText = 'TUR #' + roundNum + ' \u2022 ' + roundSpec.count + ' E\u015eYA';
      drawText(ctx, roundText, TOP_X + 12, TOP_Y + 14, 10, '#F4F6FF', 'left', '#090A14');

      // Streak pill (right side)
      var badgeW = 84;
      var badgeH = 16;
      var badgeX = TOP_X + TOP_W - badgeW - 10;
      var badgeY = TOP_Y + 6;
      var hotStreak = streak >= 2;
      ctx.fillStyle = '#090A14';
      ctx.fillRect(badgeX - 1, badgeY - 1, badgeW + 2, badgeH + 2);
      ctx.fillStyle = hotStreak ? '#35250B' : '#12152A';
      ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
      ctx.fillStyle = hotStreak ? '#FFE600' : '#414C82';
      ctx.fillRect(badgeX, badgeY, badgeW, 2);
      ctx.fillRect(badgeX, badgeY + badgeH - 2, badgeW, 2);
      ctx.fillRect(badgeX, badgeY, 2, badgeH);
      ctx.fillRect(badgeX + badgeW - 2, badgeY, 2, badgeH);
      drawText(
        ctx,
        'SER\u0130 x' + streak,
        badgeX + badgeW / 2,
        badgeY + badgeH / 2 + 0.5,
        8.5,
        hotStreak ? '#FFE600' : '#9AA6D1',
        'center',
        '#090A14'
      );

      // Row 2 (y = 40): Phase label & phase remaining time
      drawText(ctx, phaseLabel, TOP_X + 12, TOP_Y + 32, 9.5, phaseColor, 'left', '#090A14');
      var remPhase = Math.max(0, phaseDuration - phaseTime);
      var rightInfo = phase === 'reveal' && lastRoundRewardText
        ? lastRoundRewardText
        : remPhase.toFixed(1) + 's';
      var rightColor = phase === 'reveal' && lastRoundRewardText
        ? lastRoundRewardColor
        : '#D8E0FF';
      drawText(ctx, rightInfo, TOP_X + TOP_W - 12, TOP_Y + 32, 9.5, rightColor, 'right', '#090A14');

      // Row 3 (y = 52..64): Segmented pixel phase bar
      var barX = TOP_X + 12;
      var barY = TOP_Y + 44;
      var barW = TOP_W - 24;
      var barH = 12;

      ctx.fillStyle = '#0B0D1A';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#364073';
      ctx.fillRect(barX, barY, barW, 2);
      ctx.fillRect(barX, barY + barH - 2, barW, 2);
      ctx.fillRect(barX, barY, 2, barH);
      ctx.fillRect(barX + barW - 2, barY, 2, barH);

      var fillW = Math.round((barW - 6) * clamp(phaseRatio, 0, 1));
      if (fillW > 0) {
        ctx.fillStyle = phaseColor;
        ctx.fillRect(barX + 3, barY + 3, fillW, barH - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(barX + 3, barY + 3, fillW, 2);
      }
    }

    function renderShowcase(ctx) {
      var borderCol = phase === 'memorize'
        ? '#B366FF'
        : (phase === 'choose' ? '#FFE600' : (phase === 'reveal' ? '#00FF9D' : '#FFFFFF'));

      drawBox(ctx, SHOW_X, SHOW_Y, SHOW_W, SHOW_H, '#14172D', borderCol, '#090A14');

      // Inner showcase ambient header strip
      ctx.fillStyle = '#1D2142';
      ctx.fillRect(SHOW_X + 5, SHOW_Y + 5, SHOW_W - 10, 22);
      ctx.fillStyle = '#2F386B';
      ctx.fillRect(SHOW_X + 5, SHOW_Y + 26, SHOW_W - 10, 2);

      var headerText = 'S\u0130MGELER\u0130 AKLINDA TUT!';
      var headerColor = '#D5A6FF';
      if (phase === 'flash') {
        headerText = '\u2726 B\u0130R S\u0130MGE KAYBOLUYOR... \u2726';
        headerColor = '#FFFFFF';
      } else if (phase === 'choose') {
        headerText = roundShuffled
          ? 'YERLER DE\u011e\u0130\u015eT\u0130! KAYIBI SE\u00c7!'
          : 'KAYIP S\u0130MGEY\u0130 A\u015eA\u011eIDAN SE\u00c7!';
        headerColor = '#FFE600';
      } else if (phase === 'reveal') {
        headerText = 'KAYIP S\u0130MGE: ' + ITEMS[missingItemIdx].name.toUpperCase() + '!';
        headerColor = '#00FF9D';
      }
      drawText(ctx, headerText, SHOW_X + SHOW_W / 2, SHOW_Y + 16, 9, headerColor, 'center', '#090A14');

      // Render pedestals
      for (var i = 0; i < displaySlots.length; i++) {
        var slot = displaySlots[i];
        var isMissingPedestal = slot.isMissingSlot && (phase === 'choose' || phase === 'reveal');
        var isRevealing = slot.isMissingSlot && phase === 'reveal';
        var pulse = 0.5 + 0.5 * Math.sin(animTime * 11 + i * 0.7);

        // Pedestal container
        var pedFill = '#1C2042';
        var pedBorder = '#3E4B8A';
        if (phase === 'memorize') {
          pedFill = '#201C45';
          pedBorder = pulse > 0.6 ? '#B366FF' : '#6A47B5';
        } else if (isRevealing) {
          pedFill = '#14382B';
          pedBorder = pulse > 0.5 ? '#00FF9D' : '#FFE600';
        } else if (isMissingPedestal) {
          pedFill = '#301C3D';
          pedBorder = pulse > 0.5 ? '#FFE600' : '#B366FF';
        }

        drawBox(ctx, slot.x, slot.y, slot.w, slot.h, pedFill, pedBorder, '#090A14');

        // Glowing pedestal base platform (neon pixel plinth)
        var baseW = slot.w - 14;
        var baseX = slot.x + 7;
        var baseY = slot.y + 56;
        ctx.fillStyle = isRevealing ? '#00FF9D' : (isMissingPedestal ? '#FFE600' : '#2E386B');
        ctx.fillRect(baseX, baseY, baseW, 5);
        ctx.fillStyle = isRevealing ? '#B8FFE5' : (isMissingPedestal ? '#FFF6AA' : '#5868B5');
        ctx.fillRect(baseX + 2, baseY, baseW - 4, 2);

        // Subtle Bayer-dithered spotlight behind icon + stepped contact shadow
        var cx = Math.round(slot.x + slot.w / 2);
        if (isRevealing) {
          drawDitherRadial(ctx, cx, slot.y + 30, 26, '#00FF9D', 0.36);
        } else if (isMissingPedestal) {
          drawDitherRadial(ctx, cx, slot.y + 30, 26, '#FFE600', 0.22 + pulse * 0.16);
        }
        drawContactShadow(ctx, cx, slot.y + 53, 18, 4);

        var spriteScale = 3.5; // 42x42px crisp 12x12 sprite
        var spriteSize = Math.round(12 * spriteScale);
        var bobY = isRevealing
          ? -Math.round(Math.sin(revealBounce * Math.PI) * 6)
          : (phase === 'memorize' ? Math.round(Math.sin(animTime * 4.5 + i) * 1.5) : 0);
        var sx = Math.round(cx - spriteSize / 2);
        var sy = Math.round(slot.y + 10 + bobY);

        if (isRevealing) {
          var revItem = ITEMS[missingItemIdx];
          drawSpriteGrid(ctx, revItem.grid, sx, sy, spriteScale);
          drawText(ctx, revItem.name, cx, slot.y + 74, 8.5, '#00FF9D', 'center', '#090A14');
        } else if (isMissingPedestal) {
          var qBob = Math.round(Math.sin(animTime * 8) * 2);
          drawSpriteGrid(ctx, SPRITE_QUESTION, sx, sy + qBob, spriteScale);
          drawText(ctx, '? KAYIP', cx, slot.y + 74, 8.5, '#FFE600', 'center', '#090A14');
        } else if (slot.itemIdx >= 0 && ITEMS[slot.itemIdx]) {
          var item = ITEMS[slot.itemIdx];
          drawSpriteGrid(ctx, item.grid, sx, sy, spriteScale);
          drawText(ctx, item.name, cx, slot.y + 74, 8.5, '#E4EBFF', 'center', '#090A14');
        }
      }

      // Curtain flash overlay during 0.22s transition
      if (phase === 'flash' || flashAlpha > 0.01) {
        var alpha = phase === 'flash'
          ? clamp(0.85 * Math.sin((phaseTime / Math.max(0.05, phaseDuration)) * Math.PI), 0.15, 0.92)
          : flashAlpha * 0.45;
        ctx.save();
        ctx.fillStyle = 'rgba(179, 102, 255, ' + alpha.toFixed(3) + ')';
        ctx.fillRect(SHOW_X + 3, SHOW_Y + 3, SHOW_W - 6, SHOW_H - 6);

        // Crisp horizontal pixel scan bars
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (alpha * 0.45).toFixed(3) + ')';
        for (var syLine = SHOW_Y + 10; syLine < SHOW_Y + SHOW_H - 8; syLine += 12) {
          ctx.fillRect(SHOW_X + 6, syLine, SHOW_W - 12, 3);
        }
        ctx.restore();
      }
    }

    function renderChoiceButtons(ctx) {
      var localSt = ensurePlayerState(localId);
      var showChoices = phase === 'choose' || phase === 'reveal';

      for (var i = 0; i < CHOICE_RECTS.length; i++) {
        var r = CHOICE_RECTS[i];
        var pressOffset = Math.round(btnPress[i] * 3);
        var by = r.y + pressOffset;

        if (!showChoices) {
          // Locked sleek buttons during memorize/flash
          drawBox(ctx, r.x, by, r.w, r.h, '#161930', '#313966', '#090A14');
          ctx.fillStyle = '#0D1022';
          ctx.fillRect(r.x + 12, by + 15, 46, 46);
          ctx.fillStyle = '#283059';
          ctx.fillRect(r.x + 12, by + 15, 46, 2);
          ctx.fillRect(r.x + 12, by + 59, 46, 2);
          drawText(ctx, '?', r.x + 35, by + 39, 20, '#5A669E', 'center', '#090A14');
          drawText(ctx, 'HAZIRLAN', r.x + 104, by + 39, 9.5, '#6874AD', 'center', '#090A14');

          // Key hint pill
          ctx.fillStyle = '#252C52';
          ctx.fillRect(r.x + r.w - 22, by + 6, 16, 14);
          drawText(ctx, r.keyNum, r.x + r.w - 14, by + 13.5, 8.5, '#8A96C9', 'center', null);
          continue;
        }

        var itemIdx = choiceItemIndices[i];
        var item = ITEMS[itemIdx] || ITEMS[0];
        var isPickedByLocal = Boolean(localSt && localSt.answered && localSt.choiceIdx === i);
        var isCorrectChoice = i === correctChoiceIdx;

        var fillCol = '#1D2245';
        var borderCol = '#4F5FA3';
        var nameCol = '#FFFFFF';
        var stamp = '';
        var stampCol = '#00FF9D';

        if (phase === 'reveal') {
          if (isCorrectChoice) {
            fillCol = '#123B2B';
            borderCol = '#00FF9D';
            nameCol = '#00FF9D';
            stamp = '\u2713';
            stampCol = '#00FF9D';
          } else if (isPickedByLocal) {
            fillCol = '#3A1525';
            borderCol = '#FF3366';
            nameCol = '#FF8AA8';
            stamp = '\u2717';
            stampCol = '#FF3366';
          } else {
            fillCol = '#14172E';
            borderCol = '#2C345E';
            nameCol = '#7582B8';
          }
        } else {
          // choose phase
          if (isPickedByLocal) {
            if (localSt.result === 'correct') {
              fillCol = '#123B2B';
              borderCol = '#00FF9D';
              nameCol = '#00FF9D';
              stamp = '\u2713';
              stampCol = '#00FF9D';
            } else {
              fillCol = '#3A1525';
              borderCol = '#FF3366';
              nameCol = '#FF8AA8';
              stamp = '\u2717';
              stampCol = '#FF3366';
            }
          } else if (localSt && localSt.answered) {
            fillCol = '#161A33';
            borderCol = '#323B6B';
            nameCol = '#8B96C7';
          } else {
            borderCol = '#B366FF';
          }
        }

        drawBox(ctx, r.x, by, r.w, r.h, fillCol, borderCol, '#090A14');

        // Top glossy pixel highlight bar
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(r.x + 3, by + 3, r.w - 6, 6);

        // Recessed icon frame on left
        var iconBoxX = r.x + 11;
        var iconBoxY = by + 15;
        var iconBoxS = 46;
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(iconBoxX, iconBoxY, iconBoxS, iconBoxS);
        ctx.fillStyle = isCorrectChoice && phase === 'reveal' ? '#00FF9D' : '#39457A';
        ctx.fillRect(iconBoxX, iconBoxY, iconBoxS, 2);
        ctx.fillRect(iconBoxX, iconBoxY + iconBoxS - 2, iconBoxS, 2);
        ctx.fillRect(iconBoxX, iconBoxY, 2, iconBoxS);
        ctx.fillRect(iconBoxX + iconBoxS - 2, iconBoxY, 2, iconBoxS);

        // 12x12 pixel sprite inside button (42x42px)
        drawSpriteGrid(ctx, item.grid, iconBoxX + 2, iconBoxY + 2, 3.5);

        // Key badge in top-right (1/2/3/4)
        var kbX = r.x + r.w - 22;
        var kbY = by + 6;
        ctx.fillStyle = '#0B0D1A';
        ctx.fillRect(kbX - 1, kbY - 1, 18, 16);
        ctx.fillStyle = stamp ? stampCol : '#2E3769';
        ctx.fillRect(kbX, kbY, 16, 14);
        drawText(
          ctx,
          stamp || r.keyNum,
          kbX + 8,
          kbY + 7.5,
          9,
          stamp ? '#090A14' : '#D5DFFF',
          'center',
          null
        );

        // Item Turkish name centered in right portion
        drawText(ctx, item.name, r.x + 104, by + 39, 11.5, nameCol, 'center', '#090A14');

        // Subtle secondary key hint bottom-right
        drawText(ctx, r.keyAlt, r.x + r.w - 13, by + r.h - 11, 7.5, '#6D7AB0', 'center', '#090A14');
      }
    }

    function renderPlayerCards(ctx) {
      // Compute live rankings
      var sorted = players.slice().sort(function (a, b) {
        var sa = ensurePlayerState(a.id);
        var sb = ensurePlayerState(b.id);
        return (sb ? sb.score : 0) - (sa ? sa.score : 0);
      });
      var rankMap = {};
      for (var rk = 0; rk < sorted.length; rk++) {
        rankMap[sorted[rk].id] = rk + 1;
      }

      var count = Math.min(4, players.length);
      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id, i);
        var cx = CARDS_START_X + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var midX = cx + CARD_W / 2;
        var pColor = getPlayerColor(pl, i);
        var rank = rankMap[pl.id] || (i + 1);

        var isCorrect = st && st.result === 'correct';
        var isWrong = st && st.result === 'wrong';

        var cardBorder = isCorrect
          ? '#00FF9D'
          : (isWrong ? '#FF3366' : (pl.isLocal ? '#B366FF' : '#3A4478'));
        var cardFill = isCorrect
          ? '#132C24'
          : (isWrong ? '#2E1420' : '#1B1E38');

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top neon player accent bar
        ctx.fillStyle = pColor;
        ctx.fillRect(cx + 3, cy + 3, CARD_W - 6, 3);

        // Top row (y = cy + 13): Rank + streak badge
        if (rank === 1) {
          drawSpriteGrid(ctx, SPRITE_CROWN, cx + 6, cy + 8, 1.5);
          drawText(ctx, '1', cx + 22, cy + 13, 8.5, '#FFE600', 'left', '#090A14');
        } else {
          var rkCol = rank === 2 ? '#00F0FF' : '#9AA6D1';
          drawText(ctx, '#' + rank, cx + 14, cy + 13, 8.5, rkCol, 'center', '#090A14');
        }

        if (st && st.streak >= 2) {
          drawText(ctx, 'x' + st.streak, cx + CARD_W - 8, cy + 13, 8, '#FFE600', 'right', '#090A14');
        }

        // Player Avatar (p.avatarId, 28x28 centered)
        var avSize = 28;
        var avX = Math.round(midX - avSize / 2);
        var avY = cy + 21;
        ctx.fillStyle = isCorrect ? '#00FF9D' : (isWrong ? '#FF3366' : '#0D0E1B');
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          var avatarIdx = typeof pl.avatarId === 'number' ? pl.avatarId : i;
          api.drawAvatar(ctx, avatarIdx, avX, avY, avSize);
        }

        // Player Name (at least 7 chars so Vortex/BipBop/Mavi never clip)
        var dispName = pl.isLocal ? 'SEN' : truncateName(pl.name, 7);
        drawText(
          ctx,
          dispName,
          midX,
          cy + 61,
          8.5,
          pl.isLocal ? '#FFE600' : '#F4F6FF',
          'center',
          '#090A14'
        );

        // Live Score
        var scVal = st ? st.score : (Number(pl.score) || 0);
        var scCol = st && st.scoreFlash > 0 ? st.scoreFlashColor : pColor;
        drawText(ctx, String(scVal), midX, cy + 77, 14, scCol, 'center', '#090A14');

        // Status pill (DOGRU ✓ / YANLIS ✗ / ...)
        var pillX = cx + 6;
        var pillY = cy + 89;
        var pillW = CARD_W - 12;
        var pillH = 16;
        var statusTxt = '...';
        var statusCol = '#8E99C7';
        var pillBg = '#0F1224';
        var pillEdge = '#2E3663';

        if (isCorrect) {
          statusTxt = 'DO\u011eRU \u2713';
          statusCol = '#00FF9D';
          pillBg = '#0E2D20';
          pillEdge = '#00FF9D';
        } else if (isWrong) {
          statusTxt = 'YANLI\u015e \u2717';
          statusCol = '#FF3366';
          pillBg = '#30101D';
          pillEdge = '#FF3366';
        }

        ctx.fillStyle = pillBg;
        ctx.fillRect(pillX, pillY, pillW, pillH);
        ctx.fillStyle = pillEdge;
        ctx.fillRect(pillX, pillY, pillW, 1);
        ctx.fillRect(pillX, pillY + pillH - 1, pillW, 1);
        drawText(ctx, statusTxt, midX, pillY + pillH / 2 + 0.5, 7.5, statusCol, 'center', '#090A14');
      }
    }

    function renderSparkles(ctx) {
      for (var i = 0; i < sparkles.length; i++) {
        var pt = sparkles[i];
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    function render(ctx) {
      if (destroyed) return;
      enforceCrisp(ctx);
      renderBackground(ctx);
      renderTopBand(ctx);
      renderShowcase(ctx);
      renderChoiceButtons(ctx);
      renderPlayerCards(ctx);
      renderSparkles(ctx);
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onRemoteAction: onRemoteAction,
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
      duration: GAME_DURATION,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
