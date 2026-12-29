/* Lemon Interactive - Social Box
 * Mini Game 10: İkiz Kartlar (Hafıza)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'ikiz-kartlar';
  var GAME_NUMBER = '10';
  var GAME_TITLE = '\u0130kiz Kartlar';
  var GAME_GENRE = 'Haf\u0131za';
  var GAME_DURATION = 55;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = '4x4 kartlarda ayn\u0131 simge \u00e7iftlerini bul, kombo yap!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Exact 4x4 Pixel Card Grid Geometry:
  // x: 16 + 4*76 + 3*8 = 344
  // y: 88 + 4*94 + 3*8 = 488
  var GRID_COLS = 4;
  var GRID_ROWS = 4;
  var CARD_COUNT = 16;
  var PAIR_COUNT = 8;
  var CARD_W = 76;
  var CARD_H = 94;
  var GAP_X = 8;
  var GAP_Y = 8;
  var GRID_X = 16;
  var GRID_Y = 88;

  // Timing & Scoring Constants
  var PREVIEW_DURATION = 1.0;
  var MISMATCH_DURATION = 0.55;
  var BOARD_CLEAR_DURATION = 0.9;
  var BOARD_BONUS = 35;

  // Top Band & Bottom Player Cards Geometry
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var BOT_X = 10;
  var BOT_Y = 504;
  var BOT_W = 340;
  var BOT_H = 122;
  var P_CARD_W = 166;
  var P_CARD_H = 58;
  var P_GAP_X = 8;
  var P_GAP_Y = 6;

  // Bot AI Specs: exact memory capacities & move intervals
  var BOT_CONFIG = {
    easy: { memCap: 2, minDelay: 1.7, maxDelay: 2.4, previewPeek: 0, tag: 'KOL', color: '#00FF9D' },
    normal: { memCap: 4, minDelay: 1.25, maxDelay: 1.85, previewPeek: 1, tag: 'NOR', color: '#FFE600' },
    hard: { memCap: 6, minDelay: 0.95, maxDelay: 1.45, previewPeek: 2, tag: 'ZOR', color: '#FF3366' }
  };

  // Crisp pixel '?' glyph (7x9) for card backs (font-independent)
  var QUESTION_GLYPH = [
    '.#####.',
    '##...##',
    '.....##',
    '....##.',
    '...##..',
    '...##..',
    '.......',
    '...##..',
    '...##..'
  ];

  // 8 Distinct High-Contrast 12x12 Pixel Art Symbols
  var SYMBOLS = [
    {
      id: 'limon',
      label: 'L\u0130MON',
      accent: '#FFE600',
      tint: '#2A2912',
      labelColor: '#FFF599',
      palette: {
        K: '#0B0C18',
        Y: '#FFE600',
        H: '#FFF9B0',
        S: '#CC9900',
        G: '#00FF9D',
        D: '#009E60',
        W: '#FFFFFF'
      },
      rows: [
        '......KKGGK.',
        '.....KGGDGK.',
        '...KKKYYYYKK',
        '..KYYHHHHYYK',
        '.KYHWYYYYYSK',
        '.KYYYYYYYYYK',
        'KYYYYYYYYYSK',
        'KYYYYYYYYSSK',
        '.KYYYYYSSSK.',
        '..KYYSSSSK..',
        '...KKSSKK...',
        '.....KK.....'
      ]
    },
    {
      id: 'simsek',
      label: '\u015e\u0130M\u015eEK',
      accent: '#00F0FF',
      tint: '#102838',
      labelColor: '#99F8FF',
      palette: {
        K: '#0B0C18',
        C: '#00F0FF',
        W: '#FFFFFF',
        B: '#0088CC'
      },
      rows: [
        '......KKKKK.',
        '.....KCCCCK.',
        '....KCCWWCK.',
        '...KCCWWCBK.',
        '..KCCWWKKKKK',
        '.KCCWWWWCCBK',
        '.KKKKKWWCCK.',
        '....KWWCBK..',
        '...KWWCBK...',
        '..KWWCBK....',
        '..KWCBK.....',
        '...KKK......'
      ]
    },
    {
      id: 'yakut',
      label: 'YAKUT',
      accent: '#FF3366',
      tint: '#331324',
      labelColor: '#FFA6BD',
      palette: {
        K: '#0B0C18',
        R: '#FF3366',
        P: '#FF85A6',
        W: '#FFFFFF',
        D: '#A80036'
      },
      rows: [
        '...KKKKKK...',
        '..KWWPPPRK..',
        '.KPWWPPRRDK.',
        'KPPWWPPRRDDK',
        'KRRRRRRRRDDK',
        'KRRRRRRRRDDK',
        '.KPRRRRDRDK.',
        '..KPRRDRDK..',
        '...KPRDDK...',
        '....KRDK....',
        '.....KK.....',
        '............'
      ]
    },
    {
      id: 'yonca',
      label: 'YONCA',
      accent: '#00FF9D',
      tint: '#102E24',
      labelColor: '#99FFD6',
      palette: {
        K: '#0B0C18',
        G: '#00FF9D',
        W: '#CCFFEA',
        D: '#009E60'
      },
      rows: [
        '..KKK..KKK..',
        '.KGGGK.KGGK.',
        'KGWGGK.KGGDK',
        'KGGGGKKGGDDK',
        '.KKGDDDDGKK.',
        '..KGGGGGGK..',
        '.KWGGDDGGDK.',
        '.KGGGDDGGDK.',
        '..KKKDDKKK..',
        '.....KDK....',
        '....KDK.....',
        '....KK......'
      ]
    },
    {
      id: 'yildiz',
      label: 'YILDIZ',
      accent: '#FFE9A8',
      tint: '#2C2245',
      labelColor: '#FFFFFF',
      palette: {
        K: '#0B0C18',
        Y: '#FFD447',
        W: '#FFFFFF',
        S: '#D98A00'
      },
      rows: [
        '.....KK.....',
        '....KWWK....',
        '....KWYK....',
        'KKKKKWWKKKKK',
        'KYYYYWWYYYYK',
        '.KYYWWWWYYK.',
        '..KYYYYYYK..',
        '..KYYSSYYK..',
        '.KYYK..KYYK.',
        '.KSSK..KSSK.',
        '.KKK....KKK.',
        '............'
      ]
    },
    {
      id: 'iksir',
      label: '\u0130KS\u0130R',
      accent: '#B366FF',
      tint: '#25153B',
      labelColor: '#DFB8FF',
      palette: {
        K: '#0B0C18',
        C: '#C98A4B',
        G: '#B8E0FF',
        P: '#B366FF',
        W: '#FFFFFF',
        D: '#6C22CC'
      },
      rows: [
        '....KKKK....',
        '....KCCK....',
        '...KKCCKK...',
        '..KKGWWGKK..',
        '...KGGGGK...',
        '..KGGGGGGK..',
        '.KPPWWPPPPK.',
        'KPPWPPPPPPDK',
        'KPPWPPPPPPDK',
        'KPPPPPPPDDDK',
        '.KPPPDDDDDK.',
        '..KKKKKKKK..'
      ]
    },
    {
      id: 'kalkan',
      label: 'KALKAN',
      accent: '#4D96FF',
      tint: '#13223D',
      labelColor: '#A8CCFF',
      palette: {
        K: '#0B0C18',
        S: '#A8C8FF',
        B: '#4D96FF',
        W: '#FFFFFF',
        D: '#1B4F9E'
      },
      rows: [
        '.KKKKKKKKKK.',
        'KSSSSWWSSSSK',
        'KSBBWWWWBBSK',
        'KSBBWWWWBBSK',
        'KSBWWWWWWBSK',
        'KSBBWWWWBBSK',
        'KSBBWWWWBBSK',
        '.KSBBWWBBSK.',
        '..KSBBBBSDK.',
        '...KBBBDK...',
        '....KDDK....',
        '.....KK.....'
      ]
    },
    {
      id: 'alev',
      label: 'ALEV',
      accent: '#FF7722',
      tint: '#341A12',
      labelColor: '#FFB885',
      palette: {
        K: '#0B0C18',
        O: '#FF7722',
        Y: '#FFE600',
        W: '#FFFFFF',
        R: '#FF3344'
      },
      rows: [
        '......KK....',
        '.....KOOOK..',
        '..K.KOOOOOK.',
        '.KOKOOYYOOK.',
        '.KOOYYYYOOK.',
        '.KOOYYWYYOOK',
        '.KROYYWYYORK',
        '.KROOYYYOORK',
        '.KRRYYYYYRRK',
        '..KRROOORRK.',
        '...KRRRRRK..',
        '....KKKKK...'
      ]
    }
  ];

  // Safe pixel UI helpers (use window.LemonBox when available with clean fallbacks)
  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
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
    ctx.strokeStyle = border || '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(ix + 1, iy + 1, iw - 2, ih - 2);
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    var px = Math.round(size || 14);
    ctx.save();
    ctx.font = '900 ' + px + 'px "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    var str = String(text);
    if (outlineColor) {
      var off = Math.max(1, Math.round(px * 0.12));
      ctx.fillStyle = outlineColor;
      ctx.fillText(str, x - off, y);
      ctx.fillText(str, x + off, y);
      ctx.fillText(str, x, y - off);
      ctx.fillText(str, x, y + off);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function drawSprite(ctx, sprite, x, y, scale) {
    var s = Math.max(1, Math.round(scale || 4));
    var rows = sprite.rows;
    var pal = sprite.palette;
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function drawPixelGlyph(ctx, rows, x, y, scale, color) {
    ctx.fillStyle = color;
    var s = Math.max(1, Math.round(scale || 2));
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        if (row.charAt(c) === '#') {
          ctx.fillRect(ox + c * s, oy + r * s, s, s);
        }
      }
    }
  }

  function createSeededRng(seedVal) {
    var a = (seedVal >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    var h = 2166136261;
    var s = String(str || 'lemon');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function clamp(v, lo, hi) {
    if (v < lo) return lo;
    if (v > hi) return hi;
    return v;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'Oyuncu');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1) + '.';
  }

  function cardRect(index) {
    var col = index % GRID_COLS;
    var row = Math.floor(index / GRID_COLS);
    return {
      x: GRID_X + col * (CARD_W + GAP_X),
      y: GRID_Y + row * (CARD_H + GAP_Y),
      w: CARD_W,
      h: CARD_H
    };
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var baseSeed = typeof api.seed === 'number' ? (api.seed >>> 0) : hashString(api.seed || 'ikiz-kartlar');
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;

    var destroyed = false;
    var started = false;
    var finished = false;
    var elapsed = 0;
    var lastTimeLeft = duration;

    // Visual juice state
    var accentFlash = 0;
    var goldFlash = 0;
    var redFlash = 0;
    var kbCursor = -1; // hidden until keyboard navigation is used

    // Ambient floating pixel sparkles
    var bgStars = [];
    var bgRng = createSeededRng(baseSeed ^ 0x9E3779B9);
    var starColors = ['#B366FF', '#00F0FF', '#FFE600', '#FF3366', '#4D96FF'];
    for (var sIdx = 0; sIdx < 24; sIdx++) {
      bgStars.push({
        x: Math.floor(bgRng() * LOGICAL_W),
        y: Math.floor(bgRng() * LOGICAL_H),
        size: bgRng() < 0.3 ? 3 : 2,
        speed: 6 + bgRng() * 14,
        phase: bgRng() * Math.PI * 2,
        color: starColors[Math.floor(bgRng() * starColors.length)]
      });
    }

    // Per-player parallel boards
    var boards = {};
    var playerById = {};

    function safeSfx(name) {
      if (api.sfx && typeof api.sfx[name] === 'function') {
        try {
          api.sfx[name]();
        } catch (err) {
          // Ignore audio errors on restricted devices
        }
      }
    }

    function safeBurst(x, y, color, count) {
      if (typeof api.burst === 'function') {
        api.burst(x, y, color, count);
      }
    }

    function safePopup(x, y, text, color) {
      if (typeof api.popup === 'function') {
        api.popup(x, y, text, color);
      }
    }

    function safeShake(power) {
      if (typeof api.shake === 'function') {
        api.shake(power);
      }
    }

    function nextBotDelay(difficulty, rngFn) {
      var cfg = BOT_CONFIG[difficulty] || BOT_CONFIG.normal;
      var r = typeof rngFn === 'function' ? rngFn() : Math.random();
      return cfg.minDelay + r * (cfg.maxDelay - cfg.minDelay);
    }

    function createShuffledCards(boardNum) {
      var rng = createSeededRng(baseSeed + boardNum * 2654435761);
      var deck = [];
      for (var sym = 0; sym < PAIR_COUNT; sym++) {
        deck.push(sym);
        deck.push(sym);
      }
      for (var i = deck.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = deck[i];
        deck[i] = deck[j];
        deck[j] = tmp;
      }
      var cards = [];
      for (var k = 0; k < CARD_COUNT; k++) {
        cards.push({
          symbol: deck[k],
          state: 'hidden', // 'hidden' | 'open' | 'matched'
          flip: 1, // starts visible during 1.0s preview
          matchFlash: 0,
          shake: 0,
          pop: 0
        });
      }
      return cards;
    }

    function seedBotPreviewMemory(board, player) {
      if (!player || !player.isBot) return;
      var cfg = BOT_CONFIG[player.difficulty] || BOT_CONFIG.normal;
      board.botMemory = [];
      if (cfg.previewPeek <= 0) return;
      var rng = createSeededRng(baseSeed + hashString(player.id) + board.boardNum * 7919);
      var chosen = {};
      var added = 0;
      var attempts = 0;
      while (added < cfg.previewPeek && attempts < 24) {
        attempts++;
        var idx = Math.floor(rng() * CARD_COUNT);
        if (chosen[idx]) continue;
        chosen[idx] = true;
        board.botMemory.push({ index: idx, symbol: board.cards[idx].symbol });
        added++;
      }
    }

    function initBoardForPlayer(player, boardNum) {
      var bNum = boardNum || 1;
      var existing = boards[player.id];
      var cards = createShuffledCards(bNum);
      var botRng = createSeededRng(baseSeed + hashString(player.id) + bNum * 131);
      var board = {
        playerId: player.id,
        boardNum: bNum,
        cards: cards,
        pairsFound: 0,
        combo: existing ? existing.combo : 0,
        bestCombo: existing ? existing.bestCombo : 0,
        openIndices: [],
        mismatchPair: [],
        mismatchTimer: 0,
        previewTimer: PREVIEW_DURATION,
        previewNotified: false,
        boardClearTimer: 0,
        score: existing ? existing.score : (typeof player.score === 'number' ? player.score : 0),
        botMemory: [],
        botTimer: nextBotDelay(player.difficulty, botRng),
        botRng: botRng,
        lastMatchTime: -10
      };
      if (bNum === 1) {
        board.combo = 0;
        board.bestCombo = 0;
      }
      seedBotPreviewMemory(board, player);
      boards[player.id] = board;
      return board;
    }

    function rememberCard(board, player, index) {
      if (!player || !player.isBot) return;
      var cfg = BOT_CONFIG[player.difficulty] || BOT_CONFIG.normal;
      if (cfg.memCap <= 0) return;
      var sym = board.cards[index].symbol;
      var mem = board.botMemory;
      for (var i = mem.length - 1; i >= 0; i--) {
        if (mem[i].index === index) {
          mem.splice(i, 1);
        }
      }
      mem.push({ index: index, symbol: sym });
      while (mem.length > cfg.memCap) {
        mem.shift();
      }
    }

    function forgetIndices(board, i1, i2) {
      var mem = board.botMemory;
      for (var i = mem.length - 1; i >= 0; i--) {
        if (mem[i].index === i1 || mem[i].index === i2) {
          mem.splice(i, 1);
        }
      }
    }

    function getDisplayScore(player) {
      if (typeof player.score === 'number') return player.score;
      var b = boards[player.id];
      return b ? b.score : 0;
    }

    function closeMismatchPair(board) {
      if (board.mismatchPair.length === 0) return;
      for (var i = 0; i < board.mismatchPair.length; i++) {
        var idx = board.mismatchPair[i];
        var card = board.cards[idx];
        if (card && card.state === 'open') {
          card.state = 'hidden';
          card.shake = 0;
        }
      }
      board.mismatchPair = [];
      board.mismatchTimer = 0;
    }

    function addScoreForPlayer(playerId, delta) {
      var b = boards[playerId];
      if (b) {
        b.score += delta;
      }
      if ((isHost || playerId === localId) && typeof api.addScore === 'function') {
        api.addScore(playerId, delta);
      }
    }

    function applyFlip(playerId, index, isLocalTap) {
      if (destroyed || finished) return false;
      var board = boards[playerId];
      var player = playerById[playerId];
      if (!board || !player) return false;
      if (typeof index !== 'number' || index < 0 || index >= CARD_COUNT) return false;
      index = Math.floor(index);

      // Ignore flips during 1.0s preview or board clear celebration
      if (board.previewTimer > 0 || board.boardClearTimer > 0) return false;

      var targetCard = board.cards[index];
      if (!targetCard || targetCard.state !== 'hidden') return false;

      // Early 3rd-card tap during mismatch window:
      // close previous mismatched pair immediately and open new card
      if (board.mismatchTimer > 0 && board.mismatchPair.length > 0) {
        closeMismatchPair(board);
      }

      if (board.openIndices.length >= 2) return false;

      // Open the card
      targetCard.state = 'open';
      targetCard.pop = 0.85;
      board.openIndices.push(index);
      rememberCard(board, player, index);

      var isLocalView = (playerId === localId);
      var rect = cardRect(index);
      var cx = rect.x + CARD_W / 2;
      var cy = rect.y + CARD_H / 2;

      if (board.openIndices.length === 1) {
        if (isLocalView) {
          safeSfx('tap');
        }
        return true;
      }

      // Two cards are now open -> check pair!
      var i1 = board.openIndices[0];
      var i2 = board.openIndices[1];
      var c1 = board.cards[i1];
      var c2 = board.cards[i2];

      if (c1.symbol === c2.symbol) {
        // MATCH! +20 + combo*10 (combo starts at 0: 1st +20, 2nd +30, 3rd +40...)
        c1.state = 'matched';
        c2.state = 'matched';
        c1.matchFlash = 1.0;
        c2.matchFlash = 1.0;
        c1.pop = 1.0;
        c2.pop = 1.0;
        board.openIndices = [];
        board.pairsFound += 1;

        var delta = 20 + board.combo * 10;
        board.combo += 1;
        if (board.combo > board.bestCombo) {
          board.bestCombo = board.combo;
        }
        board.lastMatchTime = elapsed;

        addScoreForPlayer(playerId, delta);
        forgetIndices(board, i1, i2);

        if (isLocalView) {
          var r1 = cardRect(i1);
          var r2 = cardRect(i2);
          var symInfo = SYMBOLS[c1.symbol];
          safeSfx('combo');
          safeBurst(r1.x + CARD_W / 2, r1.y + CARD_H / 2, symInfo.accent, 14);
          safeBurst(r2.x + CARD_W / 2, r2.y + CARD_H / 2, symInfo.accent, 14);
          var popColor = board.combo >= 2 ? '#FFE600' : '#00FF9D';
          safePopup(cx, cy - 10, '+' + delta, popColor);
          if (board.combo >= 2) {
            safePopup(cx, cy + 16, 'KOMBO x' + board.combo, '#FFE600');
          }
          safeShake(1.4 + Math.min(board.combo, 4) * 0.55);
          accentFlash = Math.min(0.32, 0.14 + board.combo * 0.04);
        }

        // Board complete (8/8) -> +35 TABLO BONUSU & short celebration
        if (board.pairsFound >= PAIR_COUNT) {
          addScoreForPlayer(playerId, BOARD_BONUS);
          board.boardClearTimer = BOARD_CLEAR_DURATION;
          if (isLocalView) {
            safeSfx('win');
            safeBurst(GRID_X + 80, GRID_Y + 120, '#FFE600', 18);
            safeBurst(GRID_X + 248, GRID_Y + 120, '#00F0FF', 18);
            safeBurst(GRID_X + 164, GRID_Y + 260, '#00FF9D', 22);
            safeBurst(GRID_X + 164, GRID_Y + 190, '#B366FF', 18);
            safePopup(180, 260, '+' + BOARD_BONUS + ' TABLO!', '#FFE600');
            safeShake(4.2);
            goldFlash = 0.45;
          }
        }
      } else {
        // MISMATCH -> keep visible 0.55s, reset combo
        board.openIndices = [];
        board.mismatchPair = [i1, i2];
        board.mismatchTimer = MISMATCH_DURATION;
        board.combo = 0;
        c1.shake = 1.0;
        c2.shake = 1.0;
        if (isLocalView) {
          safeSfx('bad');
          safeShake(2.2);
          redFlash = 0.24;
        }
      }

      return true;
    }

    function chooseBotFlipIndex(board) {
      var mem = board.botMemory;
      var cards = board.cards;
      var available = [];
      var inMemMap = {};

      for (var m = 0; m < mem.length; m++) {
        var entry = mem[m];
        if (cards[entry.index] && cards[entry.index].state === 'hidden') {
          inMemMap[entry.index] = true;
        }
      }

      for (var i = 0; i < CARD_COUNT; i++) {
        if (cards[i].state === 'hidden') {
          available.push(i);
        }
      }
      if (available.length === 0) return -1;

      if (board.openIndices.length === 1) {
        // Try to match the currently open card from memory
        var firstIdx = board.openIndices[0];
        var firstSym = cards[firstIdx].symbol;
        for (var j = 0; j < mem.length; j++) {
          var cand = mem[j];
          if (cand.index !== firstIdx && cand.symbol === firstSym && cards[cand.index].state === 'hidden') {
            return cand.index;
          }
        }
      } else if (board.openIndices.length === 0) {
        // Look for any known matching pair in memory
        var seenBySym = {};
        for (var k = 0; k < mem.length; k++) {
          var item = mem[k];
          if (cards[item.index].state !== 'hidden') continue;
          if (typeof seenBySym[item.symbol] === 'number' && seenBySym[item.symbol] !== item.index) {
            return item.index;
          }
          seenBySym[item.symbol] = item.index;
        }
      }

      // Prefer exploring an unknown hidden card not yet in memory
      var unknown = [];
      for (var u = 0; u < available.length; u++) {
        if (!inMemMap[available[u]]) {
          unknown.push(available[u]);
        }
      }
      var pool = unknown.length > 0 ? unknown : available;
      return pool[Math.floor(board.botRng() * pool.length)];
    }

    function updateBoardAnimations(board, dt) {
      var previewActive = board.previewTimer > 0;
      for (var i = 0; i < CARD_COUNT; i++) {
        var card = board.cards[i];
        var targetFlip = (previewActive || card.state === 'open' || card.state === 'matched') ? 1 : 0;
        var flipSpeed = targetFlip === 1 ? 10.5 : 8.5;
        if (card.flip < targetFlip) {
          card.flip = Math.min(targetFlip, card.flip + dt * flipSpeed);
        } else if (card.flip > targetFlip) {
          card.flip = Math.max(targetFlip, card.flip - dt * flipSpeed);
        }

        if (card.matchFlash > 0) {
          card.matchFlash = Math.max(0, card.matchFlash - dt * 2.4);
        }
        if (card.shake > 0) {
          card.shake = Math.max(0, card.shake - dt * 3.0);
        }
        if (card.pop > 0) {
          card.pop = Math.max(0, card.pop - dt * 4.8);
        }
      }
    }

    function updateSingleBoard(player, board, dt) {
      if (board.previewTimer > 0) {
        board.previewTimer = Math.max(0, board.previewTimer - dt);
        if (board.previewTimer === 0 && !board.previewNotified) {
          board.previewNotified = true;
          if (player.id === localId) {
            safeSfx('tap');
          }
          if (player.isBot) {
            board.botTimer = nextBotDelay(player.difficulty, board.botRng);
          }
        }
      } else if (board.boardClearTimer > 0) {
        board.boardClearTimer = Math.max(0, board.boardClearTimer - dt);
        if (board.boardClearTimer === 0) {
          initBoardForPlayer(player, board.boardNum + 1);
          if (player.id === localId) {
            safeSfx('start');
          }
          return;
        }
      } else if (board.mismatchTimer > 0) {
        board.mismatchTimer = Math.max(0, board.mismatchTimer - dt);
        if (board.mismatchTimer === 0) {
          closeMismatchPair(board);
        }
      }

      // Bot AI step (Host executes bots; Guests receive mirrored bot flips)
      if (isHost && player.isBot && board.previewTimer <= 0 && board.boardClearTimer <= 0 && board.mismatchTimer <= 0) {
        board.botTimer -= dt;
        if (board.botTimer <= 0) {
          var moveIdx = chooseBotFlipIndex(board);
          if (moveIdx >= 0) {
            var didFlip = applyFlip(player.id, moveIdx, false);
            if (didFlip && typeof api.sendAction === 'function') {
              api.sendAction({ type: 'flip', index: moveIdx, botId: player.id });
            }
          }
          board.botTimer = nextBotDelay(player.difficulty, board.botRng);
        }
      }

      updateBoardAnimations(board, dt);
    }

    function start() {
      if (started) return;
      started = true;
      destroyed = false;
      finished = false;
      elapsed = 0;
      lastTimeLeft = duration;
      boards = {};
      playerById = {};

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        playerById[p.id] = p;
        initBoardForPlayer(p, 1);
      }

      safeSfx('start');
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      if (!started) {
        start();
      }
      var safeDt = clamp(dt || 0, 0, 0.1);
      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        lastTimeLeft = Math.max(0, timeLeft);
      } else {
        lastTimeLeft = Math.max(0, lastTimeLeft - safeDt);
      }

      if (accentFlash > 0) accentFlash = Math.max(0, accentFlash - safeDt * 1.4);
      if (goldFlash > 0) goldFlash = Math.max(0, goldFlash - safeDt * 1.3);
      if (redFlash > 0) redFlash = Math.max(0, redFlash - safeDt * 1.8);

      for (var s = 0; s < bgStars.length; s++) {
        var st = bgStars[s];
        st.y -= st.speed * safeDt;
        if (st.y < -4) {
          st.y = LOGICAL_H + 4;
        }
      }

      if (finished) return;

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var b = boards[p.id];
        if (b) {
          updateSingleBoard(p, b, safeDt);
        }
      }

      if (lastTimeLeft <= 0 && !finished) {
        finished = true;
        if (typeof api.finish === 'function') {
          api.finish();
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || finished || !started) return;
      var pid = playerId || localId;
      if (pid !== localId) {
        return;
      }
      if (x < GRID_X || y < GRID_Y) return;
      if (x > GRID_X + GRID_COLS * CARD_W + (GRID_COLS - 1) * GAP_X) return;
      if (y > GRID_Y + GRID_ROWS * CARD_H + (GRID_ROWS - 1) * GAP_Y) return;

      for (var i = 0; i < CARD_COUNT; i++) {
        var rect = cardRect(i);
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
          kbCursor = -1;
          var flipped = applyFlip(localId, i, true);
          if (flipped && typeof api.sendAction === 'function') {
            api.sendAction({ type: 'flip', index: i });
          }
          break;
        }
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || finished || !started) return;
      if (!action || action.type !== 'flip') return;
      var targetId = action.botId ? action.botId : playerId;
      if (!targetId || targetId === localId) return;
      if (action.botId && isHost) return;
      applyFlip(targetId, action.index, false);
    }

    function onKeyDown(key) {
      if (destroyed || finished || !started) return;
      if (kbCursor < 0) kbCursor = 0;
      if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        var colR = kbCursor % GRID_COLS;
        if (colR < GRID_COLS - 1) kbCursor += 1;
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        var colL = kbCursor % GRID_COLS;
        if (colL > 0) kbCursor -= 1;
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        if (kbCursor + GRID_COLS < CARD_COUNT) kbCursor += GRID_COLS;
      } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        if (kbCursor - GRID_COLS >= 0) kbCursor -= GRID_COLS;
      } else if (key === 'Enter' || key === ' ') {
        var flipped = applyFlip(localId, kbCursor, true);
        if (flipped && typeof api.sendAction === 'function') {
          api.sendAction({ type: 'flip', index: kbCursor });
        }
      }
    }

    function renderBackground(ctx) {
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle indigo pixel grid texture
      ctx.fillStyle = 'rgba(179, 102, 255, 0.05)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Soft indigo horizon band behind card grid
      ctx.fillStyle = '#171933';
      ctx.fillRect(10, 82, 340, 412);
      ctx.strokeStyle = '#2A2F5C';
      ctx.lineWidth = 2;
      ctx.strokeRect(11, 83, 338, 410);

      // Drifting pixel stars
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.22 + 0.28 * (0.5 + 0.5 * Math.sin(elapsed * 2.4 + st.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
        ctx.restore();
      }
    }

    function renderTopBand(ctx, board) {
      var previewActive = board && board.previewTimer > 0;
      var clearActive = board && board.boardClearTimer > 0;
      var comboVal = board ? board.combo : 0;
      var boardNum = board ? board.boardNum : 1;
      var pairsFound = board ? board.pairsFound : 0;

      var borderColor = GAME_ACCENT;
      if (clearActive) {
        borderColor = Math.floor(elapsed * 12) % 2 === 0 ? '#FFE600' : '#00FF9D';
      } else if (previewActive) {
        borderColor = Math.floor(elapsed * 10) % 2 === 0 ? '#FFE600' : '#B366FF';
      }

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', borderColor, '#080914');

      // Inner top bevel line
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(TOP_X + 3, TOP_Y + 3, TOP_W - 6, 3);

      if (clearActive) {
        drawText(ctx, 'TABLO ' + boardNum + ' TAMAM!', 180, TOP_Y + 23, 13, '#00FF9D', 'center', '#0B0C18');
        drawText(ctx, '+' + BOARD_BONUS + ' TABLO BONUSU!', 180, TOP_Y + 46, 15, '#FFE600', 'center', '#0B0C18');
        return;
      }

      if (previewActive) {
        // Left: board number, Center: pulsing EZBERLE!, Right: 0/8
        drawText(ctx, 'TABLO ' + boardNum, 68, TOP_Y + 29, 12, '#FFE600', 'center', '#0B0C18');
        drawText(ctx, pairsFound + '/8', 292, TOP_Y + 29, 14, '#00FF9D', 'center', '#0B0C18');

        var pulse = Math.floor(elapsed * 10) % 2 === 0 ? '#FFE600' : '#FFFFFF';
        drawBox(ctx, 122, TOP_Y + 10, 116, 36, '#2E1A52', '#FFE600', '#0B0C18');
        drawText(ctx, 'EZBERLE!', 180, TOP_Y + 28, 15, pulse, 'center', '#0B0C18');

        // Shrinking 1.0s countdown bar at bottom of top band
        var ratio = clamp(board.previewTimer / PREVIEW_DURATION, 0, 1);
        var barX = TOP_X + 12;
        var barY = TOP_Y + 51;
        var barW = TOP_W - 24;
        var barH = 7;
        ctx.fillStyle = '#0D0E1F';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = ratio > 0.35 ? '#FFE600' : '#FF3366';
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * ratio), barH - 2);
        return;
      }

      // Normal active play header: 3 crisp non-overlapping columns
      ctx.fillStyle = '#2E3466';
      ctx.fillRect(123, TOP_Y + 10, 2, TOP_H - 20);
      ctx.fillRect(235, TOP_Y + 10, 2, TOP_H - 20);

      // Col 1: TABLO N + 8 mini pair indicator pips
      drawText(ctx, 'TABLO ' + boardNum, 68, TOP_Y + 24, 12, '#FFE600', 'center', '#0B0C18');
      var pipsTotalW = 8 * 7 + 7 * 3; // 77px
      var pipStartX = Math.round(68 - pipsTotalW / 2);
      var pipY = TOP_Y + 42;
      for (var pIdx = 0; pIdx < PAIR_COUNT; pIdx++) {
        var filled = pIdx < pairsFound;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(pipStartX + pIdx * 10, pipY, 7, 7);
        ctx.fillStyle = filled ? '#00FF9D' : '#2C325E';
        ctx.fillRect(pipStartX + pIdx * 10 + 1, pipY + 1, 5, 5);
      }

      // Col 2: Bulunan Çift (0/8)
      drawText(ctx, '\u00c7\u0130FT', 180, TOP_Y + 20, 9, '#9AA4D6', 'center', '#0B0C18');
      drawText(ctx, pairsFound + '/8', 180, TOP_Y + 44, 18, '#00FF9D', 'center', '#0B0C18');

      // Col 3: Art arda Kombo (KOMBO xN)
      if (comboVal >= 2) {
        var glowCol = Math.floor(elapsed * 8) % 2 === 0 ? '#FFE600' : '#FF3366';
        drawBox(ctx, 244, TOP_Y + 7, 96, TOP_H - 14, '#2F1D47', glowCol, '#0B0C18');
      }
      drawText(ctx, 'KOMBO', 292, TOP_Y + 20, 9, comboVal > 0 ? '#FFE600' : '#9AA4D6', 'center', '#0B0C18');
      var comboColor = comboVal >= 3 ? '#FFE600' : (comboVal > 0 ? '#00F0FF' : '#7E87B8');
      drawText(ctx, 'x' + comboVal, 292, TOP_Y + 44, 18, comboColor, 'center', '#0B0C18');
    }

    function renderCardBack(ctx, w, h, isFocused) {
      var hw = w / 2;
      var hh = h / 2;
      var border = isFocused ? '#FFE600' : '#5360A8';
      drawBox(ctx, -hw, -hh, w, h, '#242A52', border, '#0A0B18');

      // Inner bevel panel
      ctx.fillStyle = '#1C2042';
      ctx.fillRect(-hw + 5, -hh + 5, w - 10, h - 10);

      // Corner pixel rivets
      ctx.fillStyle = '#6A78C9';
      ctx.fillRect(-hw + 8, -hh + 8, 3, 3);
      ctx.fillRect(hw - 11, -hh + 8, 3, 3);
      ctx.fillRect(-hw + 8, hh - 11, 3, 3);
      ctx.fillRect(hw - 11, hh - 11, 3, 3);

      // Stepped pixel diamond frame
      ctx.strokeStyle = '#8246D9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(24, 0);
      ctx.lineTo(0, 28);
      ctx.lineTo(-24, 0);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#2B1D52';
      ctx.fillRect(-10, -14, 20, 28);

      // Pixel '?' glyph (7x9 at scale 3 -> 21x27)
      drawPixelGlyph(ctx, QUESTION_GLYPH, -10.5, -13.5, 3, '#D7B2FF');
      // Subtle neon yellow pixel glint dot at top-left of diamond
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(-2, -31, 4, 4);
      ctx.fillRect(-2, 27, 4, 4);
    }

    function renderCardFront(ctx, w, h, card, isMismatch, isFocused) {
      var hw = w / 2;
      var hh = h / 2;
      var sym = SYMBOLS[card.symbol];
      var isMatched = card.state === 'matched';

      var border = sym.accent;
      var fill = sym.tint;
      if (isMismatch) {
        border = '#FF3366';
        fill = '#3B1422';
      } else if (isMatched) {
        border = card.matchFlash > 0.25 ? '#FFFFFF' : '#00FF9D';
        fill = sym.tint;
      } else if (isFocused) {
        border = '#FFE600';
      }

      drawBox(ctx, -hw, -hh, w, h, fill, border, '#0A0B18');

      // Subtle inner highlight strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(-hw + 4, -hh + 4, w - 8, 3);

      // Dark backing badge behind sprite for max contrast
      ctx.fillStyle = 'rgba(11, 12, 24, 0.55)';
      ctx.fillRect(-hw + 8, -hh + 9, w - 16, 56);

      // Crisp 12x12 pixel art sprite at scale 4 (48x48)
      drawSprite(ctx, sym, -24, -hh + 13, 4);

      // Label strip at bottom of card
      ctx.fillStyle = 'rgba(11, 12, 24, 0.65)';
      ctx.fillRect(-hw + 5, hh - 24, w - 10, 18);
      drawText(ctx, sym.label, 0, hh - 15, 9, isMatched ? '#00FF9D' : sym.labelColor, 'center', '#0B0C18');

      // Locked matched corner check pip & soft veil
      if (isMatched) {
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(hw - 12, -hh + 5, 7, 7);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(hw - 10, -hh + 7, 3, 3);
        if (card.matchFlash > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (card.matchFlash * 0.48).toFixed(3) + ')';
          ctx.fillRect(-hw + 2, -hh + 2, w - 4, h - 4);
        }
      }
    }

    function renderGrid(ctx, board) {
      if (!board) return;
      var mismatchLookup = {};
      for (var m = 0; m < board.mismatchPair.length; m++) {
        mismatchLookup[board.mismatchPair[m]] = true;
      }

      for (var i = 0; i < CARD_COUNT; i++) {
        var card = board.cards[i];
        var rect = cardRect(i);
        var cx = rect.x + rect.w / 2;
        var cy = rect.y + rect.h / 2;
        var isMismatch = Boolean(mismatchLookup[i]);
        var isFocused = (kbCursor === i);

        var shakeX = 0;
        if (card.shake > 0) {
          shakeX = Math.sin(elapsed * 55 + i) * 3.5 * card.shake;
        }

        // Smooth retro horizontal flip transform
        var flipAngle = card.flip * Math.PI;
        var scaleX = Math.max(0.06, Math.abs(Math.cos(flipAngle)));
        var popScale = 1 + card.pop * 0.07;

        ctx.save();
        ctx.translate(Math.round(cx + shakeX), Math.round(cy));
        ctx.scale(scaleX * popScale, popScale);
        if (card.flip >= 0.5) {
          renderCardFront(ctx, rect.w, rect.h, card, isMismatch, isFocused);
        } else {
          renderCardBack(ctx, rect.w, rect.h, isFocused);
        }
        ctx.restore();
      }
    }

    function renderBottomPlayerCards(ctx) {
      // Determine current leader score (must be > 0 to show crown highlight)
      var topScore = 0;
      for (var k = 0; k < players.length; k++) {
        var sc = getDisplayScore(players[k]);
        if (sc > topScore) topScore = sc;
      }

      for (var i = 0; i < 4; i++) {
        var col = i % 2;
        var row = Math.floor(i / 2);
        var cx = BOT_X + col * (P_CARD_W + P_GAP_X);
        var cy = BOT_Y + row * (P_CARD_H + P_GAP_Y);
        var p = players[i];

        if (!p) {
          drawBox(ctx, cx, cy, P_CARD_W, P_CARD_H, '#15172E', '#2B3057', '#090A14');
          drawText(ctx, '---', cx + P_CARD_W / 2, cy + P_CARD_H / 2, 10, '#4E568A', 'center');
          continue;
        }

        var b = boards[p.id];
        var score = getDisplayScore(p);
        var pairs = b ? b.pairsFound : 0;
        var combo = b ? b.combo : 0;
        var isLocal = (p.id === localId);
        var isLeader = topScore > 0 && score === topScore;

        var fill = isLocal ? '#211E42' : '#181B33';
        var border = isLeader ? '#FFE600' : (isLocal ? '#00F0FF' : '#3C4478');
        drawBox(ctx, cx, cy, P_CARD_W, P_CARD_H, fill, border, '#080914');

        // Avatar (36x36)
        var avX = cx + 8;
        var avY = cy + 11;
        ctx.fillStyle = '#0D0E1F';
        ctx.fillRect(avX - 1, avY - 1, 38, 38);
        if (typeof api.drawAvatar === 'function') {
          try {
            api.drawAvatar(ctx, p.avatarId, avX, avY, 36);
          } catch (err) {
            ctx.fillStyle = isLocal ? '#00F0FF' : '#B366FF';
            ctx.fillRect(avX, avY, 36, 36);
          }
        } else {
          ctx.fillStyle = isLocal ? '#00F0FF' : '#B366FF';
          ctx.fillRect(avX, avY, 36, 36);
        }

        // Right text column
        var tx = cx + 51;
        var rx = cx + P_CARD_W - 8;

        // Top row: Player name + compact role/difficulty tag
        var displayName = truncateName(p.name || ('P' + (i + 1)), 8);
        drawText(ctx, displayName, tx, cy + 15, 10, isLocal ? '#FFFFFF' : '#D2D8FA', 'left', '#0B0C18');

        var tagText = '';
        var tagColor = '#9AA4D6';
        if (isLocal) {
          tagText = 'SEN';
          tagColor = '#00F0FF';
        } else if (p.isBot) {
          var cfg = BOT_CONFIG[p.difficulty] || BOT_CONFIG.normal;
          tagText = cfg.tag;
          tagColor = cfg.color;
        }
        if (tagText) {
          drawText(ctx, tagText, rx, cy + 15, 8, tagColor, 'right', '#0B0C18');
        }

        // Middle row: pairs (X/8), combo (xN), live score
        drawText(ctx, pairs + '/8', tx, cy + 33, 10, '#00FF9D', 'left', '#0B0C18');
        drawText(ctx, 'x' + combo, tx + 32, cy + 33, 10, combo > 0 ? '#FFE600' : '#58608F', 'left', '#0B0C18');
        drawText(ctx, String(score), rx, cy + 33, 13, isLeader ? '#FFE600' : '#FFFFFF', 'right', '#0B0C18');

        // Bottom mini progress bar (current board pairsFound / 8)
        var pbX = tx;
        var pbY = cy + 45;
        var pbW = P_CARD_W - 59; // 107px
        var pbH = 6;
        ctx.fillStyle = '#0D0E1F';
        ctx.fillRect(pbX, pbY, pbW, pbH);
        var ratio = clamp(pairs / PAIR_COUNT, 0, 1);
        if (ratio > 0) {
          ctx.fillStyle = isLocal ? '#00F0FF' : '#B366FF';
          if (pairs >= PAIR_COUNT) ctx.fillStyle = '#00FF9D';
          ctx.fillRect(pbX + 1, pbY + 1, Math.round((pbW - 2) * ratio), pbH - 2);
        }
      }
    }

    function render(ctx) {
      if (destroyed) return;
      var localBoard = boards[localId];
      if (!localBoard && players.length > 0) {
        localBoard = boards[players[0].id];
      }

      renderBackground(ctx);
      renderTopBand(ctx, localBoard);
      renderGrid(ctx, localBoard);
      renderBottomPlayerCards(ctx);

      // Subtle tactile feedback screen flashes
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.4).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (goldFlash > 0) {
        ctx.fillStyle = 'rgba(255, 230, 0, ' + (goldFlash * 0.24).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (accentFlash > 0) {
        ctx.fillStyle = 'rgba(179, 102, 255, ' + (accentFlash * 0.22).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
    }

    function destroy() {
      destroyed = true;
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
