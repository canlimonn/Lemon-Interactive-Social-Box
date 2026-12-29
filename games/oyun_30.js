/* Lemon Interactive - Social Box
 * Mini-Game #30: Simetri Ustası (Parti)
 * Visual Mini-Theme: Holo-Ayna (12x12 Piksel Çizim)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'simetri-ustasi';
  var GAME_NUMBER = '30';
  var GAME_TITLE = 'Simetri Ustası';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = 'Sol yarıdaki piksel şeklin ayna yansımasını sağa parmakla boya!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout bounds strictly inside x:[10..350], y:[8..630]
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58; // bottom = 68

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434; // bottom = 508

  var CARDS_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112; // bottom = 626
  var CARD_STEP = 86;

  // 12x12 Holo-Ayna Grid geometry
  var GRID_ROWS = 12;
  var GRID_COLS = 12;
  var HALF_COLS = 6;
  var CELL_SIZE = 27;
  var MIRROR_GAP = 4;
  var LEFT_GRID_X = 16; // 16..178 (6 * 27 = 162)
  var MIRROR_X = LEFT_GRID_X + HALF_COLS * CELL_SIZE; // 178..182 (center = 180)
  var MIRROR_CX = MIRROR_X + MIRROR_GAP * 0.5; // 180
  var RIGHT_GRID_X = MIRROR_X + MIRROR_GAP; // 182..344 (6 * 27 = 162)
  var GRID_Y = 104; // 104..428 (12 * 27 = 324)
  var GRID_H = GRID_ROWS * CELL_SIZE;

  // Scoring & timing constants
  var PTS_CORRECT = 3;
  var PTS_WRONG = -2;
  var PTS_FIRST_BONUS = 25;
  var CLEAR_DELAY = 0.85;
  var WRONG_COOLDOWN = 0.42;
  var SYNC_INTERVAL = 0.18;

  // 32-bit Modern Pixel Art palette
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_SURFACE = '#1B1E38';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_WHITE = '#F4F6FF';
  var COL_MUTED = '#8A95C9';
  var SEAT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Bot difficulty tuning:
  // Hard bot: fast & zero mistakes. Easy bot: slower, occasionally shifts 1 cell then corrects.
  var BOT_CFG = {
    easy: {
      reactMin: 0.72,
      reactMax: 1.12,
      stepMin: 0.74,
      stepMax: 1.16,
      mistakeChance: 0.28,
      correctMin: 0.34,
      correctMax: 0.56
    },
    normal: {
      reactMin: 0.52,
      reactMax: 0.82,
      stepMin: 0.48,
      stepMax: 0.76,
      mistakeChance: 0.12,
      correctMin: 0.28,
      correctMax: 0.44
    },
    hard: {
      reactMin: 0.34,
      reactMax: 0.56,
      stepMin: 0.30,
      stepMax: 0.48,
      mistakeChance: 0.0,
      correctMin: 0.20,
      correctMax: 0.30
    }
  };

  // Hand-crafted 6x12 left-half symmetric pixel patterns (each strictly 8..16 active pixels)
  var PATTERNS = [
    {
      name: 'ELMAS',
      color: COL_CYAN,
      tier: 1,
      cells: [
        [2, 5], [3, 4], [4, 3], [4, 5], [5, 2], [5, 4], [6, 3], [7, 4], [8, 5]
      ] // 9 px
    },
    {
      name: 'KALP',
      color: COL_PINK,
      tier: 1,
      cells: [
        [2, 3], [2, 4], [3, 2], [3, 5], [4, 2], [4, 4], [5, 2], [6, 3], [7, 4], [8, 5]
      ] // 10 px
    },
    {
      name: 'TAÇ',
      color: COL_YELLOW,
      tier: 1,
      cells: [
        [3, 1], [3, 5], [4, 1], [4, 3], [4, 5], [5, 2], [5, 4], [6, 2], [6, 3], [6, 4], [6, 5]
      ] // 11 px
    },
    {
      name: 'YILDIZ',
      color: COL_YELLOW,
      tier: 1,
      cells: [
        [1, 5], [2, 5], [3, 4], [4, 1], [4, 2], [4, 3], [5, 2], [6, 3], [7, 2], [7, 5], [8, 1]
      ] // 11 px
    },
    {
      name: 'UZAYLI',
      color: COL_GREEN,
      tier: 2,
      cells: [
        [1, 3], [2, 4], [3, 2], [3, 3], [3, 4], [3, 5], [4, 1], [4, 2], [4, 4], [4, 5], [6, 2], [7, 3]
      ] // 12 px
    },
    {
      name: 'ROKET',
      color: COL_ORANGE,
      tier: 2,
      cells: [
        [1, 5], [2, 4], [2, 5], [3, 4], [4, 4], [4, 5], [5, 3], [5, 4], [6, 2], [6, 4], [7, 2], [7, 5]
      ] // 12 px
    },
    {
      name: 'KALKAN',
      color: COL_CYAN,
      tier: 2,
      cells: [
        [1, 2], [1, 3], [1, 4], [1, 5], [2, 2], [3, 2], [3, 4], [4, 2], [4, 5], [5, 3], [6, 4], [7, 5]
      ] // 12 px
    },
    {
      name: 'KUPA',
      color: COL_YELLOW,
      tier: 2,
      cells: [
        [2, 2], [2, 3], [2, 4], [2, 5], [3, 1], [3, 3], [4, 1], [4, 3], [5, 4], [6, 5], [7, 4], [7, 5]
      ] // 12 px
    },
    {
      name: 'KELEBEK',
      color: COL_PURPLE,
      tier: 2,
      cells: [
        [2, 1], [2, 2], [3, 1], [3, 3], [3, 5], [4, 2], [4, 4], [4, 5], [5, 3], [5, 5], [6, 2], [6, 4], [7, 3]
      ] // 13 px
    },
    {
      name: 'KEDİ',
      color: COL_ORANGE,
      tier: 2,
      cells: [
        [2, 2], [3, 2], [3, 3], [4, 2], [4, 4], [4, 5], [5, 1], [5, 3], [6, 2], [6, 5], [7, 1], [7, 3], [7, 4]
      ] // 13 px
    },
    {
      name: 'JET',
      color: COL_GREEN,
      tier: 2,
      cells: [
        [1, 5], [2, 4], [3, 4], [3, 5], [4, 3], [4, 4], [5, 1], [5, 2], [5, 3], [5, 5], [6, 4], [7, 3], [7, 5]
      ] // 13 px
    },
    {
      name: 'ROBOT',
      color: COL_CYAN,
      tier: 3,
      cells: [
        [1, 4], [2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [4, 2], [4, 4], [5, 2], [6, 2], [6, 4], [6, 5], [7, 3], [7, 5]
      ] // 14 px
    },
    {
      name: 'KRİSTAL',
      color: COL_PURPLE,
      tier: 3,
      cells: [
        [1, 5], [2, 4], [2, 5], [3, 3], [3, 5], [4, 2], [4, 4], [5, 2], [5, 5], [6, 3], [6, 4], [7, 3], [8, 4], [9, 5]
      ] // 14 px
    },
    {
      name: 'ÇAPA',
      color: COL_CYAN,
      tier: 3,
      cells: [
        [1, 5], [2, 4], [3, 3], [3, 4], [3, 5], [4, 5], [5, 2], [5, 5], [6, 1], [6, 5], [7, 2], [7, 3], [8, 4], [8, 5]
      ] // 14 px
    },
    {
      name: 'MANTAR',
      color: COL_PINK,
      tier: 3,
      cells: [
        [1, 4], [1, 5], [2, 2], [2, 3], [3, 1], [3, 3], [3, 5], [4, 1], [4, 4], [5, 2], [5, 3], [5, 4], [5, 5], [6, 4], [7, 4]
      ] // 15 px
    },
    {
      name: 'BAYKUŞ',
      color: COL_PURPLE,
      tier: 3,
      cells: [
        [1, 2], [1, 5], [2, 3], [2, 4], [3, 2], [3, 4], [4, 2], [4, 5], [5, 1], [5, 3], [6, 1], [6, 4], [7, 2], [7, 5], [8, 3]
      ] // 15 px
    },
    {
      name: 'SAAT',
      color: COL_ORANGE,
      tier: 3,
      cells: [
        [1, 2], [1, 3], [1, 4], [1, 5], [2, 2], [3, 3], [4, 4], [5, 5], [6, 4], [7, 3], [8, 2], [9, 2], [9, 3], [9, 4], [9, 5]
      ] // 15 px
    },
    {
      name: 'KASK',
      color: COL_YELLOW,
      tier: 3,
      cells: [
        [1, 3], [1, 4], [1, 5], [2, 2], [2, 5], [3, 1], [3, 3], [3, 4], [4, 1], [4, 2], [4, 5], [5, 2], [5, 4], [6, 3], [7, 4], [7, 5]
      ] // 16 px
    }
  ];

  // Safe helpers for LemonBox pixel UI
  function getLB() {
    return window.LemonBox || {};
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var ix = Math.round(x);
    var iy = Math.round(y);
    var iw = Math.round(w);
    var ih = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(ix + 2, iy + 2, iw, ih);
    }
    ctx.fillStyle = fill || COL_PANEL;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = border || COL_WHITE;
    ctx.fillRect(ix, iy, iw, 2);
    ctx.fillRect(ix, iy + ih - 2, iw, 2);
    ctx.fillRect(ix, iy, 2, ih);
    ctx.fillRect(ix + iw - 2, iy, 2, ih);
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size || 10) + 'px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = outline;
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || COL_WHITE;
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function cellKey(r, c) {
    return r + ',' + c;
  }

  function cellScreenRect(r, c) {
    var x = c < HALF_COLS
      ? LEFT_GRID_X + c * CELL_SIZE
      : RIGHT_GRID_X + (c - HALF_COLS) * CELL_SIZE;
    var y = GRID_Y + r * CELL_SIZE;
    return { x: x, y: y, w: CELL_SIZE, h: CELL_SIZE };
  }

  function cellScreenCenter(r, c) {
    var rect = cellScreenRect(r, c);
    return {
      x: rect.x + rect.w * 0.5,
      y: rect.y + rect.h * 0.5
    };
  }

  function pointToRightCell(px, py) {
    var pad = 6;
    if (
      px < RIGHT_GRID_X - pad ||
      px > RIGHT_GRID_X + HALF_COLS * CELL_SIZE + pad ||
      py < GRID_Y - pad ||
      py > GRID_Y + GRID_H + pad
    ) {
      return null;
    }
    var localC = Math.floor((px - RIGHT_GRID_X) / CELL_SIZE);
    var r = Math.floor((py - GRID_Y) / CELL_SIZE);
    if (localC < 0) localC = 0;
    if (localC >= HALF_COLS) localC = HALF_COLS - 1;
    if (r < 0) r = 0;
    if (r >= GRID_ROWS) r = GRID_ROWS - 1;
    var c = HALF_COLS + localC;
    var rx = px - (RIGHT_GRID_X + localC * CELL_SIZE);
    var ry = py - (GRID_Y + r * CELL_SIZE);
    return { r: r, c: c, rx: rx, ry: ry };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function createGame(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    function randRange(min, max) {
      return min + rng() * (max - min);
    }

    function randInt(min, max) {
      return Math.floor(randRange(min, max + 1));
    }

    // Visual background motes
    var bgMotes = [];
    for (var mi = 0; mi < 26; mi++) {
      bgMotes.push({
        x: 16 + Math.floor(rng() * 328),
        y: 16 + Math.floor(rng() * 608),
        speed: 10 + rng() * 22,
        size: rng() > 0.65 ? 3 : 2,
        phase: rng() * Math.PI * 2,
        color: mi % 3 === 0 ? COL_CYAN : (mi % 3 === 1 ? COL_GREEN : COL_PURPLE)
      });
    }

    // Shuffled pattern deck grouped by tier for smooth pacing
    var patternOrder = [];
    function buildPatternDeck() {
      var t1 = [];
      var t2 = [];
      var t3 = [];
      for (var i = 0; i < PATTERNS.length; i++) {
        if (PATTERNS[i].tier === 1) t1.push(i);
        else if (PATTERNS[i].tier === 2) t2.push(i);
        else t3.push(i);
      }
      function shuffleArr(arr) {
        for (var k = arr.length - 1; k > 0; k--) {
          var j = Math.floor(rng() * (k + 1));
          var tmp = arr[k];
          arr[k] = arr[j];
          arr[j] = tmp;
        }
      }
      shuffleArr(t1);
      shuffleArr(t2);
      shuffleArr(t3);
      patternOrder = t1.concat(t2, t3);
    }
    buildPatternDeck();

    // Procedural fallback pattern generator (8..16 pixels on left 6x12)
    function generateProceduralPattern(roundNum) {
      var palette = [COL_CYAN, COL_GREEN, COL_PINK, COL_YELLOW, COL_PURPLE, COL_ORANGE];
      var color = palette[roundNum % palette.length];
      var targetCount = clamp(10 + (roundNum % 6), 8, 16);
      var used = {};
      var cells = [];
      var r = randInt(2, 5);
      var c = randInt(2, 5);
      used[cellKey(r, c)] = true;
      cells.push([r, c]);

      var guard = 0;
      while (cells.length < targetCount && guard < 200) {
        guard++;
        var base = cells[Math.floor(rng() * cells.length)];
        var dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, -1]];
        var d = dirs[Math.floor(rng() * dirs.length)];
        var nr = clamp(base[0] + d[0], 1, 10);
        var nc = clamp(base[1] + d[1], 1, 5);
        var k = cellKey(nr, nc);
        if (!used[k]) {
          used[k] = true;
          cells.push([nr, nc]);
        }
      }
      return {
        name: 'HOLO #' + (roundNum + 1),
        color: color,
        cells: cells
      };
    }

    // Core match state
    var state = {
      started: false,
      ended: false,
      elapsed: 0,
      timeLeft: api.duration || GAME_DURATION,
      roundIndex: 0,
      phase: 'play', // 'play' | 'clear'
      clearTimer: 0,
      roundWinnerId: null,
      roundWinnerName: '',
      pattern: null,
      leftMap: {},        // key "r,c" -> target index (0..N-1)
      rightTargetMap: {}, // key "r,rc" -> target index (0..N-1)
      rightTargets: [],   // array of { r, c, srcC, idx }
      playerState: {},    // pid -> { lockedIdxMap, lockedCount, completedCount, streak, wrongCount, wrongCooldowns, scoreFlash, scoreFlashColor }
      botState: {},       // pid -> { queue, qPos, timer, pendingCorrect, cfg }
      // Local visual effects
      lockAnims: {},      // key "r,rc" -> 0..1 pop timer
      wrongFlashes: {},   // key "r,rc" -> remaining sec
      laserBeams: [],     // { r, color, life, maxLife }
      localDrag: {
        active: false,
        lastX: 0,
        lastY: 0,
        lastCellKey: null,
        hoverCell: null
      },
      kbdCursor: { r: 4, c: 6, active: false },
      syncTimer: 0,
      dirtySync: false,
      bannerFlash: 0,
      urgentTickSec: -1
    };

    function getPlayerById(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function ensurePlayerStates() {
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!state.playerState[p.id]) {
          state.playerState[p.id] = {
            lockedIdxMap: {},
            lockedCount: 0,
            completedCount: 0,
            streak: 0,
            wrongCount: 0,
            wrongCooldowns: {},
            scoreFlash: 0,
            scoreFlashColor: COL_GREEN
          };
        }
      }
    }

    function setupBotForPattern(p) {
      var diff = p.difficulty || 'normal';
      var cfg = BOT_CFG[diff] || BOT_CFG.normal;

      // Scan active left-half cells' mirror coordinates systematically (row-by-row or col-by-col)
      var coords = [];
      for (var i = 0; i < state.rightTargets.length; i++) {
        coords.push({
          r: state.rightTargets[i].r,
          c: state.rightTargets[i].c,
          idx: i
        });
      }

      var scanMode = Math.floor(rng() * 3);
      coords.sort(function (a, b) {
        if (scanMode === 0) {
          // Top-to-bottom, inner-to-outer
          return a.r !== b.r ? a.r - b.r : a.c - b.c;
        }
        if (scanMode === 1) {
          // Top-to-bottom, alternating snake sweep
          if (a.r !== b.r) return a.r - b.r;
          return (a.r % 2 === 0) ? (a.c - b.c) : (b.c - a.c);
        }
        // Bottom-to-top sweep
        return a.r !== b.r ? b.r - a.r : a.c - b.c;
      });

      state.botState[p.id] = {
        queue: coords,
        qPos: 0,
        timer: randRange(cfg.reactMin, cfg.reactMax),
        pendingCorrect: null,
        cfg: cfg
      };
    }

    function loadPattern(patternObj, roundNum) {
      state.roundIndex = roundNum;
      state.phase = 'play';
      state.clearTimer = 0;
      state.roundWinnerId = null;
      state.roundWinnerName = '';
      state.pattern = patternObj;
      state.leftMap = {};
      state.rightTargetMap = {};
      state.rightTargets = [];
      state.lockAnims = {};
      state.wrongFlashes = {};
      state.laserBeams = [];
      state.localDrag.lastCellKey = null;
      state.bannerFlash = 0.45;

      var cells = patternObj.cells || [];
      for (var i = 0; i < cells.length; i++) {
        var r = cells[i][0];
        var c = cells[i][1];
        var rc = (GRID_COLS - 1) - c; // Exact horizontal mirror: 11 - c
        state.leftMap[cellKey(r, c)] = i;
        state.rightTargetMap[cellKey(r, rc)] = i;
        state.rightTargets.push({ r: r, c: rc, srcC: c, idx: i });
      }

      ensurePlayerStates();
      for (var pi = 0; pi < players.length; pi++) {
        var p = players[pi];
        var ps = state.playerState[p.id];
        ps.lockedIdxMap = {};
        ps.lockedCount = 0;
        ps.wrongCooldowns = {};
        if (p.isBot && api.isHost) {
          setupBotForPattern(p);
        }
      }
    }

    function pickPatternForRound(roundNum) {
      if (roundNum < patternOrder.length) {
        var base = PATTERNS[patternOrder[roundNum]];
        return {
          name: base.name,
          color: base.color,
          cells: base.cells.slice()
        };
      }
      return generateProceduralPattern(roundNum);
    }

    function startNewRound(roundNum) {
      var pat = pickPatternForRound(roundNum);
      loadPattern(pat, roundNum);
      if (api.isHost) {
        broadcastSync();
      }
    }

    function buildSyncPayload() {
      var pList = [];
      var lockedByPid = {};
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var ps = state.playerState[p.id];
        var lockedArr = [];
        if (ps && ps.lockedIdxMap) {
          for (var k in ps.lockedIdxMap) {
            if (Object.prototype.hasOwnProperty.call(ps.lockedIdxMap, k) && ps.lockedIdxMap[k]) {
              lockedArr.push(Number(k));
            }
          }
        }
        lockedByPid[p.id] = lockedArr;
        pList.push({
          id: p.id,
          score: p.score,
          lockedCount: ps ? ps.lockedCount : 0,
          completedCount: ps ? ps.completedCount : 0,
          streak: ps ? ps.streak : 0
        });
      }
      return {
        t: 'sync',
        round: state.roundIndex,
        phase: state.phase,
        clearTimer: state.clearTimer,
        winnerId: state.roundWinnerId,
        winnerName: state.roundWinnerName,
        pattern: state.pattern,
        players: pList,
        lockedByPid: lockedByPid
      };
    }

    function broadcastSync() {
      if (!api.isHost || typeof api.broadcastPublic !== 'function') return;
      state.dirtySync = false;
      state.syncTimer = SYNC_INTERVAL;
      api.broadcastPublic(buildSyncPayload());
    }

    function spawnLaserBeam(r, color) {
      state.laserBeams.push({
        r: r,
        color: color || COL_GREEN,
        life: 0.28,
        maxLife: 0.28
      });
    }

    function handlePaint(pid, r, c, isOptimisticClient) {
      if (!state.started || state.ended || state.phase !== 'play') return false;
      if (r < 0 || r >= GRID_ROWS || c < HALF_COLS || c >= GRID_COLS) return false;

      ensurePlayerStates();
      var ps = state.playerState[pid];
      var player = getPlayerById(pid);
      if (!ps || !player) return false;

      var isLocal = pid === api.localPlayerId;
      var k = cellKey(r, c);
      var targetIdx = state.rightTargetMap[k];

      if (targetIdx !== undefined) {
        // Already locked for this player? Ignore silently
        if (ps.lockedIdxMap[targetIdx]) return false;

        ps.lockedIdxMap[targetIdx] = true;
        ps.lockedCount += 1;
        ps.streak += 1;
        ps.scoreFlash = 0.35;
        ps.scoreFlashColor = COL_GREEN;

        if (!isOptimisticClient && api.isHost) {
          api.addScore(pid, PTS_CORRECT);
        }

        if (isLocal) {
          state.lockAnims[k] = 1.0;
          var pos = cellScreenCenter(r, c);
          spawnLaserBeam(r, state.pattern ? state.pattern.color : COL_GREEN);
          api.burst(pos.x, pos.y, state.pattern ? state.pattern.color : COL_GREEN, 7);
          api.popup(pos.x, pos.y - 6, '+' + PTS_CORRECT, COL_GREEN);
          if (ps.streak >= 3 && ps.streak % 3 === 0) {
            api.sfx.combo(Math.min(8, Math.floor(ps.streak / 2)));
          } else {
            api.sfx.good();
          }
        }

        // Check pattern completion!
        if (ps.lockedCount >= state.rightTargets.length && state.rightTargets.length > 0) {
          if (!isOptimisticClient && api.isHost) {
            ps.completedCount += 1;
            api.addScore(pid, PTS_FIRST_BONUS);
            state.phase = 'clear';
            state.clearTimer = CLEAR_DELAY;
            state.roundWinnerId = pid;
            state.roundWinnerName = player.name.slice(0, 7);
            state.bannerFlash = 0.65;

            if (isLocal) {
              api.sfx.win();
              api.shake(7);
              api.burst(MIRROR_CX, GRID_Y + GRID_H * 0.45, COL_YELLOW, 24);
              api.burst(RIGHT_GRID_X + 80, GRID_Y + GRID_H * 0.5, COL_GREEN, 18);
              api.popup(MIRROR_CX, GRID_Y + 90, '+' + PTS_FIRST_BONUS + ' İLK!', COL_YELLOW);
            } else {
              api.sfx.combo(3);
              api.shake(4);
              api.burst(MIRROR_CX, GRID_Y + GRID_H * 0.45, player.color || COL_CYAN, 16);
              api.popup(MIRROR_CX, GRID_Y + 90, player.name.slice(0, 7) + ' +25!', player.color || COL_CYAN);
            }
            broadcastSync();
          }
        } else if (!isOptimisticClient && api.isHost) {
          state.dirtySync = true;
        }
        return true;
      } else {
        // Wrong cell painted -> flash red and -2
        if (ps.wrongCooldowns[k] && ps.wrongCooldowns[k] > 0) return false;
        ps.wrongCooldowns[k] = WRONG_COOLDOWN;
        ps.streak = 0;
        ps.wrongCount += 1;
        ps.scoreFlash = 0.38;
        ps.scoreFlashColor = COL_PINK;

        if (!isOptimisticClient && api.isHost) {
          api.addScore(pid, PTS_WRONG);
          state.dirtySync = true;
        }

        if (isLocal) {
          state.wrongFlashes[k] = WRONG_COOLDOWN;
          var wpos = cellScreenCenter(r, c);
          api.sfx.bad();
          api.shake(4);
          api.burst(wpos.x, wpos.y, COL_PINK, 6);
          api.popup(wpos.x, wpos.y - 4, String(PTS_WRONG), COL_PINK);
        }
        return true;
      }
    }

    function submitLocalPaint(r, c) {
      if (!state.started || state.ended || state.phase !== 'play') return;
      if (api.isHost) {
        handlePaint(api.localPlayerId, r, c, false);
      } else {
        var changed = handlePaint(api.localPlayerId, r, c, true);
        if (changed && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'paint',
            r: r,
            c: c,
            round: state.roundIndex
          });
        }
      }
    }

    // Pick a 1-cell shifted wrong neighbor for Easy/Normal bots
    function findShiftedWrongCell(targetR, targetC) {
      var offsets = [
        [0, -1], [0, 1], [-1, 0], [1, 0]
      ];
      // Shuffle offsets
      for (var i = offsets.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var t = offsets[i];
        offsets[i] = offsets[j];
        offsets[j] = t;
      }
      for (var oi = 0; oi < offsets.length; oi++) {
        var nr = targetR + offsets[oi][0];
        var nc = targetC + offsets[oi][1];
        if (nr >= 0 && nr < GRID_ROWS && nc >= HALF_COLS && nc < GRID_COLS) {
          if (state.rightTargetMap[cellKey(nr, nc)] === undefined) {
            return { r: nr, c: nc };
          }
        }
      }
      return null;
    }

    function updateBots(dt) {
      if (!api.isHost || state.phase !== 'play' || !state.started || state.ended) return;

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!p.isBot) continue;
        var bs = state.botState[p.id];
        var ps = state.playerState[p.id];
        if (!bs || !ps) continue;

        bs.timer -= dt;
        if (bs.timer > 0) continue;

        // If bot previously slipped by 1 cell, now it corrects onto the exact mirror coordinate
        if (bs.pendingCorrect) {
          var fix = bs.pendingCorrect;
          bs.pendingCorrect = null;
          handlePaint(p.id, fix.r, fix.c, false);
          if (state.phase !== 'play') return;
          bs.timer = randRange(bs.cfg.stepMin, bs.cfg.stepMax);
          continue;
        }

        // Advance queue to next unlocked mirror cell
        while (bs.qPos < bs.queue.length && ps.lockedIdxMap[bs.queue[bs.qPos].idx]) {
          bs.qPos++;
        }
        if (bs.qPos >= bs.queue.length) continue;

        var target = bs.queue[bs.qPos];
        bs.qPos++;

        // Decide whether bot slips 1 cell (never happens for hard bot: mistakeChance === 0)
        if (bs.cfg.mistakeChance > 0 && rng() < bs.cfg.mistakeChance) {
          var wrongCell = findShiftedWrongCell(target.r, target.c);
          if (wrongCell) {
            handlePaint(p.id, wrongCell.r, wrongCell.c, false);
            bs.pendingCorrect = { r: target.r, c: target.c };
            bs.timer = randRange(bs.cfg.correctMin, bs.cfg.correctMax);
            continue;
          }
        }

        // Paint exact mirror coordinate
        handlePaint(p.id, target.r, target.c, false);
        if (state.phase !== 'play') return;

        // Slight speed bonus if next cell in scan is directly adjacent
        var nextDelay = randRange(bs.cfg.stepMin, bs.cfg.stepMax);
        if (bs.qPos < bs.queue.length) {
          var nxt = bs.queue[bs.qPos];
          var dist = Math.abs(nxt.r - target.r) + Math.abs(nxt.c - target.c);
          if (dist === 1) nextDelay *= 0.86;
        }
        bs.timer = nextDelay;
      }
    }

    // Forgiving tap target resolution: if tap lands within 4px of an unlocked target cell's border, snap to it
    function resolveTapCell(px, py) {
      var hit = pointToRightCell(px, py);
      if (!hit) return null;
      var localPs = state.playerState[api.localPlayerId];
      var k = cellKey(hit.r, hit.c);
      var idx = state.rightTargetMap[k];
      if (idx !== undefined && (!localPs || !localPs.lockedIdxMap[idx])) {
        return { r: hit.r, c: hit.c };
      }

      // Check subtle 4px edge snap to adjacent unlocked target cell
      var snapMargin = 4.5;
      var candidates = [];
      if (hit.rx < snapMargin && hit.c > HALF_COLS) candidates.push([hit.r, hit.c - 1]);
      if (hit.rx > CELL_SIZE - snapMargin && hit.c < GRID_COLS - 1) candidates.push([hit.r, hit.c + 1]);
      if (hit.ry < snapMargin && hit.r > 0) candidates.push([hit.r - 1, hit.c]);
      if (hit.ry > CELL_SIZE - snapMargin && hit.r < GRID_ROWS - 1) candidates.push([hit.r + 1, hit.c]);

      for (var i = 0; i < candidates.length; i++) {
        var cr = candidates[i][0];
        var cc = candidates[i][1];
        var cIdx = state.rightTargetMap[cellKey(cr, cc)];
        if (cIdx !== undefined && (!localPs || !localPs.lockedIdxMap[cIdx])) {
          return { r: cr, c: cc };
        }
      }
      return { r: hit.r, c: hit.c };
    }

    // Drag painting with smooth path sampling and corner-graze forgiveness
    function processDragPoint(px, py) {
      var hit = pointToRightCell(px, py);
      if (!hit) {
        state.localDrag.hoverCell = null;
        return;
      }
      state.localDrag.hoverCell = { r: hit.r, c: hit.c };
      var k = cellKey(hit.r, hit.c);
      if (k === state.localDrag.lastCellKey) return;

      var isTarget = state.rightTargetMap[k] !== undefined;
      if (isTarget) {
        state.localDrag.lastCellKey = k;
        submitLocalPaint(hit.r, hit.c);
      } else {
        // Require finger inside inner core (3px inset) before triggering wrong penalty on drag
        // so grazing a cell corner while moving diagonally between two target pixels feels fair
        var inset = 3.2;
        if (
          hit.rx >= inset &&
          hit.rx <= CELL_SIZE - inset &&
          hit.ry >= inset &&
          hit.ry <= CELL_SIZE - inset
        ) {
          state.localDrag.lastCellKey = k;
          submitLocalPaint(hit.r, hit.c);
        }
      }
    }

    // Initialize first pattern immediately so render() looks complete during 3-2-1 countdown
    ensurePlayerStates();
    loadPattern(pickPatternForRound(0), 0);

    // ================= RENDER HELPERS =================
    function drawNeonPixelTile(ctx, x, y, size, color, alpha, lockedBadge, pulseScale) {
      var pad = 2;
      var s = size - pad * 2;
      var extra = pulseScale ? Math.round(pulseScale * 3) : 0;
      var tx = Math.round(x + pad - extra);
      var ty = Math.round(y + pad - extra);
      var tw = s + extra * 2;
      var th = s + extra * 2;

      ctx.save();
      ctx.globalAlpha = alpha !== undefined ? alpha : 1;

      // Subtle outer glow
      ctx.fillStyle = color;
      ctx.globalAlpha = (alpha !== undefined ? alpha : 1) * 0.22;
      ctx.fillRect(tx - 1, ty - 1, tw + 2, th + 2);

      // Dark pixel outline
      ctx.globalAlpha = alpha !== undefined ? alpha : 1;
      ctx.fillStyle = COL_BG;
      ctx.fillRect(tx, ty, tw, th);

      // Main neon fill
      ctx.fillStyle = color;
      ctx.fillRect(tx + 1, ty + 1, tw - 2, th - 2);

      // 32-bit bevel highlight (top & left)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(tx + 2, ty + 2, tw - 5, 3);
      ctx.fillRect(tx + 2, ty + 2, 3, th - 5);

      // 32-bit bevel shadow (bottom & right)
      ctx.fillStyle = 'rgba(11, 12, 24, 0.35)';
      ctx.fillRect(tx + 3, ty + th - 4, tw - 4, 3);
      ctx.fillRect(tx + tw - 4, ty + 3, 3, th - 4);

      // Center specular dot
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(tx + 4, ty + 4, 3, 3);

      // Lock verification corners for painted right-half pixels
      if (lockedBadge) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(tx + tw - 5, ty + 2, 3, 3);
      }

      ctx.restore();
    }

    function drawBackground(ctx) {
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle cyber blueprint grid
      ctx.fillStyle = 'rgba(0, 240, 255, 0.035)';
      for (var gx = 20; gx < LOGICAL_W; gx += 24) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 20; gy < LOGICAL_H; gy += 24) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Drifting holo motes
      for (var i = 0; i < bgMotes.length; i++) {
        var m = bgMotes[i];
        var a = 0.14 + 0.14 * Math.sin(state.elapsed * 2.5 + m.phase);
        ctx.fillStyle = m.color;
        ctx.globalAlpha = a;
        ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
      }
      ctx.globalAlpha = 1;
    }

    function drawTopBanner(ctx) {
      var patColor = state.pattern ? state.pattern.color : COL_GREEN;
      var borderColor = state.phase === 'clear'
        ? COL_YELLOW
        : (state.bannerFlash > 0 ? patColor : COL_GREEN);

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, COL_PANEL, borderColor, '#060711');

      var localPs = state.playerState[api.localPlayerId];
      var locked = localPs ? localPs.lockedCount : 0;
      var total = state.rightTargets.length || 1;

      // Top row (y = 26 -> 16px from TOP_Y=10)
      var roundLabel = 'DESEN #' + (state.roundIndex + 1);
      var patName = state.pattern ? state.pattern.name : 'HOLO';
      drawText(ctx, roundLabel + ' • ' + patName, TOP_X + 12, TOP_Y + 17, 10, patColor, 'left', COL_BG);

      if (state.phase === 'clear') {
        var winTag = state.roundWinnerId === api.localPlayerId
          ? 'SEN KAZANDIN! +25'
          : (state.roundWinnerName + ' +25!');
        drawText(ctx, winTag, TOP_X + TOP_W - 12, TOP_Y + 17, 9, COL_YELLOW, 'right', COL_BG);
      } else {
        drawText(ctx, 'İLK +25', TOP_X + TOP_W - 12, TOP_Y + 17, 9, COL_YELLOW, 'right', COL_BG);
      }

      // Bottom row (y = 49 -> 19px from bottom=68)
      // Local progress bar
      var barX = TOP_X + 12;
      var barY = TOP_Y + 34;
      var barW = 148;
      var barH = 14;
      ctx.fillStyle = '#090A15';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#2B325E';
      ctx.fillRect(barX, barY, barW, 1);
      ctx.fillRect(barX, barY + barH - 1, barW, 1);
      ctx.fillRect(barX, barY, 1, barH);
      ctx.fillRect(barX + barW - 1, barY, 1, barH);

      var fillRatio = clamp(locked / total, 0, 1);
      var fillW = Math.round((barW - 4) * fillRatio);
      if (fillW > 0) {
        ctx.fillStyle = fillRatio >= 1 ? COL_YELLOW : COL_GREEN;
        ctx.fillRect(barX + 2, barY + 2, fillW, barH - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(barX + 2, barY + 2, fillW, 3);
      }

      drawText(ctx, locked + '/' + total, barX + barW + 8, TOP_Y + 42, 9, COL_WHITE, 'left', COL_BG);

      // Right side status / streak
      if (localPs && localPs.streak >= 2 && state.phase === 'play') {
        drawText(ctx, 'SERİ x' + localPs.streak, TOP_X + TOP_W - 12, TOP_Y + 42, 9, COL_CYAN, 'right', COL_BG);
      } else {
        drawText(ctx, '+3 DOĞRU / -2 HATA', TOP_X + TOP_W - 12, TOP_Y + 42, 8, COL_MUTED, 'right', COL_BG);
      }
    }

    function drawHoloPlayfield(ctx) {
      var borderCol = state.localDrag.active ? COL_GREEN : '#2E3666';
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, COL_PANEL, borderCol, '#060711');

      // Sub-header labels (y = 89 -> 15px below FIELD_Y=74)
      drawText(ctx, 'SOL: KAYNAK', LEFT_GRID_X + (HALF_COLS * CELL_SIZE) * 0.5, FIELD_Y + 15, 8, COL_CYAN, 'center', COL_BG);
      drawText(ctx, 'SAĞ: AYNA BOYA', RIGHT_GRID_X + (HALF_COLS * CELL_SIZE) * 0.5, FIELD_Y + 15, 8, COL_GREEN, 'center', COL_BG);

      // Grid backdrop panels
      var halfW = HALF_COLS * CELL_SIZE;
      ctx.fillStyle = '#0F1329';
      ctx.fillRect(LEFT_GRID_X, GRID_Y, halfW, GRID_H);

      ctx.fillStyle = '#131834';
      ctx.fillRect(RIGHT_GRID_X, GRID_Y, halfW, GRID_H);

      // Subtle checkerboard shading on right half for precision readability
      for (var cr = 0; cr < GRID_ROWS; cr++) {
        for (var cc = 0; cc < HALF_COLS; cc++) {
          if ((cr + cc) % 2 === 1) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
            ctx.fillRect(LEFT_GRID_X + cc * CELL_SIZE, GRID_Y + cr * CELL_SIZE, CELL_SIZE, CELL_SIZE);
            ctx.fillStyle = 'rgba(0, 255, 157, 0.03)';
            ctx.fillRect(RIGHT_GRID_X + cc * CELL_SIZE, GRID_Y + cr * CELL_SIZE, CELL_SIZE, CELL_SIZE);
          }
        }
      }

      // Grid lines
      ctx.fillStyle = '#20284F';
      for (var c1 = 0; c1 <= HALF_COLS; c1++) {
        var lx = LEFT_GRID_X + c1 * CELL_SIZE;
        ctx.fillRect(lx, GRID_Y, 1, GRID_H);
      }
      ctx.fillStyle = '#273163';
      for (var c2 = 0; c2 <= HALF_COLS; c2++) {
        var rx = RIGHT_GRID_X + c2 * CELL_SIZE;
        ctx.fillRect(rx, GRID_Y, 1, GRID_H);
      }
      for (var rLine = 0; rLine <= GRID_ROWS; rLine++) {
        var gy = GRID_Y + rLine * CELL_SIZE;
        ctx.fillStyle = rLine % 3 === 0 ? '#323E78' : '#20284F';
        ctx.fillRect(LEFT_GRID_X, gy, halfW, 1);
        ctx.fillStyle = rLine % 3 === 0 ? '#3A4A8A' : '#273163';
        ctx.fillRect(RIGHT_GRID_X, gy, halfW, 1);
      }

      // Outer border of left (cyan) and right (neon green) halves
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(LEFT_GRID_X, GRID_Y, halfW, GRID_H);
      ctx.strokeStyle = state.localDrag.active ? COL_GREEN : 'rgba(0, 255, 157, 0.65)';
      ctx.lineWidth = 2;
      ctx.strokeRect(RIGHT_GRID_X, GRID_Y, halfW, GRID_H);

      var localPs = state.playerState[api.localPlayerId];
      var patColor = state.pattern ? state.pattern.color : COL_CYAN;

      // Active row mirror sight beam when touching / hovering / using keyboard cursor
      var activeAim = state.localDrag.hoverCell || (state.kbdCursor.active ? state.kbdCursor : null);
      if (activeAim && state.phase === 'play' && state.started) {
        var aimRowY = GRID_Y + activeAim.r * CELL_SIZE;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.fillRect(LEFT_GRID_X + 1, aimRowY + 1, halfW - 2, CELL_SIZE - 2);
        ctx.fillStyle = 'rgba(0, 255, 157, 0.09)';
        ctx.fillRect(RIGHT_GRID_X + 1, aimRowY + 1, halfW - 2, CELL_SIZE - 2);
      }

      // Draw left-half source pixels
      for (var i = 0; i < state.rightTargets.length; i++) {
        var t = state.rightTargets[i];
        var leftRect = cellScreenRect(t.r, t.srcC);
        var isSynced = localPs && localPs.lockedIdxMap[t.idx];
        var breath = 0.90 + 0.10 * Math.sin(state.elapsed * 5 + i * 0.45);
        drawNeonPixelTile(ctx, leftRect.x, leftRect.y, CELL_SIZE, patColor, breath, false, 0);

        // Synced indicator dot on left cell once player mirrors it
        if (isSynced) {
          ctx.fillStyle = COL_GREEN;
          ctx.fillRect(leftRect.x + CELL_SIZE - 7, leftRect.y + CELL_SIZE - 7, 4, 4);
        }
      }

      // Draw right-half locked pixels (and faint hologram preview on clear if rival won)
      for (var j = 0; j < state.rightTargets.length; j++) {
        var rt = state.rightTargets[j];
        var rightRect = cellScreenRect(rt.r, rt.c);
        var rk = cellKey(rt.r, rt.c);
        var isLocked = localPs && localPs.lockedIdxMap[rt.idx];

        if (isLocked) {
          var anim = state.lockAnims[rk] || 0;
          drawNeonPixelTile(ctx, rightRect.x, rightRect.y, CELL_SIZE, patColor, 1.0, true, anim);
        } else if (state.phase === 'clear') {
          // Show completed symmetric holo-art cleanly during brief round clear
          drawNeonPixelTile(ctx, rightRect.x, rightRect.y, CELL_SIZE, patColor, 0.55, false, 0);
        }
      }

      // Draw wrong-cell red flashes
      for (var wk in state.wrongFlashes) {
        if (!Object.prototype.hasOwnProperty.call(state.wrongFlashes, wk)) continue;
        var wLeft = state.wrongFlashes[wk];
        if (wLeft <= 0) continue;
        var parts = wk.split(',');
        var wr = Number(parts[0]);
        var wc = Number(parts[1]);
        var wRect = cellScreenRect(wr, wc);
        var wAlpha = clamp(wLeft / WRONG_COOLDOWN, 0, 1);

        ctx.save();
        ctx.globalAlpha = wAlpha * 0.85;
        ctx.fillStyle = COL_PINK;
        ctx.fillRect(wRect.x + 2, wRect.y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
        // Pixel X mark
        ctx.fillStyle = '#FFFFFF';
        for (var d = 6; d < CELL_SIZE - 6; d += 3) {
          ctx.fillRect(wRect.x + d, wRect.y + d, 3, 3);
          ctx.fillRect(wRect.x + CELL_SIZE - 3 - d, wRect.y + d, 3, 3);
        }
        ctx.restore();
      }

      // Horizontal lock laser beams connecting left source to mirrored right cell
      for (var bi = 0; bi < state.laserBeams.length; bi++) {
        var beam = state.laserBeams[bi];
        var bAlpha = clamp(beam.life / beam.maxLife, 0, 1);
        var by = GRID_Y + beam.r * CELL_SIZE + Math.floor(CELL_SIZE * 0.5);
        ctx.save();
        ctx.globalAlpha = bAlpha * 0.7;
        ctx.fillStyle = beam.color;
        ctx.fillRect(LEFT_GRID_X + 2, by - 2, (RIGHT_GRID_X + halfW) - LEFT_GRID_X - 4, 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(LEFT_GRID_X + 2, by - 1, (RIGHT_GRID_X + halfW) - LEFT_GRID_X - 4, 2);
        ctx.restore();
      }

      // Aim reticle on right half + mirrored ghost reticle on left half
      if (activeAim && state.phase === 'play' && state.started) {
        var aRect = cellScreenRect(activeAim.r, activeAim.c);
        var mSrcC = (GRID_COLS - 1) - activeAim.c;
        var mRect = cellScreenRect(activeAim.r, mSrcC);

        drawReticle(ctx, aRect.x, aRect.y, CELL_SIZE, COL_GREEN);
        drawReticle(ctx, mRect.x, mRect.y, CELL_SIZE, COL_CYAN);
      }

      // Center Glowing Vertical Laser Mirror Line!
      drawMirrorLaser(ctx);

      // Clear phase victory banner floating across mid-grid
      if (state.phase === 'clear') {
        var bx = 34;
        var byBox = GRID_Y + 124;
        var bw = 292;
        var bh = 74;
        var isLocalWin = state.roundWinnerId === api.localPlayerId;
        drawBox(ctx, bx, byBox, bw, bh, 'rgba(11, 12, 24, 0.94)', isLocalWin ? COL_YELLOW : COL_CYAN, '#05060E');
        var headline = isLocalWin
          ? 'MÜKEMMEL SİMETRİ! +25'
          : (state.roundWinnerName + ' TAMAMLADI! +25');
        drawText(ctx, headline, LOGICAL_W * 0.5, byBox + 25, 10, isLocalWin ? COL_YELLOW : COL_CYAN, 'center', COL_BG);
        drawText(ctx, 'YENİ HOLO-DESEN GELİYOR...', LOGICAL_W * 0.5, byBox + 50, 8, COL_WHITE, 'center', COL_BG);
      }

      // Live 4-player completion race strip (y: 434..468)
      drawRaceStrip(ctx);

      // Contextual hint / feedback bar (y: 472..502)
      drawPlayfieldFooter(ctx);
    }

    function drawReticle(ctx, x, y, size, color) {
      var len = 6;
      ctx.fillStyle = color;
      // Top-left
      ctx.fillRect(x + 1, y + 1, len, 2);
      ctx.fillRect(x + 1, y + 1, 2, len);
      // Top-right
      ctx.fillRect(x + size - 1 - len, y + 1, len, 2);
      ctx.fillRect(x + size - 3, y + 1, 2, len);
      // Bottom-left
      ctx.fillRect(x + 1, y + size - 3, len, 2);
      ctx.fillRect(x + 1, y + size - 1 - len, 2, len);
      // Bottom-right
      ctx.fillRect(x + size - 1 - len, y + size - 3, len, 2);
      ctx.fillRect(x + size - 3, y + size - 1 - len, 2, len);
    }

    function drawMirrorLaser(ctx) {
      var pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 9);

      // Outer laser aura
      ctx.save();
      ctx.fillStyle = COL_CYAN;
      ctx.globalAlpha = 0.18 * pulse;
      ctx.fillRect(MIRROR_CX - 6, GRID_Y - 2, 12, GRID_H + 4);

      ctx.fillStyle = COL_GREEN;
      ctx.globalAlpha = 0.32 * pulse;
      ctx.fillRect(MIRROR_CX - 3, GRID_Y - 2, 6, GRID_H + 4);

      // Crisp inner beam
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = COL_CYAN;
      ctx.fillRect(MIRROR_CX - 2, GRID_Y - 2, 4, GRID_H + 4);

      // Bright white core
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(MIRROR_CX - 1, GRID_Y, 2, GRID_H);

      // Traveling energy pulses along the vertical laser mirror
      for (var pIdx = 0; pIdx < 4; pIdx++) {
        var norm = ((state.elapsed * 0.55 + pIdx * 0.25) % 1);
        var py = GRID_Y + Math.floor(norm * (GRID_H - 12));
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(MIRROR_CX - 2, py, 4, 8);
      }

      // Row alignment ticks on mirror seam (every 3 rows)
      ctx.fillStyle = COL_YELLOW;
      for (var rr = 3; rr < GRID_ROWS; rr += 3) {
        var ty = GRID_Y + rr * CELL_SIZE - 1;
        ctx.fillRect(MIRROR_CX - 4, ty, 8, 2);
      }

      // Top & bottom metallic laser emitter nozzles
      ctx.fillStyle = '#2B3568';
      ctx.fillRect(MIRROR_CX - 7, GRID_Y - 6, 14, 6);
      ctx.fillRect(MIRROR_CX - 7, GRID_Y + GRID_H, 14, 6);
      ctx.fillStyle = COL_CYAN;
      ctx.fillRect(MIRROR_CX - 4, GRID_Y - 4, 8, 3);
      ctx.fillRect(MIRROR_CX - 4, GRID_Y + GRID_H + 1, 8, 3);
      ctx.restore();
    }

    function drawRaceStrip(ctx) {
      var stripX = FIELD_X + 8;
      var stripY = 434;
      var stripW = FIELD_W - 16; // 324
      var stripH = 34;

      ctx.fillStyle = '#0D1022';
      ctx.fillRect(stripX, stripY, stripW, stripH);
      ctx.fillStyle = '#252C56';
      ctx.fillRect(stripX, stripY, stripW, 1);
      ctx.fillRect(stripX, stripY + stripH - 1, stripW, 1);

      var count = Math.max(1, players.length);
      var slotGap = 6;
      var slotW = Math.floor((stripW - 12 - slotGap * (count - 1)) / count);
      var total = state.rightTargets.length || 1;

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var ps = state.playerState[p.id];
        var sx = stripX + 6 + i * (slotW + slotGap);
        var locked = ps ? ps.lockedCount : 0;
        var ratio = clamp(locked / total, 0, 1);
        var pCol = p.color || SEAT_COLORS[i % SEAT_COLORS.length];

        // Mini label + count
        var shortTag = p.id === api.localPlayerId ? 'SEN' : p.name.slice(0, 4).toUpperCase();
        drawText(ctx, shortTag, sx, stripY + 11, 7, pCol, 'left', COL_BG);
        drawText(ctx, locked + '/' + total, sx + slotW, stripY + 11, 7, COL_WHITE, 'right', COL_BG);

        // Mini progress track
        var trackY = stripY + 21;
        ctx.fillStyle = '#191E3D';
        ctx.fillRect(sx, trackY, slotW, 8);
        var fw = Math.round(slotW * ratio);
        if (fw > 0) {
          ctx.fillStyle = ratio >= 1 ? COL_YELLOW : pCol;
          ctx.fillRect(sx, trackY, fw, 8);
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.fillRect(sx, trackY, fw, 2);
        }
      }
    }

    function drawPlayfieldFooter(ctx) {
      var fx = FIELD_X + 8;
      var fy = 472;
      var fw = FIELD_W - 16;
      var fh = 28;

      ctx.fillStyle = '#161A33';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#2B3466';
      ctx.fillRect(fx, fy, fw, 1);
      ctx.fillRect(fx, fy + fh - 1, fw, 1);

      var msg = 'PARMAĞINI SAĞ YARIDA DOKUNDUR & SÜRÜKLE!';
      var col = COL_MUTED;

      var total = state.rightTargets.length || 1;
      var localPs = state.playerState[api.localPlayerId];

      // Check if any rival is dangerously close to finishing
      var urgentRival = null;
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (p.id === api.localPlayerId) continue;
        var ps = state.playerState[p.id];
        if (ps && total - ps.lockedCount <= 2 && total - ps.lockedCount > 0) {
          urgentRival = p;
          break;
        }
      }

      if (!state.started) {
        msg = 'HAZIR OL! SOL ŞEKLİN AYNASINI SAĞA ÇİZ!';
        col = COL_YELLOW;
      } else if (state.phase === 'clear') {
        msg = 'HARİKA! SONRAKİ HOLO-AYNA YÜKLENİYOR...';
        col = COL_GREEN;
      } else if (state.timeLeft <= 5.5) {
        msg = 'SON SANİYELER! HIZLI BOYA!';
        col = COL_PINK;
      } else if (urgentRival) {
        msg = 'DİKKAT! ' + urgentRival.name.slice(0, 7).toUpperCase() + ' BİTİRMEK ÜZERE!';
        col = COL_ORANGE;
      } else if (localPs && localPs.streak >= 4) {
        msg = 'SÜPER HOLO-SERİ x' + localPs.streak + '! DEVAM ET!';
        col = COL_GREEN;
      }

      drawText(ctx, msg, fx + fw * 0.5, fy + fh * 0.5, 8, col, 'center', COL_BG);
    }

    function drawBottomScoreboards(ctx) {
      // Determine current leader score
      var maxScore = -999999;
      for (var li = 0; li < players.length; li++) {
        if (players[li].score > maxScore) maxScore = players[li].score;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP; // 10, 96, 182, 268 -> ends at 350
        var cy = CARDS_Y;            // 514..626
        var p = players[i];

        if (!p) {
          drawBox(ctx, cx, cy, CARD_W, CARD_H, '#101120', '#232744', '#060711');
          drawText(ctx, 'BOŞ', cx + CARD_W * 0.5, cy + CARD_H * 0.5, 9, '#3A416E', 'center');
          continue;
        }

        var ps = state.playerState[p.id];
        var isLocal = p.id === api.localPlayerId;
        var isLeader = p.score === maxScore && maxScore > 0;
        var seatCol = p.color || SEAT_COLORS[i % SEAT_COLORS.length];
        var borderCol = isLeader ? COL_YELLOW : (isLocal ? COL_GREEN : seatCol);
        var bgCol = isLocal ? '#181E38' : COL_PANEL;

        if (ps && ps.scoreFlash > 0) {
          borderCol = ps.scoreFlashColor;
        }

        drawBox(ctx, cx, cy, CARD_W, CARD_H, bgCol, borderCol, '#060711');

        // Top badge (y = 528 -> 14px from top border 514)
        var topBadge = isLocal ? 'SEN' : (p.isBot ? 'BOT' : 'P' + (i + 1));
        drawText(ctx, topBadge, cx + 8, cy + 14, 7, isLocal ? COL_GREEN : COL_MUTED, 'left', COL_BG);

        // Completed patterns star counter on top-right
        var stars = ps ? ps.completedCount : 0;
        drawText(ctx, '★' + stars, cx + CARD_W - 8, cy + 14, 8, stars > 0 ? COL_YELLOW : '#4E5680', 'right', COL_BG);

        // Avatar centered cleanly (y = 540..572)
        var avSize = 32;
        var avX = Math.round(cx + (CARD_W - avSize) * 0.5);
        var avY = cy + 25;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        ctx.strokeStyle = seatCol;
        ctx.lineWidth = 1;
        ctx.strokeRect(avX - 1.5, avY - 1.5, avSize + 3, avSize + 3);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, avSize);
        }

        // Player name truncated to 7 chars (y = 584)
        drawText(ctx, String(p.name || 'Oyuncu').slice(0, 7), cx + CARD_W * 0.5, cy + 70, 8, COL_WHITE, 'center', COL_BG);

        // Score pill (y = 605 -> 21px from bottom border 626)
        var scoreColor = (ps && ps.scoreFlash > 0)
          ? ps.scoreFlashColor
          : (isLeader ? COL_YELLOW : seatCol);
        drawText(ctx, String(p.score), cx + CARD_W * 0.5, cy + 91, 13, scoreColor, 'center', COL_BG);
      }
    }

    // ================= INSTANCE LIFECYCLE =================
    return {
      start: function () {
        state.started = true;
        state.ended = false;
        state.urgentTickSec = -1;
        if (api.isHost) {
          broadcastSync();
        }
      },

      update: function (dt, timeLeft) {
        var step = Math.min(0.05, Math.max(0, Number(dt) || 0));
        state.elapsed += step;
        if (typeof timeLeft === 'number') {
          state.timeLeft = timeLeft;
        }

        // Animate background motes
        for (var i = 0; i < bgMotes.length; i++) {
          bgMotes[i].y -= bgMotes[i].speed * step;
          if (bgMotes[i].y < 10) {
            bgMotes[i].y = 630;
            bgMotes[i].x = 16 + Math.floor(rng() * 328);
          }
        }

        if (state.bannerFlash > 0) {
          state.bannerFlash = Math.max(0, state.bannerFlash - step);
        }

        // Decay lock pop animations
        for (var lk in state.lockAnims) {
          if (Object.prototype.hasOwnProperty.call(state.lockAnims, lk)) {
            state.lockAnims[lk] -= step * 4.5;
            if (state.lockAnims[lk] <= 0) delete state.lockAnims[lk];
          }
        }

        // Decay wrong-cell red flashes
        for (var wk in state.wrongFlashes) {
          if (Object.prototype.hasOwnProperty.call(state.wrongFlashes, wk)) {
            state.wrongFlashes[wk] -= step;
            if (state.wrongFlashes[wk] <= 0) delete state.wrongFlashes[wk];
          }
        }

        // Decay horizontal laser beams
        for (var bi = state.laserBeams.length - 1; bi >= 0; bi--) {
          state.laserBeams[bi].life -= step;
          if (state.laserBeams[bi].life <= 0) {
            state.laserBeams.splice(bi, 1);
          }
        }

        // Decay per-player cooldowns and score flashes
        for (var pi = 0; pi < players.length; pi++) {
          var ps = state.playerState[players[pi].id];
          if (!ps) continue;
          if (ps.scoreFlash > 0) ps.scoreFlash = Math.max(0, ps.scoreFlash - step);
          for (var ck in ps.wrongCooldowns) {
            if (Object.prototype.hasOwnProperty.call(ps.wrongCooldowns, ck)) {
              ps.wrongCooldowns[ck] -= step;
              if (ps.wrongCooldowns[ck] <= 0) delete ps.wrongCooldowns[ck];
            }
          }
        }

        if (!state.started || state.ended) return;

        // Countdown tick SFX in final 5 seconds
        var ceilSec = Math.ceil(state.timeLeft);
        if (ceilSec <= 5 && ceilSec >= 1 && ceilSec !== state.urgentTickSec) {
          state.urgentTickSec = ceilSec;
          api.sfx.tick();
        }

        // Handle brief round clear transition
        if (state.phase === 'clear') {
          state.clearTimer -= step;
          if (state.clearTimer <= 0 && api.isHost) {
            startNewRound(state.roundIndex + 1);
          }
          return;
        }

        // Update smart bots on Host
        updateBots(step);

        // Throttled public sync from Host
        if (api.isHost) {
          state.syncTimer -= step;
          if (state.dirtySync && state.syncTimer <= 0) {
            broadcastSync();
          }
        }
      },

      render: function (ctx) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;

        drawBackground(ctx);
        drawTopBanner(ctx);
        drawHoloPlayfield(ctx);
        drawBottomScoreboards(ctx);

        ctx.restore();
      },

      onPointerDown: function (x, y) {
        if (!state.started || state.ended || state.phase !== 'play') return;
        state.kbdCursor.active = false;

        var cell = resolveTapCell(x, y);
        if (!cell) {
          state.localDrag.active = false;
          state.localDrag.hoverCell = null;
          return;
        }

        state.localDrag.active = true;
        state.localDrag.lastX = x;
        state.localDrag.lastY = y;
        state.localDrag.hoverCell = { r: cell.r, c: cell.c };
        state.localDrag.lastCellKey = cellKey(cell.r, cell.c);

        submitLocalPaint(cell.r, cell.c);
      },

      onPointerMove: function (x, y) {
        if (!state.started || state.ended || state.phase !== 'play') return;

        if (!state.localDrag.active) {
          var hover = pointToRightCell(x, y);
          state.localDrag.hoverCell = hover ? { r: hover.r, c: hover.c } : null;
          return;
        }

        // Interpolate fast drag movements every 6px so no cell is skipped
        var dx = x - state.localDrag.lastX;
        var dy = y - state.localDrag.lastY;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var steps = Math.max(1, Math.ceil(dist / 6));

        for (var s = 1; s <= steps; s++) {
          var t = s / steps;
          var sx = state.localDrag.lastX + dx * t;
          var sy = state.localDrag.lastY + dy * t;
          processDragPoint(sx, sy);
          if (state.phase !== 'play') break;
        }

        state.localDrag.lastX = x;
        state.localDrag.lastY = y;
      },

      onPointerUp: function () {
        state.localDrag.active = false;
        state.localDrag.lastCellKey = null;
        state.localDrag.hoverCell = null;
      },

      onRemoteAction: function (playerId, action) {
        if (!api.isHost || !action || typeof action !== 'object') return;
        if (action.type === 'paint') {
          if (typeof action.round === 'number' && action.round !== state.roundIndex) return;
          handlePaint(playerId, Number(action.r), Number(action.c), false);
        }
      },

      onPrivateData: function () {
        // No hidden private roles in Simetri Ustası
      },

      onPublicData: function (payload) {
        if (api.isHost || !payload || payload.t !== 'sync') return;

        // If new round arrived, load the Host's exact pattern
        if (payload.round !== state.roundIndex && payload.pattern) {
          loadPattern(payload.pattern, payload.round);
        }

        // Detect transition into clear phase on client
        var prevPhase = state.phase;
        state.phase = payload.phase || 'play';
        state.clearTimer = typeof payload.clearTimer === 'number' ? payload.clearTimer : 0;
        state.roundWinnerId = payload.winnerId || null;
        state.roundWinnerName = payload.winnerName || '';

        if (prevPhase !== 'clear' && state.phase === 'clear') {
          state.bannerFlash = 0.65;
          if (state.roundWinnerId === api.localPlayerId) {
            api.sfx.win();
            api.shake(7);
            api.burst(MIRROR_CX, GRID_Y + GRID_H * 0.45, COL_YELLOW, 24);
            api.popup(MIRROR_CX, GRID_Y + 90, '+' + PTS_FIRST_BONUS + ' İLK!', COL_YELLOW);
          } else {
            api.sfx.combo(3);
            api.shake(4);
            api.burst(MIRROR_CX, GRID_Y + GRID_H * 0.45, COL_CYAN, 16);
            api.popup(MIRROR_CX, GRID_Y + 90, state.roundWinnerName + ' +25!', COL_CYAN);
          }
        }

        // Sync player scores and locked cell maps
        ensurePlayerStates();
        if (Array.isArray(payload.players)) {
          for (var i = 0; i < payload.players.length; i++) {
            var sp = payload.players[i];
            if (typeof api.setScore === 'function') {
              api.setScore(sp.id, sp.score);
            }
            var ps = state.playerState[sp.id];
            if (ps) {
              ps.lockedCount = sp.lockedCount || 0;
              ps.completedCount = sp.completedCount || 0;
              ps.streak = sp.streak || 0;
            }
          }
        }

        if (payload.lockedByPid) {
          for (var pid in payload.lockedByPid) {
            if (!Object.prototype.hasOwnProperty.call(payload.lockedByPid, pid)) continue;
            var ps2 = state.playerState[pid];
            if (!ps2) continue;
            var arr = payload.lockedByPid[pid];
            var newMap = {};
            if (Array.isArray(arr)) {
              for (var k = 0; k < arr.length; k++) {
                newMap[arr[k]] = true;
              }
            }
            ps2.lockedIdxMap = newMap;
            ps2.lockedCount = Array.isArray(arr) ? arr.length : 0;
          }
        }
      },

      onKeyDown: function (key) {
        if (!state.started || state.ended || state.phase !== 'play') return;
        var k = String(key || '').toLowerCase();
        if (k === 'arrowup' || k === 'w') {
          state.kbdCursor.active = true;
          state.kbdCursor.r = clamp(state.kbdCursor.r - 1, 0, GRID_ROWS - 1);
        } else if (k === 'arrowdown' || k === 's') {
          state.kbdCursor.active = true;
          state.kbdCursor.r = clamp(state.kbdCursor.r + 1, 0, GRID_ROWS - 1);
        } else if (k === 'arrowleft' || k === 'a') {
          state.kbdCursor.active = true;
          state.kbdCursor.c = clamp(state.kbdCursor.c - 1, HALF_COLS, GRID_COLS - 1);
        } else if (k === 'arrowright' || k === 'd') {
          state.kbdCursor.active = true;
          state.kbdCursor.c = clamp(state.kbdCursor.c + 1, HALF_COLS, GRID_COLS - 1);
        } else if (k === ' ' || k === 'enter') {
          state.kbdCursor.active = true;
          submitLocalPaint(state.kbdCursor.r, state.kbdCursor.c);
        }
      },

      destroy: function () {
        state.ended = true;
        state.localDrag.active = false;
        state.laserBeams = [];
        state.lockAnims = {};
        state.wrongFlashes = {};
      }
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
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
