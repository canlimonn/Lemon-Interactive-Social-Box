/* Lemon Interactive - Social Box
 * Mini Game 18: Blok Sayaci (Tahmin)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'blok-sayaci';
  var GAME_NUMBER = '18';
  var GAME_TITLE = 'Blok Sayac\u0131';
  var GAME_GENRE = 'Tahmin';
  var GAME_DURATION = 35;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = '2 saniye parlayan k\u00fcpleri say, +/- tu\u015flar\u0131yla en yak\u0131n tahmini yap!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Round configuration (5 fast rounds inside 35s)
  var TOTAL_ROUNDS = 5;
  var SHOW_DURATION = 2.0;
  var GUESS_DURATION = 3.0;
  var REVEAL_DURATION = 1.0;
  var ALL_LOCKED_GRACE = 0.22;

  var GRID_COLS = 6;
  var GRID_ROWS = 5;
  var GRID_TOTAL = GRID_COLS * GRID_ROWS; // 30 cells

  var MIN_GUESS = 1;
  var MAX_GUESS = GRID_TOTAL;
  var DEFAULT_GUESS = 12;

  // Escalating cube count ranges per round (T1..T5)
  var ROUND_RANGES = [
    { min: 7, max: 11 },
    { min: 10, max: 14 },
    { min: 12, max: 17 },
    { min: 15, max: 20 },
    { min: 17, max: 23 }
  ];

  // Scoring rules
  var SCORE_EXACT = 35;
  var SCORE_DIFF_1 = 24;
  var SCORE_DIFF_2 = 16;
  var SCORE_DIFF_4 = 8;
  var BONUS_CLOSEST = 10;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var STAGE_X = 16;
  var STAGE_Y = 84;
  var STAGE_W = 328;
  var STAGE_H = 242;

  var CELL_W = 46;
  var CELL_H = 36;
  var CELL_GAP_X = 6;
  var CELL_GAP_Y = 5;
  var GRID_W = GRID_COLS * CELL_W + (GRID_COLS - 1) * CELL_GAP_X; // 306
  var GRID_START_X = Math.round((LOGICAL_W - GRID_W) / 2); // 27
  var GRID_START_Y = 116; // 116..316 inside stage 84..326

  // Counter & Lock Panel (y:336..502, x:16..344)
  var CTRL_ROW_Y = 340;
  var CTRL_ROW_H = 78;
  var BTN_M5 = { x: 16, y: CTRL_ROW_Y, w: 56, h: CTRL_ROW_H, delta: -5, label: '-5', color: '#FF3366', dark: '#541428', fill: '#2B1424' };
  var BTN_M1 = { x: 74, y: CTRL_ROW_Y, w: 64, h: CTRL_ROW_H, delta: -1, label: '-1', color: '#FF9933', dark: '#5C320D', fill: '#2A1D14' };
  var GUESS_BOX = { x: 140, y: CTRL_ROW_Y, w: 80, h: CTRL_ROW_H };
  var BTN_P1 = { x: 222, y: CTRL_ROW_Y, w: 64, h: CTRL_ROW_H, delta: 1, label: '+1', color: '#00FF9D', dark: '#0B5238', fill: '#112B26' };
  var BTN_P5 = { x: 288, y: CTRL_ROW_Y, w: 56, h: CTRL_ROW_H, delta: 5, label: '+5', color: '#00F0FF', dark: '#0B4B5C', fill: '#112736' };
  var STEP_BUTTONS = [BTN_M5, BTN_M1, BTN_P1, BTN_P5];

  var LOCK_BTN = { x: 16, y: 430, w: 328, h: 72 };

  // Bottom 4-player cards (y:514..626, x:10..350)
  var CARDS_Y = 514;
  var CARD_W = 80;
  var CARD_H = 112;
  var CARD_GAP = 6;

  // Player fallback accent colors
  var SLOT_COLORS = ['#00F0FF', '#FFE600', '#FF3366', '#00FF9D'];

  // Vivid 32-bit 3D cube color themes
  var CUBE_THEMES = [
    { name: 'cyan', top: '#9BF9FF', front: '#00F0FF', side: '#009BB5', deep: '#005A70', glow: 'rgba(0, 240, 255, 0.35)' },
    { name: 'yellow', top: '#FFF7A8', front: '#FFE600', side: '#CC9900', deep: '#7A5400', glow: 'rgba(255, 230, 0, 0.35)' },
    { name: 'magenta', top: '#FFA1BA', front: '#FF3366', side: '#B81444', deep: '#6B0A28', glow: 'rgba(255, 51, 102, 0.35)' },
    { name: 'emerald', top: '#A3FFD8', front: '#00FF9D', side: '#00B36B', deep: '#00613A', glow: 'rgba(0, 255, 157, 0.35)' },
    { name: 'violet', top: '#DFBAFF', front: '#B366FF', side: '#7A33CC', deep: '#471880', glow: 'rgba(179, 102, 255, 0.35)' },
    { name: 'orange', top: '#FFD19E', front: '#FF9933', side: '#CC5E00', deep: '#783400', glow: 'rgba(255, 153, 51, 0.35)' }
  ];

  // Mini 7x5 Pixel Art Crown for #1 leader
  var SPRITE_CROWN = {
    palette: {
      K: '#090A14',
      Y: '#FFE600',
      H: '#FFF9B8',
      O: '#FF9933'
    },
    rows: [
      'K..K..K',
      'KYKYKYK',
      'KYHYHYK',
      'KOOOOOK',
      '.KKKKK.'
    ]
  };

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

  function drawPixelRing(ctx, cx, cy, r, col, thicknessPx) {
    if (window.PixelArt && typeof window.PixelArt.strokePixelCircle === 'function') {
      window.PixelArt.strokePixelCircle(ctx, cx, cy, r, col, thicknessPx || 4);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    var outer2 = (gr + 0.5) * (gr + 0.5);
    var inner2 = Math.max(0, gr - 1.5) * Math.max(0, gr - 1.5);
    ctx.fillStyle = col || '#00F0FF';
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        var d2 = dx * dx + dy * dy;
        if (d2 <= outer2 && d2 >= inner2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function drawTileRect(ctx, x, y, w, h, tileName, fallbackCol) {
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = fallbackCol || '#121024';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Safe wrappers for window.LemonBox helpers
  function getBoxHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      return window.LemonBox.drawPixelBox;
    }
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      return function (ctx, x, y, w, h, fill, border, shadow) {
        window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow);
      };
    }
    return function (ctx, x, y, w, h, fill, border, shadow) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      if (shadow) {
        ctx.fillStyle = shadow;
        ctx.fillRect(rx + 2, ry + 3, rw, rh);
      }
      ctx.fillStyle = border || '#3A4478';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = fill || '#1B1936';
      ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    };
  }

  function getTextHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      return window.LemonBox.drawPixelText;
    }
    return function (ctx, text, x, y, size, color, align, outlineColor) {
      var px = Math.round(size || 12);
      ctx.save();
      ctx.font = '900 ' + px + 'px monospace';
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      if (outlineColor) {
        ctx.fillStyle = outlineColor;
        ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
      }
      ctx.fillStyle = color || '#FFFFFF';
      ctx.fillText(String(text), Math.round(x), Math.round(y));
      ctx.restore();
    };
  }

  function drawSpriteGrid(ctx, sprite, x, y, pixelScale) {
    var rows = sprite.rows;
    var pal = sprite.palette;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !ch) continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.round(x + c * pixelScale),
          Math.round(y + r * pixelScale),
          Math.max(1, Math.round(pixelScale)),
          Math.max(1, Math.round(pixelScale))
        );
      }
    }
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : v > maxV ? maxV : v;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'OYUNCU');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen);
  }

  function computeBasePoints(diff) {
    if (diff === 0) return SCORE_EXACT;
    if (diff === 1) return SCORE_DIFF_1;
    if (diff === 2) return SCORE_DIFF_2;
    if (diff <= 4) return SCORE_DIFF_4;
    return 0;
  }

  function createInstance(api) {
    var drawBox = getBoxHelper();
    var drawText = getTextHelper();
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var finished = false;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Deterministic round data (pre-generated on start using api.rng so Host & Guest match)
    var rounds = [];
    var roundIndex = 0;
    var phase = 'SHOW'; // 'SHOW' | 'GUESS' | 'REVEAL'
    var phaseTimer = SHOW_DURATION;
    var phaseElapsed = 0;
    var allLockedTimer = -1;
    var lastTickCue = 0;

    // Player states keyed by playerId
    var states = {};

    // Tactile UI animations & FX
    var btnPress = { m5: 0, m1: 0, p1: 0, p5: 0, lock: 0 };
    var guessPopAnim = 0;
    var guessPopColor = '#00F0FF';
    var stageFlash = 0;
    var stageFlashColor = '#00F0FF';
    var revealPulse = 0;
    var bgStars = [];
    var sparks = [];
    var shockRings = [];

    // Initialize ambient cyber dust using Math.random (visual only, does not disturb api.rng)
    for (var s = 0; s < 26; s++) {
      bgStars.push({
        x: Math.floor(Math.random() * LOGICAL_W),
        y: Math.floor(Math.random() * LOGICAL_H),
        size: s % 3 === 0 ? 3 : 2,
        speed: 8 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        color: s % 4 === 0 ? '#00F0FF' : (s % 4 === 1 ? '#FFE600' : (s % 4 === 2 ? '#B366FF' : '#00FF9D'))
      });
    }

    function getPlayerColor(pl, idx) {
      if (pl && pl.color) return pl.color;
      return SLOT_COLORS[idx % SLOT_COLORS.length];
    }

    function createPlayerState(pl, idx) {
      var diffKey = (pl && pl.difficulty && (pl.difficulty === 'easy' || pl.difficulty === 'normal' || pl.difficulty === 'hard'))
        ? pl.difficulty
        : 'normal';
      return {
        id: pl.id,
        slotIndex: idx,
        isBot: Boolean(pl.isBot),
        isLocal: Boolean(pl.isLocal || pl.id === localId),
        difficulty: diffKey,
        score: Number(pl.score) || 0,
        lastSeenApiScore: Number(pl.score) || 0,
        guess: DEFAULT_GUESS,
        locked: false,
        lastDiff: null,
        lastPoints: 0,
        wasClosest: false,
        exactStreak: 0,
        scoreFlash: 0,
        scoreFlashColor: '#00FF9D',
        botTargetGuess: DEFAULT_GUESS,
        botLockDelay: 1.5
      };
    }

    function ensureState(playerId) {
      if (!playerId) return null;
      if (states[playerId]) return states[playerId];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          states[playerId] = createPlayerState(players[i], i);
          return states[playerId];
        }
      }
      return null;
    }

    function getLocalState() {
      var st = ensureState(localId);
      if (st) return st;
      for (var i = 0; i < players.length; i++) {
        if (players[i].isLocal) return ensureState(players[i].id);
      }
      return players.length > 0 ? ensureState(players[0].id) : null;
    }

    function spawnSparks(x, y, color, count) {
      var n = count || 8;
      for (var i = 0; i < n; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = 45 + Math.random() * 145;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          life: 0.28 + Math.random() * 0.28,
          maxLife: 0.56,
          size: Math.random() < 0.45 ? 4 : 3,
          color: color || '#00F0FF'
        });
      }
    }

    function spawnRing(x, y, maxR, color) {
      shockRings.push({
        x: x,
        y: y,
        r: 10,
        maxR: maxR || 72,
        life: 0.36,
        maxLife: 0.36,
        color: color || '#00F0FF'
      });
    }

    // Pre-generate all 5 rounds deterministically using api.rng()
    function generateAllRounds() {
      rounds = [];
      for (var r = 0; r < TOTAL_ROUNDS; r++) {
        var range = ROUND_RANGES[r] || { min: 12, max: 18 };
        var span = range.max - range.min + 1;
        var cubeCount = range.min + Math.floor(rng() * span);
        cubeCount = clamp(cubeCount, 1, GRID_TOTAL);

        // Pick 3 vivid cube themes for this round so colors pop vibrantly
        var themeOffset = Math.floor(rng() * CUBE_THEMES.length);
        var roundThemes = [
          CUBE_THEMES[themeOffset % CUBE_THEMES.length],
          CUBE_THEMES[(themeOffset + 1) % CUBE_THEMES.length],
          CUBE_THEMES[(themeOffset + 2) % CUBE_THEMES.length]
        ];

        // Fisher-Yates shuffle over all 30 grid indices
        var indices = [];
        for (var idx = 0; idx < GRID_TOTAL; idx++) {
          indices.push(idx);
        }
        for (var j = indices.length - 1; j > 0; j--) {
          var swapIdx = Math.floor(rng() * (j + 1));
          var tmp = indices[j];
          indices[j] = indices[swapIdx];
          indices[swapIdx] = tmp;
        }

        // Build cell map & ordered cube list
        var cellMap = new Array(GRID_TOTAL);
        for (var c = 0; c < GRID_TOTAL; c++) {
          cellMap[c] = null;
        }
        var cubes = [];
        for (var k = 0; k < cubeCount; k++) {
          var cellIdx = indices[k];
          var col = cellIdx % GRID_COLS;
          var row = Math.floor(cellIdx / GRID_COLS);
          var theme = roundThemes[Math.floor(rng() * roundThemes.length)];
          var cubeObj = {
            cellIndex: cellIdx,
            col: col,
            row: row,
            theme: theme,
            delay: (col * 0.025) + (row * 0.03),
            pulsePhase: rng() * Math.PI * 2
          };
          cellMap[cellIdx] = cubeObj;
          cubes.push(cubeObj);
        }

        rounds.push({
          index: r,
          count: cubeCount,
          cubes: cubes,
          cellMap: cellMap,
          scored: false
        });
      }
    }

    // Generate bot target guess & lock delay based on difficulty
    function planBotForRound(st, actualCount) {
      var err = 0;
      var roll = Math.random();
      var sign = Math.random() < 0.5 ? -1 : 1;

      if (st.difficulty === 'easy') {
        // easy: +-2..5 error
        err = (2 + Math.floor(Math.random() * 4)) * sign;
        st.botLockDelay = 1.35 + Math.random() * 1.35;
      } else if (st.difficulty === 'hard') {
        // hard: ~45% exact, otherwise +-1..2 error
        if (roll < 0.45) {
          err = 0;
        } else {
          err = (roll < 0.82 ? 1 : 2) * sign;
        }
        st.botLockDelay = 0.8 + Math.random() * 1.25;
      } else {
        // normal: ~25% exact, otherwise +-1..3 error
        if (roll < 0.25) {
          err = 0;
        } else if (roll < 0.60) {
          err = 1 * sign;
        } else if (roll < 0.85) {
          err = 2 * sign;
        } else {
          err = 3 * sign;
        }
        st.botLockDelay = 1.05 + Math.random() * 1.35;
      }

      var target = actualCount + err;
      if (target < MIN_GUESS || target > MAX_GUESS) {
        target = clamp(actualCount - err, MIN_GUESS, MAX_GUESS);
      }
      st.botTargetGuess = clamp(target, MIN_GUESS, MAX_GUESS);
    }

    function beginRound(rIdx) {
      roundIndex = rIdx;
      phase = 'SHOW';
      phaseTimer = SHOW_DURATION;
      phaseElapsed = 0;
      allLockedTimer = -1;
      lastTickCue = 0;
      stageFlash = 0.28;
      stageFlashColor = '#00F0FF';

      var round = rounds[roundIndex];
      var actualCount = round ? round.count : DEFAULT_GUESS;

      for (var i = 0; i < players.length; i++) {
        var st = ensureState(players[i].id);
        if (!st) continue;
        st.guess = DEFAULT_GUESS;
        st.locked = false;
        st.lastDiff = null;
        st.lastPoints = 0;
        st.wasClosest = false;
        if (isHost && st.isBot) {
          planBotForRound(st, actualCount);
        }
      }

      if (api.sfx && typeof api.sfx.tick === 'function') {
        api.sfx.tick();
      }
    }

    function enterGuessPhase() {
      phase = 'GUESS';
      phaseTimer = GUESS_DURATION;
      phaseElapsed = 0;
      allLockedTimer = -1;
      lastTickCue = 0;
      stageFlash = 0.24;
      stageFlashColor = '#FFE600';

      if (api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
    }

    function allPlayersLocked() {
      if (players.length === 0) return false;
      for (var i = 0; i < players.length; i++) {
        var st = ensureState(players[i].id);
        if (!st || !st.locked) return false;
      }
      return true;
    }

    function getLockedCount() {
      var n = 0;
      for (var i = 0; i < players.length; i++) {
        var st = ensureState(players[i].id);
        if (st && st.locked) n += 1;
      }
      return n;
    }

    function enterRevealPhase(fromHostSync) {
      var round = rounds[roundIndex];
      if (!round) return;

      phase = 'REVEAL';
      phaseTimer = REVEAL_DURATION;
      phaseElapsed = 0;
      allLockedTimer = -1;
      revealPulse = 1.0;

      if (round.scored) return;
      round.scored = true;

      var actual = round.count;
      var minDiff = 999;

      // Auto-lock anyone who didn't lock before timer ended, compute diffs
      for (var i = 0; i < players.length; i++) {
        var st = ensureState(players[i].id);
        if (!st) continue;
        if (isHost && st.isBot && !st.locked) {
          st.guess = st.botTargetGuess;
        }
        st.locked = true;
        st.guess = clamp(Math.round(st.guess), MIN_GUESS, MAX_GUESS);
        var diff = Math.abs(st.guess - actual);
        st.lastDiff = diff;
        if (diff < minDiff) {
          minDiff = diff;
        }
      }

      // Award points (Host authoritative via api.addScore; local visual feedback for all)
      var localResult = null;
      for (var j = 0; j < players.length; j++) {
        var pl = players[j];
        var pst = ensureState(pl.id);
        if (!pst) continue;

        var basePts = computeBasePoints(pst.lastDiff);
        var isClosest = pst.lastDiff === minDiff;
        var bonusPts = isClosest ? BONUS_CLOSEST : 0;
        var totalPts = basePts + bonusPts;

        pst.wasClosest = isClosest;
        pst.lastPoints = totalPts;

        if (pst.lastDiff === 0) {
          pst.exactStreak += 1;
        } else {
          pst.exactStreak = 0;
        }

        if (isHost && totalPts > 0) {
          pst.score += totalPts;
          if (typeof api.addScore === 'function') {
            api.addScore(pl.id, totalPts);
          }
        }

        if (totalPts > 0) {
          pst.scoreFlash = 0.55;
          pst.scoreFlashColor = pst.lastDiff === 0 ? '#FFE600' : (isClosest ? '#00FF9D' : '#00F0FF');
        }

        if (pst.isLocal) {
          localResult = pst;
        }
      }

      // Host notifies guests of phase reveal + bot guesses so reveal cards match perfectly
      if (isHost && !fromHostSync && typeof api.sendAction === 'function') {
        var guessesPayload = {};
        for (var g = 0; g < players.length; g++) {
          var gp = players[g];
          var gst = ensureState(gp.id);
          if (gst) {
            guessesPayload[gp.id] = gst.guess;
          }
        }
        api.sendAction({
          type: 'revealSync',
          round: roundIndex,
          guesses: guessesPayload
        });
      }

      // Trigger crisp audio & visual feedback for local player
      if (localResult) {
        var cardX = getCardCenterX(localResult.slotIndex);
        if (localResult.lastDiff === 0) {
          stageFlash = 0.5;
          stageFlashColor = '#FFE600';
          spawnRing(LOGICAL_W / 2, STAGE_Y + STAGE_H / 2, 118, '#FFE600');
          spawnSparks(LOGICAL_W / 2, STAGE_Y + STAGE_H / 2, '#FFE600', 18);
          if (typeof api.burst === 'function') {
            api.burst(LOGICAL_W / 2, STAGE_Y + STAGE_H / 2, '#FFE600', 22);
          }
          if (typeof api.shake === 'function') {
            api.shake(3.2);
          }
          if (api.sfx) {
            if (typeof api.sfx.combo === 'function') {
              api.sfx.combo(Math.max(1, localResult.exactStreak));
            }
            if (typeof api.sfx.win === 'function') {
              api.sfx.win();
            }
          }
          if (typeof api.popup === 'function') {
            api.popup(cardX, CARDS_Y - 12, '+' + localResult.lastPoints, '#FFE600');
          }
        } else if (localResult.lastPoints > 0) {
          stageFlash = 0.32;
          stageFlashColor = localResult.wasClosest ? '#00FF9D' : '#00F0FF';
          spawnSparks(LOGICAL_W / 2, STAGE_Y + STAGE_H / 2, stageFlashColor, 12);
          if (typeof api.burst === 'function') {
            api.burst(cardX, CARDS_Y + 12, stageFlashColor, 10);
          }
          if (api.sfx && typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
          if (typeof api.popup === 'function') {
            api.popup(cardX, CARDS_Y - 12, '+' + localResult.lastPoints, stageFlashColor);
          }
        } else {
          stageFlash = 0.25;
          stageFlashColor = '#FF3366';
          if (typeof api.shake === 'function') {
            api.shake(1.8);
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
          if (typeof api.popup === 'function') {
            api.popup(cardX, CARDS_Y - 12, '+0', '#FF3366');
          }
        }
      }
    }

    function getCardStartX() {
      var count = Math.min(4, Math.max(1, players.length));
      var totalW = count * CARD_W + (count - 1) * CARD_GAP;
      return Math.round((LOGICAL_W - totalW) / 2);
    }

    function getCardCenterX(slotIdx) {
      return getCardStartX() + slotIdx * (CARD_W + CARD_GAP) + CARD_W / 2;
    }

    function sendLocalGuessAction(st) {
      if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'guess',
          count: st.guess,
          locked: st.locked,
          round: roundIndex
        });
      }
    }

    function triggerStepPressAnim(delta) {
      if (delta === -5) btnPress.m5 = 1.0;
      else if (delta === -1) btnPress.m1 = 1.0;
      else if (delta === 1) btnPress.p1 = 1.0;
      else if (delta === 5) btnPress.p5 = 1.0;
    }

    function adjustLocalGuess(delta) {
      if (destroyed || !started || finished || currentTimeLeft <= 0) return;
      if (phase !== 'GUESS') return;
      var st = getLocalState();
      if (!st || st.locked) return;

      var nextVal = clamp(st.guess + delta, MIN_GUESS, MAX_GUESS);
      triggerStepPressAnim(delta);

      if (nextVal !== st.guess) {
        st.guess = nextVal;
        guessPopAnim = 1.0;
        guessPopColor = delta > 0 ? '#00FF9D' : '#FF9933';
        sendLocalGuessAction(st);
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
        spawnSparks(GUESS_BOX.x + GUESS_BOX.w / 2, GUESS_BOX.y + GUESS_BOX.h / 2, guessPopColor, 5);
      } else {
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
      }
    }

    function lockLocalGuess() {
      if (destroyed || !started || finished || currentTimeLeft <= 0) return;
      if (phase !== 'GUESS') return;
      var st = getLocalState();
      if (!st || st.locked) return;

      st.locked = true;
      btnPress.lock = 1.0;
      guessPopAnim = 1.0;
      guessPopColor = '#FFE600';

      sendLocalGuessAction(st);

      if (api.sfx && typeof api.sfx.good === 'function') {
        api.sfx.good();
      }
      spawnRing(LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y + LOCK_BTN.h / 2, 74, '#00FF9D');
      spawnSparks(LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y + LOCK_BTN.h / 2, '#00FF9D', 10);

      if (allPlayersLocked() && allLockedTimer < 0) {
        allLockedTimer = ALL_LOCKED_GRACE;
      }
    }

    function start() {
      started = true;
      finished = false;
      currentTimeLeft = duration;
      states = {};
      sparks = [];
      shockRings = [];

      // First generate all 5 rounds deterministically with api.rng()
      generateAllRounds();

      // Initialize all player states
      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }

      beginRound(0);
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient floating neon dust
      for (var b = 0; b < bgStars.length; b++) {
        var stBg = bgStars[b];
        stBg.y -= stBg.speed * safeDt;
        if (stBg.y < -4) {
          stBg.y = LOGICAL_H + 4;
          stBg.x = Math.floor(Math.random() * LOGICAL_W);
        }
      }

      // Decay UI animations
      if (btnPress.m5 > 0) btnPress.m5 = Math.max(0, btnPress.m5 - safeDt * 7.5);
      if (btnPress.m1 > 0) btnPress.m1 = Math.max(0, btnPress.m1 - safeDt * 7.5);
      if (btnPress.p1 > 0) btnPress.p1 = Math.max(0, btnPress.p1 - safeDt * 7.5);
      if (btnPress.p5 > 0) btnPress.p5 = Math.max(0, btnPress.p5 - safeDt * 7.5);
      if (btnPress.lock > 0) btnPress.lock = Math.max(0, btnPress.lock - safeDt * 6.5);
      if (guessPopAnim > 0) guessPopAnim = Math.max(0, guessPopAnim - safeDt * 5.2);
      if (stageFlash > 0) stageFlash = Math.max(0, stageFlash - safeDt * 1.9);
      if (revealPulse > 0) revealPulse = Math.max(0, revealPulse - safeDt * 1.8);

      // Update particles & shockwaves
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var pt = sparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 260 * safeDt;
        if (pt.life <= 0) sparks.splice(sp, 1);
      }
      for (var r = shockRings.length - 1; r >= 0; r--) {
        var ring = shockRings[r];
        ring.life -= safeDt;
        var prog = 1 - clamp(ring.life / ring.maxLife, 0, 1);
        ring.r = 10 + (ring.maxR - 10) * prog;
        if (ring.life <= 0) shockRings.splice(r, 1);
      }

      if (!started) return;

      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, currentTimeLeft - safeDt);
      }

      // Sync scores from api.players & decay card flashes
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var pst = ensureState(pl.id);
        if (!pst) continue;
        pst.slotIndex = i;

        var apiScore = Number(pl.score) || 0;
        if (!isHost && apiScore > pst.lastSeenApiScore) {
          pst.score = apiScore;
          pst.scoreFlash = 0.45;
          pst.scoreFlashColor = '#00FF9D';
        } else if (isHost && apiScore > pst.score) {
          pst.score = apiScore;
        }
        pst.lastSeenApiScore = apiScore;

        if (pst.scoreFlash > 0) {
          pst.scoreFlash = Math.max(0, pst.scoreFlash - safeDt);
        }
      }

      if (finished) return;

      // Safety resolution if global timer hits 0 mid-guess
      if (currentTimeLeft <= 0) {
        if (phase === 'GUESS') {
          enterRevealPhase(false);
        }
        finished = true;
        return;
      }

      // Advance phase timer
      phaseElapsed += safeDt;
      phaseTimer = Math.max(0, phaseTimer - safeDt);

      if (phase === 'SHOW') {
        if (phaseTimer <= 0) {
          enterGuessPhase();
        }
      } else if (phase === 'GUESS') {
        // Host executes Bot AI decisions during GUESS phase
        if (isHost) {
          for (var bIdx = 0; bIdx < players.length; bIdx++) {
            var bPl = players[bIdx];
            var bSt = ensureState(bPl.id);
            if (!bSt || !bSt.isBot || bSt.locked) continue;

            if (phaseElapsed >= bSt.botLockDelay) {
              bSt.guess = bSt.botTargetGuess;
              bSt.locked = true;
              if (typeof api.sendAction === 'function') {
                api.sendAction({
                  type: 'guess',
                  playerId: bPl.id,
                  count: bSt.guess,
                  locked: true,
                  round: roundIndex
                });
              }
            }
          }
        }

        // Subtle final-second warning tick if local player hasn't locked yet
        var localSt = getLocalState();
        if (localSt && !localSt.locked && phaseTimer <= 1.05 && phaseTimer > 0) {
          var tickStep = phaseTimer <= 0.55 ? 2 : 1;
          if (tickStep > lastTickCue) {
            lastTickCue = tickStep;
            if (api.sfx && typeof api.sfx.tick === 'function') {
              api.sfx.tick();
            }
          }
        }

        // Early finish if every player has locked their guess
        if (allPlayersLocked()) {
          if (allLockedTimer < 0) {
            allLockedTimer = ALL_LOCKED_GRACE;
          } else {
            allLockedTimer -= safeDt;
            if (allLockedTimer <= 0) {
              enterRevealPhase(false);
            }
          }
        } else if (phaseTimer <= 0) {
          enterRevealPhase(false);
        }
      } else if (phase === 'REVEAL') {
        if (phaseTimer <= 0) {
          if (roundIndex + 1 < TOTAL_ROUNDS) {
            beginRound(roundIndex + 1);
          } else {
            finished = true;
            if (typeof api.finish === 'function') {
              api.finish();
            }
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || finished || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      if (phase !== 'GUESS') return;

      // Upper +/- buttons row (generous mobile touch zones)
      if (y >= 334 && y <= 424) {
        if (x >= 10 && x < 73) {
          adjustLocalGuess(-5);
          return;
        }
        if (x >= 73 && x < 139) {
          adjustLocalGuess(-1);
          return;
        }
        if (x >= 221 && x < 287) {
          adjustLocalGuess(1);
          return;
        }
        if (x >= 287 && x <= 350) {
          adjustLocalGuess(5);
          return;
        }
      }

      // Lower Giant Lock Button
      if (y >= 426 && y <= 508 && x >= 10 && x <= 350) {
        lockLocalGuess();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;

      if (action.type === 'guess') {
        if (typeof action.round === 'number' && action.round !== roundIndex) {
          return;
        }
        var targetId = action.playerId || playerId;
        if (!targetId || targetId === localId) return;
        var st = ensureState(targetId);
        if (!st) return;

        if (typeof action.count === 'number' && !isNaN(action.count)) {
          st.guess = clamp(Math.round(action.count), MIN_GUESS, MAX_GUESS);
        }
        if (typeof action.locked === 'boolean') {
          st.locked = action.locked;
        }

        // Host relays guest's guess to keep all peers in sync if needed
        if (isHost && allPlayersLocked() && phase === 'GUESS' && allLockedTimer < 0) {
          allLockedTimer = ALL_LOCKED_GRACE;
        }
        return;
      }

      if (action.type === 'revealSync' && !isHost) {
        if (typeof action.round === 'number' && action.round === roundIndex) {
          if (action.guesses && typeof action.guesses === 'object') {
            for (var i = 0; i < players.length; i++) {
              var pid = players[i].id;
              if (typeof action.guesses[pid] === 'number') {
                var pst = ensureState(pid);
                if (pst) {
                  pst.guess = clamp(Math.round(action.guesses[pid]), MIN_GUESS, MAX_GUESS);
                  pst.locked = true;
                }
              }
            }
          }
          if (phase !== 'REVEAL') {
            enterRevealPhase(true);
          }
        }
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || finished || currentTimeLeft <= 0) return;
      if (phase !== 'GUESS') return;

      if (key === 'ArrowLeft' || key === 'a' || key === 'A' || key === '-') {
        adjustLocalGuess(-1);
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D' || key === '+' || key === '=') {
        adjustLocalGuess(1);
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        adjustLocalGuess(-5);
      } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        adjustLocalGuess(5);
      } else if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        lockLocalGuess();
      }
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

      // Subtle 32-bit cyber grid lines
      ctx.fillStyle = 'rgba(0, 240, 255, 0.045)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }

      // Floating neon dust pixels
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(animTime * 3.2 + st.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }
      ctx.globalAlpha = 1;
    }

    function renderTopBand(ctx, localSt) {
      var round = rounds[roundIndex] || { count: 0 };
      var borderCol = phase === 'SHOW' ? '#00F0FF' : (phase === 'GUESS' ? '#FFE600' : '#00FF9D');
      var fillCol = '#1B1E38';

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, fillCol, borderCol, '#090A14');

      // Corner pixel lights
      ctx.fillStyle = borderCol;
      ctx.fillRect(TOP_X + 5, TOP_Y + 5, 4, 4);
      ctx.fillRect(TOP_X + TOP_W - 9, TOP_Y + 5, 4, 4);

      // Row 1 (y = 26): TUR 1/5 | PHASE LABEL | EXACT STREAK
      var turnText = 'TUR ' + Math.min(roundIndex + 1, TOTAL_ROUNDS) + '/' + TOTAL_ROUNDS;
      drawText(ctx, turnText, TOP_X + 12, TOP_Y + 17, 10.5, '#00F0FF', 'left', '#090A14');

      var phaseLabel = 'K\u00dcPLER\u0130 SAY!';
      var phaseCol = '#00F0FF';
      if (phase === 'GUESS') {
        phaseLabel = 'TAHM\u0130N ET!';
        phaseCol = (phaseTimer <= 0.8 && Math.floor(animTime * 14) % 2 === 0) ? '#FF3366' : '#FFE600';
      } else if (phase === 'REVEAL') {
        phaseLabel = 'GER\u00c7EK: ' + round.count + ' K\u00dcP';
        phaseCol = '#00FF9D';
      }
      drawText(ctx, phaseLabel, LOGICAL_W / 2, TOP_Y + 17, 11.5, phaseCol, 'center', '#090A14');

      var streak = localSt ? localSt.exactStreak : 0;
      var streakText = streak > 0 ? ('\u2605' + streak + ' SER\u0130') : 'TAM: 0';
      var streakCol = streak > 0 ? '#FFE600' : '#7E8CC2';
      drawText(ctx, streakText, TOP_X + TOP_W - 12, TOP_Y + 17, 9.5, streakCol, 'right', '#090A14');

      // Row 2 (y = 43..59): Segmented phase timer bar + numeric countdown
      var maxPhaseTime = phase === 'SHOW' ? SHOW_DURATION : (phase === 'GUESS' ? GUESS_DURATION : REVEAL_DURATION);
      var ratio = clamp(phaseTimer / maxPhaseTime, 0, 1);

      var barX = TOP_X + 12;
      var barY = TOP_Y + 35;
      var barW = 266;
      var barH = 18;

      ctx.fillStyle = '#0B0D1A';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#323A66';
      ctx.fillRect(barX, barY, barW, 2);
      ctx.fillRect(barX, barY + barH - 2, barW, 2);
      ctx.fillRect(barX, barY, 2, barH);
      ctx.fillRect(barX + barW - 2, barY, 2, barH);

      var segCount = 20;
      var segGap = 2;
      var innerW = barW - 8;
      var segW = Math.floor((innerW - (segCount - 1) * segGap) / segCount); // 11px
      var filledSegs = Math.ceil(ratio * segCount);
      var barFillCol = phase === 'SHOW'
        ? '#00F0FF'
        : (phase === 'GUESS'
          ? (phaseTimer <= 0.85 ? '#FF3366' : '#FFE600')
          : '#00FF9D');

      for (var c = 0; c < segCount; c++) {
        var sx = barX + 4 + c * (segW + segGap);
        if (c < filledSegs) {
          ctx.fillStyle = barFillCol;
          ctx.fillRect(sx, barY + 4, segW, barH - 8);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(sx, barY + 4, segW, 2);
        } else {
          ctx.fillStyle = '#1D2240';
          ctx.fillRect(sx, barY + 4, segW, barH - 8);
        }
      }

      var timeStr = phaseTimer.toFixed(1) + 's';
      drawText(ctx, timeStr, TOP_X + TOP_W - 12, barY + barH / 2, 11, barFillCol, 'right', '#090A14');
    }

    // Draw a crisp 3D-shaded 32-bit neon pixel cube centered inside a grid cell
    function renderPixelCube(ctx, cx, cy, cube, scale, glowBoost) {
      if (scale <= 0.05) return;
      var theme = cube.theme;

      var w = Math.round(32 * scale);
      var h = Math.round(26 * scale);
      var depthX = Math.max(3, Math.round(6 * scale));
      var depthY = Math.max(3, Math.round(5 * scale));

      var x0 = Math.round(cx - w / 2);
      var y0 = Math.round(cy - h / 2);

      // Soft neon bloom halo behind cube
      ctx.fillStyle = theme.glow;
      ctx.fillRect(x0 - 3, y0 - 2, w + 6, h + 6);
      if (glowBoost > 0) {
        ctx.globalAlpha = clamp(glowBoost * 0.5, 0, 0.55);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x0 - 4, y0 - 3, w + 8, h + 8);
        ctx.globalAlpha = 1;
      }

      // Stepped deep indigo-purple contact shadow
      drawContactShadow(ctx, Math.round(cx), y0 + h + 1, Math.max(6, Math.round(w * 0.44)), 3);

      // Crisp dark pixel outline silhouette
      ctx.fillStyle = '#090A14';
      ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);

      // Top 3D bevel face (bright highlight)
      ctx.fillStyle = theme.top;
      ctx.fillRect(x0, y0, w - depthX, depthY);

      // Top-right corner bevel
      ctx.fillStyle = theme.front;
      ctx.fillRect(x0 + w - depthX, y0, depthX, depthY);

      // Front main vivid face
      ctx.fillStyle = theme.front;
      ctx.fillRect(x0, y0 + depthY, w - depthX, h - depthY);

      // Right 3D shaded face
      ctx.fillStyle = theme.side;
      ctx.fillRect(x0 + w - depthX, y0 + depthY, depthX, h - depthY);

      // Deep bottom shadow edge on front & side
      ctx.fillStyle = theme.deep;
      ctx.fillRect(x0, y0 + h - 3, w, 3);
      ctx.fillRect(x0 + w - 2, y0 + depthY, 2, h - depthY);

      // Inner 32-bit pixel chamfer highlights & specular glint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(x0 + 2, y0 + 1, Math.max(4, w - depthX - 5), 2);
      ctx.fillRect(x0 + 2, y0 + depthY + 2, 3, 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(x0 + 2, y0 + depthY + 6, 2, Math.max(2, h - depthY - 10));

      // Inner pixel frame seam between top & front face
      ctx.fillStyle = 'rgba(9, 10, 20, 0.35)';
      ctx.fillRect(x0, y0 + depthY, w - depthX, 1);
      ctx.fillRect(x0 + w - depthX, y0 + depthY, 1, h - depthY);
    }

    function renderCubeStage(ctx, localSt) {
      var round = rounds[roundIndex] || { count: 0, cubes: [], cellMap: [] };
      var stageBorder = phase === 'SHOW' ? '#00F0FF' : (phase === 'GUESS' ? '#4C5999' : '#00FF9D');

      drawBox(ctx, STAGE_X, STAGE_Y, STAGE_W, STAGE_H, '#121024', stageBorder, '#121024');
      drawTileRect(ctx, STAGE_X + 3, STAGE_Y + 29, STAGE_W - 6, STAGE_H - 32, 'grid', '#121024');

      // Subtle top holo-header strip inside stage (y: 89..111)
      ctx.fillStyle = '#181C38';
      ctx.fillRect(STAGE_X + 3, STAGE_Y + 3, STAGE_W - 6, 24);
      ctx.fillStyle = '#2A325C';
      ctx.fillRect(STAGE_X + 3, STAGE_Y + 27, STAGE_W - 6, 2);

      drawText(ctx, '6x5 HOLO-IZGARA', STAGE_X + 12, STAGE_Y + 16, 8.5, '#8F9BC7', 'left', '#090A14');

      var rightStatus = 'PARLIYOR!';
      var rightCol = '#00F0FF';
      if (phase === 'GUESS') {
        rightStatus = 'K\u0130L\u0130T: ' + getLockedCount() + '/' + Math.max(1, players.length);
        rightCol = '#FFE600';
      } else if (phase === 'REVEAL') {
        rightStatus = 'A\u00c7ILDI: ' + round.count + ' K\u00dcP';
        rightCol = '#00FF9D';
      }
      drawText(ctx, rightStatus, STAGE_X + STAGE_W - 12, STAGE_Y + 16, 8.5, rightCol, 'right', '#090A14');

      // Render 6x5 holo-grid tiles
      var showCubes = (phase === 'SHOW' || phase === 'REVEAL');

      for (var row = 0; row < GRID_ROWS; row++) {
        for (var col = 0; col < GRID_COLS; col++) {
          var cellIdx = row * GRID_COLS + col;
          var cellX = GRID_START_X + col * (CELL_W + CELL_GAP_X);
          var cellY = GRID_START_Y + row * (CELL_H + CELL_GAP_Y);
          var cube = round.cellMap ? round.cellMap[cellIdx] : null;

          // Recessed holo tile background
          ctx.fillStyle = '#0D1022';
          ctx.fillRect(cellX, cellY, CELL_W, CELL_H);
          ctx.fillStyle = (showCubes && cube) ? '#25315E' : '#1E2547';
          ctx.fillRect(cellX, cellY, CELL_W, 1);
          ctx.fillRect(cellX, cellY + CELL_H - 1, CELL_W, 1);
          ctx.fillRect(cellX, cellY, 1, CELL_H);
          ctx.fillRect(cellX + CELL_W - 1, cellY, 1, CELL_H);

          // Tiny holo corner ticks
          ctx.fillStyle = phase === 'SHOW' ? 'rgba(0, 240, 255, 0.25)' : 'rgba(130, 148, 214, 0.18)';
          ctx.fillRect(cellX + 2, cellY + 2, 3, 1);
          ctx.fillRect(cellX + 2, cellY + 2, 1, 3);
          ctx.fillRect(cellX + CELL_W - 5, cellY + CELL_H - 3, 3, 1);
          ctx.fillRect(cellX + CELL_W - 3, cellY + CELL_H - 5, 1, 3);

          // Render 3D neon cube when active
          if (showCubes && cube) {
            var cx = cellX + CELL_W / 2;
            var cy = cellY + CELL_H / 2;
            var scale = 1.0;
            var glowBoost = 0;

            if (phase === 'SHOW') {
              var localT = phaseElapsed - cube.delay;
              if (localT < 0) {
                scale = 0;
              } else if (localT < 0.18) {
                var p = localT / 0.18;
                scale = p * 1.14;
                glowBoost = 1 - p;
              } else if (localT < 0.28) {
                scale = 1.14 - ((localT - 0.18) / 0.10) * 0.14;
              } else {
                // Subtle breathing glow while visible; quick fade-flicker in final 0.16s
                var bob = Math.sin(animTime * 7 + cube.pulsePhase) * 1.2;
                cy += bob;
                if (phaseTimer < 0.16) {
                  scale = clamp(phaseTimer / 0.16, 0.15, 1.0);
                  glowBoost = 0.6;
                }
              }
            } else if (phase === 'REVEAL') {
              var revT = clamp(phaseElapsed / 0.18, 0, 1);
              scale = 0.55 + revT * 0.45 + Math.sin(revT * Math.PI) * 0.12;
              glowBoost = revealPulse * 0.65;
            }

            renderPixelCube(ctx, cx, cy, cube, scale, glowBoost);
          }
        }
      }

      // Subtle holographic scanline sweep during GUESS phase
      if (phase === 'GUESS') {
        var scanProg = (animTime * 0.75) % 1;
        var scanY = GRID_START_Y + Math.floor(scanProg * (GRID_ROWS * (CELL_H + CELL_GAP_Y) - 6));
        ctx.fillStyle = 'rgba(0, 240, 255, 0.18)';
        ctx.fillRect(GRID_START_X, scanY, GRID_W, 3);

        // Centered "KAC KUP VARDI?" holo overlay panel
        var ovW = 248;
        var ovH = 74;
        var ovX = Math.round((LOGICAL_W - ovW) / 2);
        var ovY = 179;

        ctx.fillStyle = 'rgba(9, 11, 24, 0.86)';
        ctx.fillRect(ovX - 4, ovY - 4, ovW + 8, ovH + 8);
        var ovBorder = (localSt && localSt.locked) ? '#00FF9D' : '#FFE600';
        drawBox(ctx, ovX, ovY, ovW, ovH, '#161A34', ovBorder, '#090A14');

        drawText(ctx, 'KA\u00c7 K\u00dcP VARDI?', LOGICAL_W / 2, ovY + 25, 15, '#FFE600', 'center', '#090A14');

        if (localSt && localSt.locked) {
          drawText(
            ctx,
            'K\u0130L\u0130TLEND\u0130: ' + localSt.guess + ' K\u00dcP \u2713',
            LOGICAL_W / 2,
            ovY + 51,
            10.5,
            '#00FF9D',
            'center',
            '#090A14'
          );
        } else {
          var blinkAlpha = 0.65 + 0.35 * Math.sin(animTime * 8);
          ctx.globalAlpha = blinkAlpha;
          drawText(
            ctx,
            '+/- \u0130LE SE\u00c7 VE K\u0130L\u0130TLE!',
            LOGICAL_W / 2,
            ovY + 51,
            9.5,
            '#00F0FF',
            'center',
            '#090A14'
          );
          ctx.globalAlpha = 1;
        }
      }

      // Centered compact reveal summary badge during REVEAL (leaves surrounding cubes visible!)
      if (phase === 'REVEAL') {
        var rvW = 228;
        var rvH = 54;
        var rvX = Math.round((LOGICAL_W - rvW) / 2);
        var rvY = 189;

        var localDiff = localSt ? localSt.lastDiff : null;
        var localPts = localSt ? localSt.lastPoints : 0;
        var localClosest = localSt ? localSt.wasClosest : false;

        var rvBorder = localDiff === 0 ? '#FFE600' : (localPts > 0 ? '#00FF9D' : '#FF3366');
        ctx.fillStyle = 'rgba(8, 10, 22, 0.90)';
        ctx.fillRect(rvX - 3, rvY - 3, rvW + 6, rvH + 6);
        drawBox(ctx, rvX, rvY, rvW, rvH, '#141830', rvBorder, '#090A14');

        drawText(
          ctx,
          'GER\u00c7EK: ' + round.count + ' K\u00dcP',
          LOGICAL_W / 2,
          rvY + 19,
          14.5,
          '#FFFFFF',
          'center',
          '#090A14'
        );

        var subTxt = 'FARK \u00b1' + (localDiff !== null ? localDiff : '?') + '  +' + localPts;
        var subCol = '#FF3366';
        if (localDiff === 0) {
          subTxt = localClosest ? ('TAM \u0130SABET + EN YAKIN! +' + localPts) : ('TAM \u0130SABET! +' + localPts);
          subCol = '#FFE600';
        } else if (localClosest && localPts > 0) {
          subTxt = 'EN YAKIN! (\u00b1' + localDiff + ') +' + localPts;
          subCol = '#00FF9D';
        } else if (localPts > 0) {
          subTxt = 'YAKIN (\u00b1' + localDiff + ') +' + localPts;
          subCol = '#00F0FF';
        }
        drawText(ctx, subTxt, LOGICAL_W / 2, rvY + 39, 9.5, subCol, 'center', '#090A14');
      }

      // Stage border flash overlay
      if (stageFlash > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(stageFlash * 0.35, 0, 0.35);
        ctx.fillStyle = stageFlashColor;
        ctx.fillRect(STAGE_X + 3, STAGE_Y + 3, STAGE_W - 6, STAGE_H - 6);
        ctx.restore();
      }
    }

    function renderStepButton(ctx, btn, pressAmt, enabled) {
      var sink = Math.round(pressAmt * 4);
      var bx = btn.x;
      var by = btn.y + sink;
      var bh = btn.h - sink;

      // 3D arcade keycap shadow base
      ctx.fillStyle = '#090A14';
      ctx.fillRect(bx, btn.y + 5, btn.w, btn.h - 2);

      var borderCol = enabled ? btn.color : '#2D345C';
      var fillCol = enabled ? btn.fill : '#161930';
      var textCol = enabled ? btn.color : '#55608F';

      // Raised lower lip
      if (sink < 4) {
        ctx.fillStyle = enabled ? btn.dark : '#101326';
        ctx.fillRect(bx, by + bh - 6, btn.w, 6);
      }

      drawBox(ctx, bx, by, btn.w, bh - (sink < 4 ? 4 : 0), fillCol, borderCol, null);

      // Top inner neon sheen
      if (enabled) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(bx + 4, by + 4, btn.w - 8, 4);
      }

      var fontSize = btn.w >= 64 ? 22 : 19;
      drawText(ctx, btn.label, bx + btn.w / 2, by + (bh - 4) / 2, fontSize, textCol, 'center', '#090A14');
    }

    function renderControlPanel(ctx, localSt) {
      var isGuessActive = (phase === 'GUESS' && localSt && !localSt.locked);
      var isLocked = (localSt && localSt.locked);
      var curGuess = localSt ? localSt.guess : DEFAULT_GUESS;

      // Step buttons: -5, -1, +1, +5 (y: 340..418, h: 78)
      renderStepButton(ctx, BTN_M5, btnPress.m5, isGuessActive);
      renderStepButton(ctx, BTN_M1, btnPress.m1, isGuessActive);
      renderStepButton(ctx, BTN_P1, btnPress.p1, isGuessActive);
      renderStepButton(ctx, BTN_P5, btnPress.p5, isGuessActive);

      // Center Giant Guess Box (x: 140..220, w: 80, y: 340..418, h: 78)
      var boxBorder = isLocked ? '#00FF9D' : (isGuessActive ? '#00F0FF' : '#3A4478');
      var boxFill = isLocked ? '#122925' : '#151933';
      drawBox(ctx, GUESS_BOX.x, GUESS_BOX.y, GUESS_BOX.w, GUESS_BOX.h, boxFill, boxBorder, '#090A14');

      // Pop glow on value change
      if (guessPopAnim > 0) {
        ctx.save();
        ctx.globalAlpha = guessPopAnim * 0.28;
        ctx.fillStyle = guessPopColor;
        ctx.fillRect(GUESS_BOX.x + 3, GUESS_BOX.y + 3, GUESS_BOX.w - 6, GUESS_BOX.h - 6);
        ctx.restore();
      }

      var boxCX = GUESS_BOX.x + GUESS_BOX.w / 2;
      drawText(
        ctx,
        isLocked ? 'K\u0130L\u0130T' : 'TAHM\u0130N',
        boxCX,
        GUESS_BOX.y + 14,
        8.5,
        isLocked ? '#00FF9D' : '#9AA6D1',
        'center',
        '#090A14'
      );

      var numScale = 1 + guessPopAnim * 0.14;
      var numCol = isLocked ? '#FFE600' : (isGuessActive ? '#FFFFFF' : '#7E8CC2');
      drawText(ctx, String(curGuess), boxCX, GUESS_BOX.y + 45, Math.round(30 * numScale), numCol, 'center', '#090A14');

      drawText(ctx, '1-30', boxCX, GUESS_BOX.y + 68, 7.5, '#6875A6', 'center', '#090A14');

      // Lower Row: Giant Neon Lock Button (y: 430..502, h: 72, x: 16..344, w: 328)
      var lockSink = Math.round(btnPress.lock * 4);
      var ly = LOCK_BTN.y + lockSink;
      var lh = LOCK_BTN.h - lockSink;
      var lcx = LOCK_BTN.x + LOCK_BTN.w / 2;

      // Ground shadow
      ctx.fillStyle = '#090A14';
      ctx.fillRect(LOCK_BTN.x, LOCK_BTN.y + 5, LOCK_BTN.w, LOCK_BTN.h - 2);

      var lockBorder = '#3A4478';
      var lockFill = '#171B36';
      var lockLip = '#0F1224';
      var mainText = 'K\u00dcPLER\u0130 D\u0130KKATLE SAY...';
      var mainCol = '#8F9BC7';
      var subText = '2 SAN\u0130YE SONRA TAHM\u0130N A\u00c7ILIR';
      var subCol = '#6673A3';

      if (phase === 'GUESS') {
        if (isLocked) {
          lockBorder = '#FFE600';
          lockFill = '#1E2C24';
          lockLip = '#101A14';
          mainText = 'K\u0130L\u0130TLEND\u0130 \u2713  (' + curGuess + ')';
          mainCol = '#FFE600';
          subText = 'D\u0130\u011eER OYUNCULAR BEKLEN\u0130YOR...';
          subCol = '#00FF9D';
        } else {
          var pulseOn = Math.floor(animTime * 8) % 2 === 0;
          lockBorder = pulseOn ? '#00FF9D' : '#00F0FF';
          lockFill = '#0F3834';
          lockLip = '#071F1D';
          mainText = 'TAHM\u0130N\u0130 K\u0130L\u0130TLE \u2713';
          mainCol = '#FFFFFF';
          subText = 'DOKUN VEYA SPACE  \u2022  S\u00dcRE DOLUNCA OTO ONAY';
          subCol = '#00FF9D';
        }
      } else if (phase === 'REVEAL') {
        lockBorder = '#00F0FF';
        lockFill = '#152238';
        lockLip = '#0C1424';
        if (roundIndex + 1 >= TOTAL_ROUNDS) {
          mainText = '5/5 TUR TAMAMLANDI!';
          mainCol = '#FFE600';
          subText = 'SKOR TABLOSU HAZIRLANIYOR...';
          subCol = '#00F0FF';
        } else {
          mainText = 'SONRAK\u0130 TUR HAZIRLANIYOR...';
          mainCol = '#00F0FF';
          subText = 'TUR ' + (roundIndex + 2) + '/' + TOTAL_ROUNDS + ' BA\u015eLAMAK \u00dcZERE';
          subCol = '#9AA6D1';
        }
      }

      if (lockSink < 4) {
        ctx.fillStyle = lockLip;
        ctx.fillRect(LOCK_BTN.x, ly + lh - 6, LOCK_BTN.w, 6);
      }
      drawBox(ctx, LOCK_BTN.x, ly, LOCK_BTN.w, lh - (lockSink < 4 ? 4 : 0), lockFill, lockBorder, null);

      if (isGuessActive) {
        // Neon top sheen & side indicator pixels
        ctx.fillStyle = 'rgba(0, 255, 157, 0.22)';
        ctx.fillRect(LOCK_BTN.x + 5, ly + 4, LOCK_BTN.w - 10, 5);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(LOCK_BTN.x + 8, ly + 28, 5, 12);
        ctx.fillRect(LOCK_BTN.x + LOCK_BTN.w - 13, ly + 28, 5, 12);
      }

      drawText(ctx, mainText, lcx, ly + 26, phase === 'GUESS' ? 15.5 : 13, mainCol, 'center', '#090A14');
      drawText(ctx, subText, lcx, ly + 50, 8.2, subCol, 'center', '#090A14');
    }

    function renderBottomCards(ctx) {
      var ranked = players.slice().sort(function (a, b) {
        var sa = states[a.id] ? states[a.id].score : (Number(a.score) || 0);
        var sb = states[b.id] ? states[b.id].score : (Number(b.score) || 0);
        return sb - sa;
      });
      var rankMap = {};
      for (var r = 0; r < ranked.length; r++) {
        rankMap[ranked[r].id] = r + 1;
      }

      var count = Math.min(4, players.length);
      var startX = getCardStartX();

      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        var cx = startX + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var midX = cx + CARD_W / 2;
        var pColor = getPlayerColor(pl, i);
        var rank = rankMap[pl.id] || (i + 1);
        var isFlashing = st && st.scoreFlash > 0;
        var isRevealExact = (phase === 'REVEAL' && st && st.lastDiff === 0);

        var cardBorder = isRevealExact
          ? '#FFE600'
          : isFlashing
            ? st.scoreFlashColor
            : (pl.isLocal || pl.id === localId ? '#00F0FF' : '#3A4478');
        var cardFill = isRevealExact ? '#2B2412' : (isFlashing ? '#1E2546' : '#1B1E38');

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top neon accent strip
        ctx.fillStyle = isRevealExact ? '#FFE600' : pColor;
        ctx.fillRect(cx + 3, cy + 3, CARD_W - 6, 3);

        // Row 1 (y = cy + 14): Rank / Crown on left + lock or streak on right
        if (rank === 1) {
          drawSpriteGrid(ctx, SPRITE_CROWN, cx + 6, cy + 9, 1.8);
          drawText(ctx, '1', cx + 24, cy + 14, 8.5, '#FFE600', 'left', '#090A14');
        } else {
          var rkCol = rank === 2 ? '#00F0FF' : '#9AA6D1';
          drawText(ctx, '#' + rank, cx + 14, cy + 14, 8.5, rkCol, 'center', '#090A14');
        }

        if (phase === 'REVEAL' && st && st.lastPoints > 0) {
          drawText(ctx, '+' + st.lastPoints, cx + CARD_W - 6, cy + 14, 8.5, st.lastDiff === 0 ? '#FFE600' : '#00FF9D', 'right', '#090A14');
        } else if (st && st.exactStreak > 0) {
          drawText(ctx, '\u2605' + st.exactStreak, cx + CARD_W - 6, cy + 14, 8.5, '#FFE600', 'right', '#090A14');
        } else if (phase === 'GUESS' && st && st.locked) {
          drawText(ctx, '\u2713', cx + CARD_W - 8, cy + 14, 9.5, '#00FF9D', 'right', '#090A14');
        }

        // Row 2 (y = cy + 22..50): Player Avatar (28x28)
        var avSize = 28;
        var avX = Math.round(midX - avSize / 2);
        var avY = cy + 22;
        ctx.fillStyle = isRevealExact ? '#FFE600' : '#0D0F1E';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          var avatarIdx = typeof pl.avatarId === 'number' ? pl.avatarId : i;
          api.drawAvatar(ctx, avatarIdx, avX, avY, avSize);
        }

        // Row 3 (y = cy + 60): Player Name (at least 7 chars, never truncated early)
        var isLoc = Boolean(pl.isLocal || pl.id === localId);
        var dispName = isLoc ? 'SEN' : truncateName(pl.name, 7);
        drawText(ctx, dispName, midX, cy + 60, 8.5, isLoc ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Row 4 (y = cy + 69..85): Guess / Diff Status Badge
        var badgeW = 68;
        var badgeH = 16;
        var badgeX = Math.round(midX - badgeW / 2);
        var badgeY = cy + 69;
        var badgeBg = '#0F1326';
        var badgeBorder = '#2B335C';
        var badgeTxt = '...';
        var badgeCol = '#7E8CC2';

        if (phase === 'SHOW') {
          badgeTxt = 'SAYIYOR';
          badgeCol = '#7E8CC2';
        } else if (phase === 'GUESS') {
          if (isLoc) {
            if (st && st.locked) {
              badgeBg = '#103628';
              badgeBorder = '#00FF9D';
              badgeTxt = '\u2713 ' + st.guess;
              badgeCol = '#00FF9D';
            } else {
              badgeBg = '#12253A';
              badgeBorder = '#00F0FF';
              badgeTxt = 'T: ' + (st ? st.guess : DEFAULT_GUESS);
              badgeCol = '#00F0FF';
            }
          } else {
            if (st && st.locked) {
              badgeBg = '#103628';
              badgeBorder = '#00FF9D';
              badgeTxt = 'K\u0130L\u0130T \u2713';
              badgeCol = '#00FF9D';
            } else {
              badgeTxt = 'SE\u00c7\u0130YOR';
              badgeCol = '#8A96C2';
            }
          }
        } else if (phase === 'REVEAL' && st) {
          var d = st.lastDiff !== null ? st.lastDiff : 0;
          if (d === 0) {
            badgeBg = '#FFE600';
            badgeBorder = '#FFFFFF';
            badgeTxt = st.guess + ' TAM!';
            badgeCol = '#090A14';
          } else if (st.wasClosest) {
            badgeBg = '#00FF9D';
            badgeBorder = '#FFFFFF';
            badgeTxt = st.guess + ' \u00b1' + d + '\u2605';
            badgeCol = '#090A14';
          } else if (d <= 2) {
            badgeBg = '#12283D';
            badgeBorder = '#00F0FF';
            badgeTxt = st.guess + ' \u00b1' + d;
            badgeCol = '#00F0FF';
          } else if (d <= 4) {
            badgeBg = '#2E1F12';
            badgeBorder = '#FF9933';
            badgeTxt = st.guess + ' \u00b1' + d;
            badgeCol = '#FF9933';
          } else {
            badgeBg = '#2E1220';
            badgeBorder = '#FF3366';
            badgeTxt = st.guess + ' \u00b1' + d;
            badgeCol = '#FF3366';
          }
        }

        ctx.fillStyle = badgeBg;
        ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
        ctx.fillStyle = badgeBorder;
        ctx.fillRect(badgeX, badgeY, badgeW, 1);
        ctx.fillRect(badgeX, badgeY + badgeH - 1, badgeW, 1);
        ctx.fillRect(badgeX, badgeY, 1, badgeH);
        ctx.fillRect(badgeX + badgeW - 1, badgeY, 1, badgeH);
        drawText(
          ctx,
          badgeTxt,
          midX,
          badgeY + badgeH / 2,
          7.8,
          badgeCol,
          'center',
          (badgeCol === '#090A14') ? null : '#090A14'
        );

        // Row 5 (y = cy + 99): Live Score
        var scoreVal = st ? st.score : (Number(pl.score) || 0);
        var scoreCol = isFlashing ? st.scoreFlashColor : '#FFFFFF';
        drawText(ctx, String(scoreVal), midX, cy + 99, 13, scoreCol, 'center', '#090A14');
      }
    }

    function renderFX(ctx) {
      for (var r = 0; r < shockRings.length; r++) {
        var ring = shockRings[r];
        var alpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        drawPixelRing(ctx, Math.round(ring.x), Math.round(ring.y), Math.round(ring.r), ring.color, 4);
        ctx.restore();
      }

      for (var s = 0; s < sparks.length; s++) {
        var pt = sparks[s];
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    function render(ctx) {
      if (!ctx || destroyed) return;
      enforceCrisp(ctx);
      var localSt = getLocalState();

      renderBackground(ctx);
      renderTopBand(ctx, localSt);
      renderCubeStage(ctx, localSt);
      renderControlPanel(ctx, localSt);
      renderBottomCards(ctx);
      renderFX(ctx);
    }

    function destroy() {
      destroyed = true;
      sparks = [];
      shockRings = [];
      rounds = [];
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
