/* Lemon Interactive - Social Box
 * Mini-Game #36: Damga Duvarı (Parti)
 * Visual Mini-Theme: Sokak Duvarı (8x8 Piksel Çizim + Alan Kapma)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'damga-duvari';
  var GAME_NUMBER = '36';
  var GAME_TITLE = 'Damga Duvarı';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = '8x8 çıkartmanı çiz, sonra hareketli sokak duvarına fırlatıp alan kapla!';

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

  // Phase 1: 8x8 Sticker Designer geometry
  var STAMP_DIM = 8;
  var STAMP_CELLS = 64;
  var DRAW_CELL = 34; // 8 * 34 = 272px
  var DRAW_W = STAMP_DIM * DRAW_CELL;
  var DRAW_X = 44; // 44..316
  var DRAW_Y = 108; // 108..380

  // Phase 1 touch controls (all >= 48x48px)
  var TOOL_Y = 388;
  var TOOL_H = 48;
  var SWATCH_W = 50;
  var SWATCH_GAP = 5;
  var SWATCH_X0 = 16; // 4 swatches: 16, 71, 126, 181 (end 231)
  var ERASER_BTN = { x: 237, y: TOOL_Y, w: 52, h: TOOL_H };
  var CLEAR_BTN = { x: 293, y: TOOL_Y, w: 51, h: TOOL_H };

  var ACTION_Y = 444;
  var ACTION_H = 56;
  var PRESET_BTN = { x: 16, y: ACTION_Y, w: 144, h: ACTION_H };
  var READY_BTN = { x: 168, y: ACTION_Y, w: 176, h: ACTION_H };

  // Phase 2: Scrolling Street Brick Wall geometry
  var ROOF_X = 14;
  var ROOF_Y = 78;
  var ROOF_W = 332;
  var ROOF_H = 26;

  var WALL_X = 14;
  var WALL_Y = 106;
  var WALL_W = 332;
  var WALL_H = 348; // bottom = 454

  var DOCK_X = 14;
  var DOCK_Y = 458;
  var DOCK_W = 332;
  var DOCK_H = 46; // bottom = 504

  // Wall coverage grid
  var TILE_SIZE = 16;
  var WALL_ROWS = 21; // 21 * 16 = 336px
  var GRID_TOP = WALL_Y + 6; // 112..448
  var STAMP_DRAW_PX = 48; // 48x48 visual stamp on wall (3x3 coverage tiles)

  // Timing & Gameplay Constants
  var PHASE1_MAX_SEC = 12.0;
  var TRANSITION_SEC = 0.72;
  var THROW_COOLDOWN = 0.55;
  var FLIGHT_DURATION = 0.14;
  var INPUT_BUFFER_SEC = 0.13;
  var WALL_SPEED_BASE = 42;
  var WALL_SPEED_RUSH = 62;
  var SYNC_INTERVAL = 0.22;
  var RIVAL_BONUS_PTS = 5;

  // 32-bit Modern Pixel Art Palette
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_SURFACE = '#1B1E38';
  var COL_BORDER = '#3E4782';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_WHITE = '#F4F6FF';
  var COL_MUTED = '#8A95C9';
  var SEAT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // 8x8 Pixel Sticker Presets
  // Legend: '.' empty, '1' player seat color, '2' white highlight, '3' accent A, '4' accent B
  var STAR_PRESET = {
    name: 'YILDIZ',
    rows: [
      '...11...',
      '...12...',
      '11112111',
      '.112211.',
      '..1111..',
      '.11..11.',
      '11....11',
      '1......1'
    ]
  };

  var PRESETS = [
    STAR_PRESET,
    {
      name: 'ŞİMŞEK',
      rows: [
        '....111.',
        '...121..',
        '..121...',
        '.112111.',
        '...1211.',
        '..121...',
        '.111....',
        '.1......'
      ]
    },
    {
      name: 'TAÇ',
      rows: [
        '........',
        '1..11..1',
        '1.1221.1',
        '11111111',
        '13144131',
        '11111111',
        '.111111.',
        '........'
      ]
    },
    {
      name: 'KURUKAFA',
      rows: [
        '..2222..',
        '.222222.',
        '22122122',
        '22122122',
        '22222222',
        '.221122.',
        '..2.2.2.',
        '..2.2.2.'
      ]
    },
    {
      name: 'UZAYLI',
      rows: [
        '.1....1.',
        '..1..1..',
        '.111111.',
        '11211211',
        '11111111',
        '1.1111.1',
        '1.1..1.1',
        '..1..1..'
      ]
    },
    {
      name: 'KALP',
      rows: [
        '........',
        '.11..11.',
        '12111111',
        '11111111',
        '11111111',
        '.111111.',
        '..1111..',
        '...11...'
      ]
    },
    {
      name: 'ELMAS',
      rows: [
        '..1111..',
        '.122111.',
        '12111111',
        '11133111',
        '.113311.',
        '..1111..',
        '...11...',
        '........'
      ]
    },
    {
      name: 'ALEV',
      rows: [
        '....1...',
        '...11...',
        '..1311..',
        '.132311.',
        '.132231.',
        '11322311',
        '.113311.',
        '..1111..'
      ]
    },
    {
      name: 'GÜLÜCÜK',
      rows: [
        '..1111..',
        '.111111.',
        '11211211',
        '11111111',
        '12111121',
        '11222211',
        '.111111.',
        '..1111..'
      ]
    },
    {
      name: 'ROKET',
      rows: [
        '...11...',
        '..1221..',
        '..1111..',
        '.113311.',
        '11133111',
        '1.1111.1',
        '..4114..',
        '...44...'
      ]
    }
  ];

  // Bot difficulty tuning
  var BOT_CFG = {
    easy: {
      drawInterval: 0.24,
      throwDelayMin: 0.45,
      throwDelayMax: 0.88,
      aimJitter: 18,
      topPool: 8,
      randomPickChance: 0.32
    },
    normal: {
      drawInterval: 0.16,
      throwDelayMin: 0.20,
      throwDelayMax: 0.48,
      aimJitter: 10,
      topPool: 4,
      randomPickChance: 0.12
    },
    hard: {
      drawInterval: 0.10,
      throwDelayMin: 0.06,
      throwDelayMax: 0.20,
      aimJitter: 4,
      topPool: 2,
      randomPickChance: 0.0
    }
  };

  // Helper wrappers referencing window.LemonBox safely
  function getLB() {
    return window.LemonBox || {};
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || COL_BORDER;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || COL_SURFACE;
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 14) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), x + 2, y + 2);
    }
    ctx.fillStyle = color || COL_WHITE;
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function buildPlayerPalette(seatColor) {
    var c1 = seatColor || COL_YELLOW;
    var c2 = COL_WHITE;
    var c3 = (c1 === COL_YELLOW) ? COL_PURPLE : COL_YELLOW;
    var c4 = (c1 === COL_PINK) ? COL_CYAN : COL_PINK;
    return [null, c1, c2, c3, c4];
  }

  function createEmptyGrid() {
    var g = new Array(STAMP_CELLS);
    for (var i = 0; i < STAMP_CELLS; i++) g[i] = 0;
    return g;
  }

  function presetToGrid(preset) {
    var g = createEmptyGrid();
    var rows = preset.rows;
    for (var r = 0; r < STAMP_DIM; r++) {
      var line = rows[r] || '........';
      for (var c = 0; c < STAMP_DIM; c++) {
        var ch = line.charAt(c);
        var val = 0;
        if (ch === '1') val = 1;
        else if (ch === '2') val = 2;
        else if (ch === '3') val = 3;
        else if (ch === '4') val = 4;
        g[r * STAMP_DIM + c] = val;
      }
    }
    return g;
  }

  function countFilledPixels(grid) {
    var n = 0;
    for (var i = 0; i < STAMP_CELLS; i++) {
      if (grid[i] > 0) n++;
    }
    return n;
  }

  function encodeGrid(grid) {
    var s = '';
    for (var i = 0; i < STAMP_CELLS; i++) {
      s += String(grid[i] || 0);
    }
    return s;
  }

  function decodeGrid(str) {
    var g = createEmptyGrid();
    if (typeof str !== 'string') return g;
    var len = Math.min(STAMP_CELLS, str.length);
    for (var i = 0; i < len; i++) {
      var v = parseInt(str.charAt(i), 10);
      g[i] = (v >= 1 && v <= 4) ? v : 0;
    }
    return g;
  }

  function createGame(api) {
    var players = (api && api.players) ? api.players : [];
    var localId = api ? api.localPlayerId : (players[0] ? players[0].id : null);
    var isHost = api ? !!api.isHost : true;
    var duration = (api && api.duration) ? api.duration : GAME_DURATION;

    function rand() {
      if (api && typeof api.rng === 'function') return api.rng();
      return Math.random();
    }

    function sfxTap() { if (api && api.sfx && api.sfx.tap) api.sfx.tap(); }
    function sfxGood() { if (api && api.sfx && api.sfx.good) api.sfx.good(); }
    function sfxBad() { if (api && api.sfx && api.sfx.bad) api.sfx.bad(); }
    function sfxCombo(n) { if (api && api.sfx && api.sfx.combo) api.sfx.combo(n); }
    function sfxTick() { if (api && api.sfx && api.sfx.tick) api.sfx.tick(); }
    function sfxStart() { if (api && api.sfx && api.sfx.start) api.sfx.start(); }
    function burst(x, y, col, cnt) { if (api && api.burst) api.burst(x, y, col, cnt); }
    function popup(x, y, txt, col) { if (api && api.popup) api.popup(x, y, txt, col); }
    function shake(pwr) { if (api && api.shake) api.shake(pwr); }

    // Per-player state
    var pMap = {};
    var pList = [];
    var usedPresets = {};

    function initPlayers() {
      pMap = {};
      pList = [];
      usedPresets = {};
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var seatCol = p.color || SEAT_COLORS[i % SEAT_COLORS.length];
        var palette = buildPlayerPalette(seatCol);
        var stateObj = {
          id: p.id,
          slot: typeof p.slot === 'number' ? p.slot : i,
          name: (p.name || ('P' + (i + 1))).slice(0, 7),
          avatarId: typeof p.avatarId === 'number' ? p.avatarId : (i % 8),
          color: seatCol,
          palette: palette,
          isHuman: !!p.isHuman,
          isLocal: p.id === localId || !!p.isLocal,
          isBot: !!p.isBot,
          difficulty: p.difficulty || 'normal',
          score: 0,
          grid: createEmptyGrid(),
          ready: false,
          cooldown: 0,
          stampCount: 0,
          stealCount: 0,
          streak: 0,
          cardFlash: 0,
          lastThrowTime: -10,
          // Bot specific state
          botTargetGrid: null,
          botDrawOrder: [],
          botDrawIdx: 0,
          botDrawTimer: 0,
          botThrowTimer: 0.45
        };

        if (stateObj.isBot) {
          // Pick a distinct fun preset for each bot (excluding index 0 star unless needed)
          var startIdx = 1 + Math.floor(rand() * (PRESETS.length - 1));
          var chosenIdx = startIdx;
          for (var tries = 0; tries < PRESETS.length; tries++) {
            var idx = (startIdx + tries) % PRESETS.length;
            if (idx === 0 && PRESETS.length > 1) continue;
            if (!usedPresets[idx]) {
              chosenIdx = idx;
              break;
            }
          }
          usedPresets[chosenIdx] = true;
          stateObj.botTargetGrid = presetToGrid(PRESETS[chosenIdx]);
          var order = [];
          for (var c = 0; c < STAMP_CELLS; c++) {
            if (stateObj.botTargetGrid[c] > 0) order.push(c);
          }
          // Shuffle draw order lightly so bot looks organic while drawing
          for (var s = order.length - 1; s > 0; s--) {
            var sw = Math.floor(rand() * (s + 1));
            var tmp = order[s];
            order[s] = order[sw];
            order[sw] = tmp;
          }
          stateObj.botDrawOrder = order;
          var cfg = BOT_CFG[stateObj.difficulty] || BOT_CFG.normal;
          stateObj.botDrawTimer = 0.25 + rand() * 0.4 + cfg.drawInterval;
          stateObj.botThrowTimer = 0.35 + rand() * 0.45;
        }

        pMap[p.id] = stateObj;
        pList.push(stateObj);
      }
    }

    initPlayers();

    // Game phase state
    // phase: 'design' | 'transition' | 'wall' | 'done'
    var started = false;
    var destroyed = false;
    var phase = 'design';
    var elapsed = 0;
    var timeLeft = duration;
    var designTimeLeft = PHASE1_MAX_SEC;
    var transitionTimer = 0;
    var lastDesignWholeSec = Math.ceil(PHASE1_MAX_SEC);
    var lastFinalWholeSec = 10;
    var rushAnnounced = false;
    var syncTimer = 0;
    var animTime = 0;

    // Local Phase 1 designer state
    var selectedColorIdx = 1; // 1..4, 0 = eraser
    var isPainting = false;
    var paintValue = 1;
    var lastDrawCell = null;
    var presetCycleIdx = -1;
    var dirtyGridSyncTimer = 0;
    var gridDirty = false;
    var designPulse = 0;

    // Phase 2 Scrolling Street Wall state
    var wallScrollX = 0;
    var wallSpeed = WALL_SPEED_BASE;
    var generatedCols = 0;
    var nextBonusCol = 5;
    var nextDecoCol = 3;
    var wallGrid = {}; // col -> Array(WALL_ROWS) of owner playerId or null
    var wallBonus = {}; // col -> Array(WALL_ROWS) of 0|1
    var bonusPanels = []; // { col, row, wCols, hRows, capturedByCount }
    var wallDecos = []; // cosmetic brick vents / chalk posters / cracks
    var placedStamps = []; // { id, playerId, worldX, wallY, rot, scalePop, splatters }
    var flyingStamps = []; // { playerId, startX, startY, targetWorldX, targetWallY, t, dur, isOptimistic, resolved }
    var nextStampSeq = 1;

    // Local Phase 2 aiming & input buffer
    var aimScreenX = WALL_X + Math.round(WALL_W * 0.5);
    var aimScreenY = WALL_Y + Math.round(WALL_H * 0.5);
    var bufferedTap = null; // { worldX, wallY, ttl }
    var wallFlashAlpha = 0;

    // Pre-generate initial wall columns so Phase 2 is ready immediately
    function ensureWallGenerated(targetCol) {
      while (generatedCols <= targetCol) {
        var col = generatedCols;
        var colArr = new Array(WALL_ROWS);
        var bonArr = new Array(WALL_ROWS);
        for (var r = 0; r < WALL_ROWS; r++) {
          colArr[r] = null;
          bonArr[r] = 0;
        }
        wallGrid[col] = colArr;
        wallBonus[col] = bonArr;

        // Spawn Golden Poster Frames deterministically every 8..11 columns
        if (col === nextBonusCol) {
          var pw = (rand() < 0.45) ? 4 : 3;
          var ph = 3;
          var pr = 2 + Math.floor(rand() * (WALL_ROWS - ph - 4));
          bonusPanels.push({
            col: col,
            row: pr,
            wCols: pw,
            hRows: ph,
            pulseOff: rand() * Math.PI * 2
          });
          nextBonusCol = col + 7 + Math.floor(rand() * 4);
        }

        // Cosmetic street wall details (pipes, vents, posters)
        if (col === nextDecoCol) {
          wallDecos.push({
            col: col,
            row: 1 + Math.floor(rand() * (WALL_ROWS - 4)),
            kind: Math.floor(rand() * 3) // 0: brick vent, 1: chalk arrow, 2: crack
          });
          nextDecoCol = col + 5 + Math.floor(rand() * 6);
        }

        generatedCols++;
      }

      // Mark bonus tiles for newly created columns
      for (var i = 0; i < bonusPanels.length; i++) {
        var bp = bonusPanels[i];
        for (var bc = bp.col; bc < bp.col + bp.wCols; bc++) {
          if (!wallBonus[bc]) continue;
          for (var br = bp.row; br < bp.row + bp.hRows; br++) {
            if (br >= 0 && br < WALL_ROWS) {
              wallBonus[bc][br] = 1;
            }
          }
        }
      }
    }

    ensureWallGenerated(36);

    function getLocalPlayer() {
      return pMap[localId] || pList[0] || null;
    }

    function getWallOwner(col, row) {
      if (row < 0 || row >= WALL_ROWS) return null;
      var cArr = wallGrid[col];
      return cArr ? cArr[row] : null;
    }

    function isWallBonus(col, row) {
      if (row < 0 || row >= WALL_ROWS) return false;
      var bArr = wallBonus[col];
      return bArr ? bArr[row] === 1 : false;
    }

    function setWallOwner(col, row, pid) {
      if (row < 0 || row >= WALL_ROWS) return;
      if (!wallGrid[col]) ensureWallGenerated(col + 4);
      if (wallGrid[col]) wallGrid[col][row] = pid;
    }

    function assignDefaultStarIfEmpty(ps) {
      if (!ps) return;
      if (countFilledPixels(ps.grid) === 0) {
        ps.grid = presetToGrid(STAR_PRESET);
      }
    }

    function finishBotDesignsIfNeeded() {
      for (var i = 0; i < pList.length; i++) {
        var ps = pList[i];
        if (ps.isBot && ps.botTargetGrid) {
          for (var c = 0; c < STAMP_CELLS; c++) {
            ps.grid[c] = ps.botTargetGrid[c];
          }
          ps.ready = true;
        } else {
          assignDefaultStarIfEmpty(ps);
          ps.ready = true;
        }
      }
    }

    function allHumansReady() {
      var hasHuman = false;
      for (var i = 0; i < pList.length; i++) {
        if (pList[i].isHuman) {
          hasHuman = true;
          if (!pList[i].ready) return false;
        }
      }
      return hasHuman;
    }

    function beginWallTransition() {
      if (phase !== 'design') return;
      finishBotDesignsIfNeeded();
      phase = 'transition';
      transitionTimer = TRANSITION_SEC;
      wallFlashAlpha = 0.65;
      sfxStart();
      shake(4);

      var lp = getLocalPlayer();
      if (lp) {
        burst(LOGICAL_W * 0.5, FIELD_Y + FIELD_H * 0.45, lp.color, 18);
      }
      popup(LOGICAL_W * 0.5, FIELD_Y + 120, 'DUVAR AÇILIYOR!', COL_YELLOW);

      if (isHost && api && api.broadcastPublic) {
        var grids = {};
        for (var i = 0; i < pList.length; i++) {
          grids[pList[i].id] = encodeGrid(pList[i].grid);
        }
        api.broadcastPublic({
          type: 'phase_wall',
          grids: grids,
          wallScrollX: wallScrollX
        });
      }
    }

    // Evaluate a candidate stamp footprint at (worldX, wallY) for player pid
    function evaluateStampSpot(worldX, wallY, pid) {
      var centerCol = Math.floor(worldX / TILE_SIZE);
      var rawRow = Math.floor((wallY - GRID_TOP) / TILE_SIZE);
      var centerRow = clamp(rawRow, 1, WALL_ROWS - 2);
      ensureWallGenerated(centerCol + 6);

      var emptyCount = 0;
      var bonusEmptyCount = 0;
      var rivalCount = 0;
      var ownCount = 0;

      for (var dc = -1; dc <= 1; dc++) {
        for (var dr = -1; dr <= 1; dr++) {
          var c = centerCol + dc;
          var r = centerRow + dr;
          var owner = getWallOwner(c, r);
          if (owner === null) {
            emptyCount++;
            if (isWallBonus(c, r)) bonusEmptyCount++;
          } else if (owner === pid) {
            ownCount++;
          } else {
            rivalCount++;
          }
        }
      }

      var emptyPts = 0;
      if (emptyCount > 0) {
        emptyPts = Math.round(5.5 + (emptyCount / 9) * 4.5 + (bonusEmptyCount / 9) * 4.0);
        emptyPts = clamp(emptyPts, 6, 14);
      }
      var rivalBonus = rivalCount > 0 ? RIVAL_BONUS_PTS : 0;
      var totalPts = emptyPts + rivalBonus;

      return {
        centerCol: centerCol,
        centerRow: centerRow,
        emptyCount: emptyCount,
        bonusEmptyCount: bonusEmptyCount,
        rivalCount: rivalCount,
        ownCount: ownCount,
        emptyPts: emptyPts,
        rivalBonus: rivalBonus,
        totalPts: totalPts
      };
    }

    function createSplatters(col, seedVal) {
      var arr = [];
      var s = Math.abs(Math.floor(seedVal * 997)) + 13;
      for (var i = 0; i < 6; i++) {
        s = (s * 1664525 + 1013904223) & 0x7fffffff;
        var ang = ((s % 360) / 180) * Math.PI;
        s = (s * 1664525 + 1013904223) & 0x7fffffff;
        var dist = 24 + (s % 12);
        var sz = (i % 2 === 0) ? 4 : 3;
        arr.push({
          dx: Math.round(Math.cos(ang) * dist),
          dy: Math.round(Math.sin(ang) * dist),
          sz: sz,
          col: col
        });
      }
      return arr;
    }

    // Apply a stamp impact onto the street wall
    function applyStampImpact(pid, worldX, wallY, stampId, forcedPts, forcedRival, forcedBonus) {
      var ps = pMap[pid];
      if (!ps) return;

      var clampedWallY = clamp(wallY, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);
      var evalRes = evaluateStampSpot(worldX, clampedWallY, pid);

      // Commit tile ownership on wall grid
      for (var dc = -1; dc <= 1; dc++) {
        for (var dr = -1; dr <= 1; dr++) {
          setWallOwner(evalRes.centerCol + dc, evalRes.centerRow + dr, pid);
        }
      }

      var pts = (typeof forcedPts === 'number') ? forcedPts : evalRes.totalPts;
      var didRival = (typeof forcedRival === 'boolean') ? forcedRival : (evalRes.rivalCount > 0);
      var didBonus = (typeof forcedBonus === 'boolean') ? forcedBonus : (evalRes.bonusEmptyCount >= 3);

      // Record visual decal
      var rot = (((stampId || nextStampSeq) % 5) - 2) * 0.045;
      var snappedWorldX = (evalRes.centerCol + 0.5) * TILE_SIZE;
      var snappedWallY = GRID_TOP + (evalRes.centerRow + 0.5) * TILE_SIZE;

      placedStamps.push({
        id: stampId || (nextStampSeq++),
        playerId: pid,
        worldX: snappedWorldX,
        wallY: snappedWallY,
        rot: rot,
        scalePop: 1.0,
        splatters: createSplatters(ps.color, snappedWorldX + snappedWallY + ps.slot * 31)
      });

      ps.stampCount++;
      ps.cardFlash = 1.0;

      if (didRival) {
        ps.stealCount++;
        ps.streak++;
      } else if (pts > 0) {
        ps.streak = Math.min(ps.streak + 1, 8);
      } else {
        ps.streak = 0;
      }

      // Score update (Host authoritative; client mirrors from host)
      if (isHost && pts > 0) {
        ps.score += pts;
        if (api && typeof api.setScore === 'function') {
          api.setScore(pid, ps.score);
        } else if (api && typeof api.addScore === 'function') {
          api.addScore(pid, pts);
        }
      }

      // Visual & Audio Juice
      var sx = WALL_X + (snappedWorldX - wallScrollX);
      var sy = snappedWallY;
      var isVisible = sx >= WALL_X - 24 && sx <= WALL_X + WALL_W + 24;

      if (isVisible) {
        if (pts <= 0) {
          if (ps.isLocal) {
            sfxBad();
            popup(clamp(sx, 48, 312), clamp(sy - 16, WALL_Y + 20, WALL_Y + WALL_H - 20), 'KENDİ ALANIN!', COL_MUTED);
          }
        } else {
          var popX = clamp(sx, 54, 306);
          var popY = clamp(sy - 18, WALL_Y + 22, WALL_Y + WALL_H - 22);
          if (didRival) {
            burst(sx, sy, COL_PURPLE, ps.isLocal ? 16 : 9);
            burst(sx, sy, ps.color, ps.isLocal ? 10 : 5);
            if (ps.isLocal) {
              sfxCombo(Math.min(ps.streak + 1, 6));
              shake(5);
              popup(popX, popY, '+' + pts + ' KAPMA!', COL_PURPLE);
            } else {
              popup(popX, popY, '+' + pts + '!', ps.color);
            }
          } else if (didBonus) {
            burst(sx, sy, COL_YELLOW, ps.isLocal ? 16 : 9);
            if (ps.isLocal) {
              sfxCombo(Math.min(ps.streak, 5));
              shake(4);
              popup(popX, popY, '+' + pts + ' ALTIN!', COL_YELLOW);
            } else {
              popup(popX, popY, '+' + pts, COL_YELLOW);
            }
          } else {
            burst(sx, sy, ps.color, ps.isLocal ? 11 : 6);
            if (ps.isLocal) {
              sfxGood();
              shake(2);
              popup(popX, popY, '+' + pts, ps.color);
            } else {
              popup(popX, popY, '+' + pts, ps.color);
            }
          }
        }
      }

      // Host broadcasts impact event to peers
      if (isHost && api && api.broadcastPublic) {
        api.broadcastPublic({
          type: 'stamp_applied',
          id: placedStamps[placedStamps.length - 1].id,
          pid: pid,
          worldX: snappedWorldX,
          wallY: snappedWallY,
          pts: pts,
          didRival: didRival,
          didBonus: didBonus,
          score: ps.score
        });
      }
    }

    function launchStampThrow(pid, worldX, wallY, isOptimistic) {
      var ps = pMap[pid];
      if (!ps) return false;

      if (!isOptimistic) {
        if (ps.cooldown > 0.03) return false;
        ps.cooldown = THROW_COOLDOWN;
      }

      var cardCenterX = 10 + ps.slot * CARD_STEP + CARD_W * 0.5;
      var cardTopY = CARDS_Y + 12;

      flyingStamps.push({
        playerId: pid,
        startX: cardCenterX,
        startY: cardTopY,
        targetWorldX: worldX,
        targetWallY: clamp(wallY, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4),
        t: 0,
        dur: FLIGHT_DURATION,
        isOptimistic: !!isOptimistic
      });

      if (ps.isLocal) {
        sfxTap();
      }
      return true;
    }

    function requestLocalThrow(screenX, screenY) {
      var lp = getLocalPlayer();
      if (!lp || phase !== 'wall' || !started) return;

      var clampedX = clamp(screenX, WALL_X + 20, WALL_X + WALL_W - 20);
      var clampedY = clamp(screenY, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);
      aimScreenX = clampedX;
      aimScreenY = clampedY;

      var targetWorldX = (clampedX - WALL_X) + wallScrollX;

      if (lp.cooldown > 0.02) {
        bufferedTap = { worldX: targetWorldX, wallY: clampedY, ttl: INPUT_BUFFER_SEC };
        return;
      }

      bufferedTap = null;
      if (isHost) {
        launchStampThrow(lp.id, targetWorldX, clampedY, false);
      } else {
        lp.cooldown = THROW_COOLDOWN;
        launchStampThrow(lp.id, targetWorldX, clampedY, true);
        if (api && api.sendAction) {
          api.sendAction({
            type: 'throw_stamp',
            worldX: Math.round(targetWorldX),
            wallY: Math.round(clampedY)
          });
        }
      }
    }

    // Smart Bot Phase 2 Target Scanner
    function pickBotWallTarget(bot) {
      var cfg = BOT_CFG[bot.difficulty] || BOT_CFG.normal;
      var candidates = [];

      // Scan visible brick wall with margin so stamps land cleanly inside screen
      var minSx = WALL_X + 34;
      var maxSx = WALL_X + WALL_W - 26;
      var minSy = GRID_TOP + 24;
      var maxSy = GRID_TOP + WALL_ROWS * TILE_SIZE - 24;

      var colsToScan = 7;
      var rowsToScan = 5;

      for (var ix = 0; ix < colsToScan; ix++) {
        var sx = minSx + (ix / (colsToScan - 1)) * (maxSx - minSx);
        var wx = (sx - WALL_X) + wallScrollX;
        for (var iy = 0; iy < rowsToScan; iy++) {
          var sy = minSy + (iy / (rowsToScan - 1)) * (maxSy - minSy);
          var ev = evaluateStampSpot(wx, sy, bot.id);
          // Heuristic weight: real score + slight preference for right side (fresh wall) + rival contests
          var weight = ev.totalPts * 10 + ev.bonusEmptyCount * 3 + (ev.rivalCount > 0 ? 18 : 0) - ev.ownCount * 6;
          // Prefer slightly further right so it doesn't scroll off during flight
          weight += ix * 1.5;
          candidates.push({
            worldX: wx,
            wallY: sy,
            weight: weight,
            pts: ev.totalPts
          });
        }
      }

      // Sort descending by strategic value
      candidates.sort(function (a, b) {
        return b.weight - a.weight;
      });

      var chosen;
      if (rand() < cfg.randomPickChance && candidates.length > 6) {
        var rIdx = Math.floor(rand() * Math.min(14, candidates.length));
        chosen = candidates[rIdx];
      } else {
        var pool = Math.min(cfg.topPool, candidates.length);
        chosen = candidates[Math.floor(rand() * pool)];
      }

      var jx = (rand() * 2 - 1) * cfg.aimJitter;
      var jy = (rand() * 2 - 1) * cfg.aimJitter;
      var finalWx = chosen.worldX + jx;
      var finalWy = clamp(chosen.wallY + jy, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);

      return { worldX: finalWx, wallY: finalWy };
    }

    // Phase 1 Painting helpers
    function getDrawCellAt(x, y) {
      if (x < DRAW_X || x >= DRAW_X + DRAW_W || y < DRAW_Y || y >= DRAW_Y + DRAW_W) return null;
      var c = Math.floor((x - DRAW_X) / DRAW_CELL);
      var r = Math.floor((y - DRAW_Y) / DRAW_CELL);
      if (c < 0 || c >= STAMP_DIM || r < 0 || r >= STAMP_DIM) return null;
      return { c: c, r: r };
    }

    function paintSingleCell(lp, c, r, val) {
      var idx = r * STAMP_DIM + c;
      if (lp.grid[idx] === val) return false;
      lp.grid[idx] = val;
      gridDirty = true;
      return true;
    }

    function paintLineCells(lp, c0, r0, c1, r1, val) {
      var changed = false;
      var dx = Math.abs(c1 - c0);
      var dy = Math.abs(r1 - r0);
      var sx = c0 < c1 ? 1 : -1;
      var sy = r0 < r1 ? 1 : -1;
      var err = dx - dy;
      var cx = c0;
      var cy = r0;
      for (var step = 0; step < 32; step++) {
        if (paintSingleCell(lp, cx, cy, val)) changed = true;
        if (cx === c1 && cy === r1) break;
        var e2 = 2 * err;
        if (e2 > -dy) { err -= dy; cx += sx; }
        if (e2 < dx) { err += dx; cy += sy; }
      }
      return changed;
    }

    function sendLocalGridUpdate(forceReady) {
      var lp = getLocalPlayer();
      if (!lp) return;
      gridDirty = false;
      if (!isHost && api && api.sendAction) {
        api.sendAction({
          type: 'stamp_grid',
          grid: encodeGrid(lp.grid),
          ready: forceReady ? true : lp.ready
        });
      }
    }

    function markLocalReady() {
      var lp = getLocalPlayer();
      if (!lp || phase !== 'design' || lp.ready) return;

      var wasEmpty = countFilledPixels(lp.grid) === 0;
      if (wasEmpty) {
        lp.grid = presetToGrid(STAR_PRESET);
        popup(LOGICAL_W * 0.5, DRAW_Y + DRAW_W * 0.5, 'YILDIZ ROZETİ!', COL_YELLOW);
      } else {
        popup(READY_BTN.x + READY_BTN.w * 0.5, READY_BTN.y - 12, 'HAZIRSIN!', COL_GREEN);
      }

      lp.ready = true;
      sfxGood();
      burst(READY_BTN.x + READY_BTN.w * 0.5, READY_BTN.y + READY_BTN.h * 0.5, COL_GREEN, 14);
      sendLocalGridUpdate(true);

      if (isHost && allHumansReady()) {
        beginWallTransition();
      }
    }

    // Host periodic state sync
    function broadcastStateSync() {
      if (!isHost || !api || !api.broadcastPublic) return;
      var pStates = [];
      for (var i = 0; i < pList.length; i++) {
        var ps = pList[i];
        pStates.push({
          id: ps.id,
          score: ps.score,
          ready: ps.ready,
          stampCount: ps.stampCount,
          stealCount: ps.stealCount,
          grid: phase === 'design' ? encodeGrid(ps.grid) : null
        });
      }
      api.broadcastPublic({
        type: 'sync',
        phase: phase,
        designTimeLeft: designTimeLeft,
        wallScrollX: wallScrollX,
        wallSpeed: wallSpeed,
        players: pStates
      });
    }

    // ========================
    // RENDERING HELPERS
    // ========================

    function drawMiniStamp(ctx, grid, palette, seatColor, x, y, size, showBorder) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var sz = Math.round(size);
      var pad = showBorder ? Math.max(2, Math.round(sz * 0.08)) : 0;
      var inner = sz - pad * 2;
      var cell = inner / STAMP_DIM;

      if (showBorder) {
        // Die-cut neon sticker backing
        ctx.fillStyle = COL_BG;
        ctx.fillRect(rx - 1, ry - 1, sz + 2, sz + 2);
        ctx.fillStyle = seatColor || COL_YELLOW;
        ctx.fillRect(rx, ry, sz, sz);
        ctx.fillStyle = '#14172B';
        ctx.fillRect(rx + pad, ry + pad, inner, inner);
      }

      for (var r = 0; r < STAMP_DIM; r++) {
        for (var c = 0; c < STAMP_DIM; c++) {
          var v = grid[r * STAMP_DIM + c];
          if (v > 0 && palette[v]) {
            ctx.fillStyle = palette[v];
            var px = Math.floor(rx + pad + c * cell);
            var py = Math.floor(ry + pad + r * cell);
            var pw = Math.ceil(rx + pad + (c + 1) * cell) - px;
            var ph = Math.ceil(ry + pad + (r + 1) * cell) - py;
            ctx.fillRect(px, py, pw, ph);
          }
        }
      }

      if (showBorder) {
        // Crisp glossy pixel highlight corner
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(rx + 1, ry + 1, Math.max(3, Math.floor(sz * 0.35)), 2);
      }
    }

    function renderTopBanner(ctx) {
      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, COL_PANEL, GAME_ACCENT, '#05060C');

      var phaseLabel = '';
      var subLabel = '';
      var accentCol = GAME_ACCENT;
      var prog = 0;

      if (phase === 'design') {
        var secs = Math.max(0, Math.ceil(designTimeLeft));
        phaseLabel = 'AŞAMA 1/2 • DAMGA TASARIMI';
        subLabel = 'PARMAKLA ÇİZ! KALAN: ' + secs + 'sn';
        accentCol = secs <= 3 ? COL_PINK : COL_YELLOW;
        prog = clamp(designTimeLeft / PHASE1_MAX_SEC, 0, 1);
      } else if (phase === 'transition') {
        phaseLabel = 'SOKAK DUVARI AÇILIYOR!';
        subLabel = 'DOKUNUP DAMGANI DUVARA FIRLAT!';
        accentCol = COL_YELLOW;
        prog = 1;
      } else {
        var rem = Math.max(0, Math.ceil(timeLeft));
        phaseLabel = rem <= 10 ? 'SON 10 SN • HIZLI DUVAR!' : 'AŞAMA 2/2 • SOKAK DUVARI';
        subLabel = 'BOŞ ALAN +6..14 • RAKİP ÜSTÜ +5!';
        accentCol = rem <= 10 ? COL_PINK : COL_CYAN;
        prog = clamp(timeLeft / (duration - PHASE1_MAX_SEC + 2), 0, 1);
      }

      drawText(ctx, phaseLabel, LOGICAL_W * 0.5, TOP_Y + 20, 13, accentCol, 'center', COL_BG);
      drawText(ctx, subLabel, LOGICAL_W * 0.5, TOP_Y + 39, 11, COL_WHITE, 'center', COL_BG);

      // Progress strip at bottom inside banner
      var barX = TOP_X + 10;
      var barY = TOP_Y + 50;
      var barW = TOP_W - 20;
      var barH = 4;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = accentCol;
      ctx.fillRect(barX, barY, Math.round(barW * prog), barH);
    }

    function renderPhase1Designer(ctx) {
      var lp = getLocalPlayer();
      var grid = lp ? lp.grid : createEmptyGrid();
      var palette = lp ? lp.palette : buildPlayerPalette(COL_YELLOW);
      var seatCol = lp ? lp.color : COL_YELLOW;
      var filled = countFilledPixels(grid);

      // Playfield frame
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, COL_PANEL, COL_BORDER, '#05060C');

      // Sub-header strip (y: 78..104)
      drawText(ctx, '8x8 NEON ROZETİN', 22, 91, 12, COL_CYAN, 'left', COL_BG);
      var countTxt = filled + '/64 PX';
      drawText(ctx, countTxt, 274, 91, 11, filled > 0 ? COL_GREEN : COL_MUTED, 'right', COL_BG);

      // Live mini sticker preview at top-right of playfield
      drawMiniStamp(ctx, grid, palette, seatCol, 286, 80, 22, true);
      if (lp && lp.ready) {
        drawText(ctx, '✓', 324, 91, 14, COL_GREEN, 'center', COL_BG);
      } else {
        drawText(ctx, 'CANLI', 329, 91, 9, COL_MUTED, 'center', COL_BG);
      }

      // Outer glow border for 8x8 Canvas
      var borderCol = (lp && lp.ready) ? COL_GREEN : seatCol;
      drawBox(ctx, DRAW_X - 4, DRAW_Y - 4, DRAW_W + 8, DRAW_W + 8, '#0E1022', borderCol, '#05060C');

      // Checkerboard subtle backdrop + painted neon pixels
      for (var r = 0; r < STAMP_DIM; r++) {
        for (var c = 0; c < STAMP_DIM; c++) {
          var cx = DRAW_X + c * DRAW_CELL;
          var cy = DRAW_Y + r * DRAW_CELL;
          var val = grid[r * STAMP_DIM + c];

          // Base dark pixel grid cell
          ctx.fillStyle = ((r + c) % 2 === 0) ? '#151830' : '#191D38';
          ctx.fillRect(cx + 1, cy + 1, DRAW_CELL - 2, DRAW_CELL - 2);

          if (val > 0 && palette[val]) {
            var pCol = palette[val];
            ctx.fillStyle = pCol;
            ctx.fillRect(cx + 2, cy + 2, DRAW_CELL - 4, DRAW_CELL - 4);
            // Crisp 32-bit pixel inner top bevel & shadow
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(cx + 3, cy + 3, DRAW_CELL - 6, 4);
            ctx.fillStyle = 'rgba(0,0,0,0.24)';
            ctx.fillRect(cx + 3, cy + DRAW_CELL - 6, DRAW_CELL - 6, 3);
          }
        }
      }

      // Helpful center crosshair hint when canvas is empty
      if (filled === 0) {
        var pulseA = 0.35 + Math.sin(animTime * 5) * 0.2;
        ctx.save();
        ctx.globalAlpha = pulseA;
        drawText(ctx, 'PARMAĞINLA ÇİZ!', DRAW_X + DRAW_W * 0.5, DRAW_Y + DRAW_W * 0.5 - 12, 16, COL_WHITE, 'center', COL_BG);
        drawText(ctx, '(BOŞ = YILDIZ ROZETİ)', DRAW_X + DRAW_W * 0.5, DRAW_Y + DRAW_W * 0.5 + 14, 10, COL_YELLOW, 'center', COL_BG);
        ctx.restore();
      }

      // Ready overlay stamp if player already clicked HAZIR and waiting for other humans
      if (lp && lp.ready) {
        ctx.save();
        ctx.fillStyle = 'rgba(11, 12, 24, 0.52)';
        ctx.fillRect(DRAW_X, DRAW_Y, DRAW_W, DRAW_W);
        drawBox(ctx, DRAW_X + 36, DRAW_Y + 106, DRAW_W - 72, 60, '#122624', COL_GREEN, '#05060C');
        drawText(ctx, 'DAMGA HAZIR!', DRAW_X + DRAW_W * 0.5, DRAW_Y + 126, 15, COL_GREEN, 'center', COL_BG);
        drawText(ctx, 'DİĞERLERİ BEKLENİYOR...', DRAW_X + DRAW_W * 0.5, DRAW_Y + 148, 10, COL_WHITE, 'center', COL_BG);
        ctx.restore();
      }

      // Row 1 Controls: 4 Neon Color Swatches + Eraser + Clear (all >= 48x48)
      for (var si = 1; si <= 4; si++) {
        var sx = SWATCH_X0 + (si - 1) * (SWATCH_W + SWATCH_GAP);
        var isSel = (selectedColorIdx === si);
        drawBox(ctx, sx, TOOL_Y, SWATCH_W, TOOL_H, COL_SURFACE, isSel ? COL_WHITE : COL_BORDER, '#05060C');
        ctx.fillStyle = palette[si];
        ctx.fillRect(sx + 8, TOOL_Y + 8, SWATCH_W - 16, TOOL_H - 16);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(sx + 8, TOOL_Y + 8, SWATCH_W - 16, 4);
        if (isSel) {
          // Crisp selection indicator dot
          ctx.fillStyle = COL_BG;
          ctx.fillRect(sx + SWATCH_W * 0.5 - 4, TOOL_Y + TOOL_H * 0.5 - 4, 8, 8);
          ctx.fillStyle = COL_WHITE;
          ctx.fillRect(sx + SWATCH_W * 0.5 - 2, TOOL_Y + TOOL_H * 0.5 - 2, 4, 4);
        }
      }

      // Eraser button
      var eraserSel = (selectedColorIdx === 0);
      drawBox(ctx, ERASER_BTN.x, ERASER_BTN.y, ERASER_BTN.w, ERASER_BTN.h, eraserSel ? '#2E2244' : COL_SURFACE, eraserSel ? COL_PINK : COL_BORDER, '#05060C');
      drawText(ctx, 'SİL', ERASER_BTN.x + ERASER_BTN.w * 0.5, ERASER_BTN.y + ERASER_BTN.h * 0.5, 13, eraserSel ? COL_PINK : COL_WHITE, 'center', COL_BG);

      // Clear button
      drawBox(ctx, CLEAR_BTN.x, CLEAR_BTN.y, CLEAR_BTN.w, CLEAR_BTN.h, COL_SURFACE, COL_ORANGE, '#05060C');
      drawText(ctx, 'TEMİZ', CLEAR_BTN.x + CLEAR_BTN.w * 0.5, CLEAR_BTN.y + CLEAR_BTN.h * 0.5, 11, COL_ORANGE, 'center', COL_BG);

      // Row 2 Controls: Preset Button & READY Button
      drawBox(ctx, PRESET_BTN.x, PRESET_BTN.y, PRESET_BTN.w, PRESET_BTN.h, '#1D2242', COL_CYAN, '#05060C');
      drawText(ctx, 'HAZIR ŞEKİL', PRESET_BTN.x + PRESET_BTN.w * 0.5, PRESET_BTN.y + 20, 13, COL_CYAN, 'center', COL_BG);
      var pName = presetCycleIdx >= 0 ? PRESETS[presetCycleIdx % PRESETS.length].name : 'ŞABLON SEÇ';
      drawText(ctx, pName, PRESET_BTN.x + PRESET_BTN.w * 0.5, PRESET_BTN.y + 39, 10, COL_MUTED, 'center', COL_BG);

      var readyDone = lp && lp.ready;
      var pulseBorder = (!readyDone && filled > 0 && Math.sin(animTime * 8) > 0) ? COL_WHITE : COL_GREEN;
      drawBox(
        ctx,
        READY_BTN.x,
        READY_BTN.y,
        READY_BTN.w,
        READY_BTN.h,
        readyDone ? '#143326' : '#0E422E',
        readyDone ? COL_MUTED : pulseBorder,
        '#05060C'
      );
      drawText(
        ctx,
        readyDone ? 'HAZIR ✓' : 'HAZIR!',
        READY_BTN.x + READY_BTN.w * 0.5,
        READY_BTN.y + 21,
        16,
        readyDone ? COL_GREEN : COL_WHITE,
        'center',
        COL_BG
      );
      drawText(
        ctx,
        readyDone ? 'BEKLENİYOR' : 'DUVARA GEÇ',
        READY_BTN.x + READY_BTN.w * 0.5,
        READY_BTN.y + 41,
        10,
        COL_GREEN,
        'center',
        COL_BG
      );
    }

    function renderStreetWall(ctx) {
      var lp = getLocalPlayer();

      // Outer Playfield Frame
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, COL_PANEL, COL_BORDER, '#05060C');

      // Rooftop Urban Skyline Strip (y: 78..104)
      ctx.save();
      ctx.fillStyle = '#0D1024';
      ctx.fillRect(ROOF_X, ROOF_Y, ROOF_W, ROOF_H);
      // Scrolling tiny city silhouettes & neon lamps
      var skyOff = Math.floor(wallScrollX * 0.25) % 64;
      for (var bx = -64; bx < ROOF_W + 64; bx += 32) {
        var sx = ROOF_X + bx - (skyOff % 32);
        var bh = 8 + ((Math.abs(bx + Math.floor(wallScrollX * 0.25 / 32) * 32) * 13) % 12);
        ctx.fillStyle = '#181C38';
        ctx.fillRect(Math.max(ROOF_X, sx), ROOF_Y + ROOF_H - bh, 24, bh);
        // Tiny glowing window pixels
        ctx.fillStyle = (bx % 64 === 0) ? COL_YELLOW : COL_CYAN;
        if (sx + 6 >= ROOF_X && sx + 10 <= ROOF_X + ROOF_W) {
          ctx.fillRect(sx + 6, ROOF_Y + ROOF_H - bh + 3, 3, 3);
        }
      }
      // Rooftop neon street sign text
      var speedTag = wallSpeed > WALL_SPEED_BASE + 5 ? 'HIZ: TURBO!' : 'SOKAK DUVARI';
      drawText(ctx, speedTag, ROOF_X + 8, ROOF_Y + 13, 10, wallSpeed > WALL_SPEED_BASE + 5 ? COL_PINK : COL_PURPLE, 'left', COL_BG);
      drawText(ctx, 'ALTIN PANO = +14!', ROOF_X + ROOF_W - 8, ROOF_Y + 13, 10, COL_YELLOW, 'right', COL_BG);
      // Coping ledge shadow
      ctx.fillStyle = '#333A6B';
      ctx.fillRect(ROOF_X, ROOF_Y + ROOF_H - 3, ROOF_W, 3);
      ctx.restore();

      // Clipped Scrolling Brick Wall Viewport
      ctx.save();
      ctx.beginPath();
      ctx.rect(WALL_X, WALL_Y, WALL_W, WALL_H);
      ctx.clip();

      // Base mortar color
      ctx.fillStyle = '#12152A';
      ctx.fillRect(WALL_X, WALL_Y, WALL_W, WALL_H);

      // Draw crisp 32-bit pixel bricks scrolling horizontally
      var brickW = 32;
      var brickH = 16;
      var scrollInt = Math.floor(wallScrollX);
      var rowsVisible = Math.ceil(WALL_H / brickH) + 1;

      for (var br = 0; br < rowsVisible; br++) {
        var rowY = WALL_Y + br * brickH;
        var stagger = (br % 2 === 1) ? 16 : 0;
        var startWorldBrick = Math.floor((scrollInt - stagger) / brickW) - 1;
        var countBricks = Math.ceil(WALL_W / brickW) + 3;

        for (var bi = 0; bi < countBricks; bi++) {
          var bIdx = startWorldBrick + bi;
          var screenBX = WALL_X + bIdx * brickW + stagger - scrollInt;
          var hash = Math.abs((bIdx * 37 + br * 17) % 5);
          if (hash === 0) ctx.fillStyle = '#202442';
          else if (hash === 1) ctx.fillStyle = '#1C203B';
          else if (hash === 2) ctx.fillStyle = '#24294A';
          else if (hash === 3) ctx.fillStyle = '#1A1E36';
          else ctx.fillStyle = '#222646';

          ctx.fillRect(screenBX + 1, rowY + 1, brickW - 2, brickH - 2);
          // Subtle top brick bevel
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fillRect(screenBX + 1, rowY + 1, brickW - 2, 2);
        }
      }

      // Cosmetic Street Wall Decos (vents, arrows, cracks)
      for (var di = 0; di < wallDecos.length; di++) {
        var dc = wallDecos[di];
        var dScreenX = WALL_X + dc.col * TILE_SIZE - scrollInt;
        var dScreenY = GRID_TOP + dc.row * TILE_SIZE;
        if (dScreenX < WALL_X - 48 || dScreenX > WALL_X + WALL_W + 48) continue;

        if (dc.kind === 0) {
          // Wall air vent grille
          ctx.fillStyle = '#0D0F1E';
          ctx.fillRect(dScreenX, dScreenY, 28, 20);
          ctx.fillStyle = '#2B3159';
          ctx.fillRect(dScreenX + 2, dScreenY + 3, 24, 2);
          ctx.fillRect(dScreenX + 2, dScreenY + 8, 24, 2);
          ctx.fillRect(dScreenX + 2, dScreenY + 13, 24, 2);
        } else if (dc.kind === 1) {
          // Faint street chalk arrow pointing left
          ctx.fillStyle = 'rgba(138, 149, 201, 0.16)';
          ctx.fillRect(dScreenX + 4, dScreenY + 6, 18, 4);
          ctx.fillRect(dScreenX + 14, dScreenY + 2, 4, 12);
        } else {
          // Subtle dark brick seam crack
          ctx.fillStyle = '#0B0D1A';
          ctx.fillRect(dScreenX + 6, dScreenY, 2, 10);
          ctx.fillRect(dScreenX + 8, dScreenY + 8, 2, 10);
        }
      }

      // Draw Scrolling Golden Poster Bonus Frames (ALTIN PANO)
      for (var pi = 0; pi < bonusPanels.length; pi++) {
        var bp = bonusPanels[pi];
        var px = WALL_X + bp.col * TILE_SIZE - scrollInt;
        var py = GRID_TOP + bp.row * TILE_SIZE;
        var pw = bp.wCols * TILE_SIZE;
        var ph = bp.hRows * TILE_SIZE;
        if (px + pw < WALL_X - 10 || px > WALL_X + WALL_W + 10) continue;

        // Check how many tiles in this panel are still empty
        var emptyInPanel = 0;
        for (var tc = bp.col; tc < bp.col + bp.wCols; tc++) {
          for (var tr = bp.row; tr < bp.row + bp.hRows; tr++) {
            if (getWallOwner(tc, tr) === null) emptyInPanel++;
          }
        }

        var pulse = 0.55 + Math.sin(animTime * 6 + bp.pulseOff) * 0.35;
        ctx.save();
        ctx.fillStyle = emptyInPanel > 0 ? 'rgba(255, 230, 0, 0.13)' : 'rgba(179, 102, 255, 0.08)';
        ctx.fillRect(px, py, pw, ph);

        // Dashed neon corner brackets
        ctx.fillStyle = emptyInPanel > 0 ? COL_YELLOW : COL_MUTED;
        ctx.globalAlpha = emptyInPanel > 0 ? pulse : 0.4;
        // Top & bottom border bars
        ctx.fillRect(px, py, 10, 3);
        ctx.fillRect(px + pw - 10, py, 10, 3);
        ctx.fillRect(px, py + ph - 3, 10, 3);
        ctx.fillRect(px + pw - 10, py + ph - 3, 10, 3);
        // Left & right border bars
        ctx.fillRect(px, py, 3, 10);
        ctx.fillRect(px + pw - 3, py, 3, 10);
        ctx.fillRect(px, py + ph - 10, 3, 10);
        ctx.fillRect(px + pw - 3, py + ph - 10, 3, 10);

        if (emptyInPanel > 0) {
          ctx.globalAlpha = 0.9;
          drawText(ctx, '+14', px + pw * 0.5, py + ph * 0.5 - 6, 12, COL_YELLOW, 'center', COL_BG);
          drawText(ctx, 'ALTIN', px + pw * 0.5, py + ph * 0.5 + 8, 8, COL_WHITE, 'center', COL_BG);
        }
        ctx.restore();
      }

      // Draw Placed 8x8 Stamps on the Wall (in impact order so newer stamps cover older ones!)
      for (var si = 0; si < placedStamps.length; si++) {
        var st = placedStamps[si];
        var sx = WALL_X + st.worldX - wallScrollX;
        var sy = st.wallY;
        if (sx < WALL_X - 42 || sx > WALL_X + WALL_W + 42) continue;

        var owner = pMap[st.playerId];
        if (!owner) continue;

        // Paint splatters around stamp
        if (st.splatters) {
          for (var sp = 0; sp < st.splatters.length; sp++) {
            var spl = st.splatters[sp];
            ctx.fillStyle = spl.col;
            ctx.fillRect(Math.round(sx + spl.dx), Math.round(sy + spl.dy), spl.sz, spl.sz);
          }
        }

        // Squash-and-stretch pop on fresh slap
        var popScale = 1 + st.scalePop * 0.24;
        ctx.save();
        ctx.translate(Math.round(sx), Math.round(sy));
        ctx.rotate(st.rot);
        ctx.scale(popScale, popScale);
        drawMiniStamp(ctx, owner.grid, owner.palette, owner.color, -STAMP_DRAW_PX * 0.5, -STAMP_DRAW_PX * 0.5, STAMP_DRAW_PX, true);
        ctx.restore();
      }

      // Draw Flying Stamps in mid-air
      for (var fi = 0; fi < flyingStamps.length; fi++) {
        var fl = flyingStamps[fi];
        var fp = pMap[fl.playerId];
        if (!fp) continue;
        var prog = clamp(fl.t / fl.dur, 0, 1);
        var ease = 1 - Math.pow(1 - prog, 2);
        var targetScreenX = WALL_X + fl.targetWorldX - wallScrollX;
        var curX = fl.startX + (targetScreenX - fl.startX) * ease;
        var arcLift = Math.sin(prog * Math.PI) * 36;
        var curY = fl.startY + (fl.targetWallY - fl.startY) * ease - arcLift;
        var scale = 1.45 - 0.45 * prog;

        // Shadow on target wall
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        var shSz = Math.round(STAMP_DRAW_PX * (0.55 + 0.45 * prog));
        ctx.fillRect(Math.round(targetScreenX - shSz * 0.5), Math.round(fl.targetWallY - shSz * 0.5), shSz, shSz);

        ctx.save();
        ctx.translate(Math.round(curX), Math.round(curY));
        ctx.rotate((1 - prog) * 0.35);
        ctx.scale(scale, scale);
        drawMiniStamp(ctx, fp.grid, fp.palette, fp.color, -STAMP_DRAW_PX * 0.5, -STAMP_DRAW_PX * 0.5, STAMP_DRAW_PX, true);
        ctx.restore();
      }

      // Local player's crisp pulsing aim reticle
      if (lp && phase === 'wall') {
        var readyToFire = lp.cooldown <= 0.02;
        var retCol = readyToFire ? lp.color : COL_MUTED;
        var rx = Math.round(aimScreenX);
        var ry = Math.round(aimScreenY);
        var half = 24 + (readyToFire ? Math.round(Math.sin(animTime * 9) * 2) : 0);

        ctx.save();
        ctx.globalAlpha = readyToFire ? 0.85 : 0.4;
        ctx.fillStyle = retCol;
        // 4 pixel corners
        ctx.fillRect(rx - half, ry - half, 8, 2);
        ctx.fillRect(rx - half, ry - half, 2, 8);
        ctx.fillRect(rx + half - 8, ry - half, 8, 2);
        ctx.fillRect(rx + half - 2, ry - half, 2, 8);
        ctx.fillRect(rx - half, ry + half - 2, 8, 2);
        ctx.fillRect(rx - half, ry + half - 8, 2, 8);
        ctx.fillRect(rx + half - 8, ry + half - 2, 8, 2);
        ctx.fillRect(rx + half - 2, ry + half - 8, 2, 8);
        ctx.restore();
      }

      // Top & bottom subtle vignette inside wall
      ctx.fillStyle = 'rgba(11, 12, 24, 0.32)';
      ctx.fillRect(WALL_X, WALL_Y, WALL_W, 5);
      ctx.fillRect(WALL_X, WALL_Y + WALL_H - 5, WALL_W, 5);

      ctx.restore();

      // Wall outer crisp pixel border
      ctx.strokeStyle = wallSpeed > WALL_SPEED_BASE + 5 ? COL_PINK : '#4A5596';
      ctx.lineWidth = 2;
      ctx.strokeRect(WALL_X, WALL_Y, WALL_W, WALL_H);

      // Bottom Launcher / 0.55s Cooldown Dock (y: 458..504)
      drawBox(ctx, DOCK_X, DOCK_Y, DOCK_W, DOCK_H, '#14172D', lp ? lp.color : COL_PURPLE, '#05060C');
      if (lp) {
        // Local stamp thumbnail
        drawMiniStamp(ctx, lp.grid, lp.palette, lp.color, DOCK_X + 8, DOCK_Y + 7, 32, true);

        // Cooldown fill bar
        var cdRatio = clamp(1 - (lp.cooldown / THROW_COOLDOWN), 0, 1);
        var isReady = cdRatio >= 0.99;
        var barX = DOCK_X + 48;
        var barY = DOCK_Y + 24;
        var barW = 188;
        var barH = 14;

        drawText(
          ctx,
          isReady ? 'HAZIR! DUVARA DOKUN!' : 'DAMGA DOLUYOR...',
          barX,
          DOCK_Y + 14,
          10,
          isReady ? COL_GREEN : COL_YELLOW,
          'left',
          COL_BG
        );

        ctx.fillStyle = COL_BG;
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = isReady ? COL_GREEN : lp.color;
        ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * cdRatio), barH - 4);
        if (isReady) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(barX + 2, barY + 2, barW - 4, 3);
        }

        // Right quick stats
        drawText(ctx, 'DAMGA:' + lp.stampCount, DOCK_X + DOCK_W - 10, DOCK_Y + 15, 10, COL_WHITE, 'right', COL_BG);
        drawText(ctx, 'KAPMA:' + lp.stealCount, DOCK_X + DOCK_W - 10, DOCK_Y + 33, 10, COL_PURPLE, 'right', COL_BG);
      }

      // Transition Curtain Overlay
      if (phase === 'transition') {
        var tAlpha = clamp(transitionTimer / TRANSITION_SEC, 0, 1);
        ctx.save();
        ctx.fillStyle = 'rgba(11, 12, 24, ' + (tAlpha * 0.72).toFixed(2) + ')';
        ctx.fillRect(WALL_X, WALL_Y, WALL_W, WALL_H);
        drawBox(ctx, 48, 224, 264, 92, COL_PANEL, COL_YELLOW, '#05060C');
        drawText(ctx, 'AŞAMA 2 BAŞLIYOR!', LOGICAL_W * 0.5, 250, 16, COL_YELLOW, 'center', COL_BG);
        drawText(ctx, 'DUVARA DOKUN & DAMGALA!', LOGICAL_W * 0.5, 276, 12, COL_WHITE, 'center', COL_BG);
        drawText(ctx, 'RAKİP ÜSTÜNÜ KAPAT = +5!', LOGICAL_W * 0.5, 297, 10, COL_PURPLE, 'center', COL_BG);
        ctx.restore();
      }
    }

    function renderPlayerCards(ctx) {
      // Find leader score
      var maxScore = 0;
      for (var m = 0; m < pList.length; m++) {
        if (pList[m].score > maxScore) maxScore = pList[m].score;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP;
        var cy = CARDS_Y;
        var ps = pList[i];

        if (!ps) {
          drawBox(ctx, cx, cy, CARD_W, CARD_H, '#101222', '#262B4D', '#05060C');
          drawText(ctx, 'BOŞ', cx + CARD_W * 0.5, cy + CARD_H * 0.5, 11, '#3D4470', 'center', COL_BG);
          continue;
        }

        var isLeader = maxScore > 0 && ps.score === maxScore;
        var borderCol = ps.isLocal ? COL_WHITE : (isLeader ? COL_YELLOW : ps.color);
        var fillCol = ps.cardFlash > 0.1 ? '#262B52' : (ps.isLocal ? '#1B2040' : COL_PANEL);

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, '#05060C');

        // Name (y = cy + 15 => 15px from top border >= 12px)
        drawText(ctx, ps.name.slice(0, 7), cx + CARD_W * 0.5, cy + 15, 11, ps.isLocal ? COL_YELLOW : ps.color, 'center', COL_BG);

        // Avatar (left) + Live 8x8 Mini Stamp Preview (right)
        var avX = cx + 7;
        var avY = cy + 28;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, ps.avatarId, avX, avY, 32);
        } else {
          ctx.fillStyle = ps.color;
          ctx.fillRect(avX, avY, 32, 32);
        }

        // Player's custom 8x8 sticker preview
        drawMiniStamp(ctx, ps.grid, ps.palette, ps.color, cx + 44, cy + 30, 30, true);

        // Middle status row (y = cy + 75)
        if (phase === 'design') {
          var stTxt = ps.ready ? 'HAZIR ✓' : (countFilledPixels(ps.grid) + ' PX');
          var stCol = ps.ready ? COL_GREEN : COL_MUTED;
          drawText(ctx, stTxt, cx + CARD_W * 0.5, cy + 75, 10, stCol, 'center', COL_BG);
        } else {
          // Tiny cooldown indicator bar + crown/tag
          var cdFrac = clamp(1 - ps.cooldown / THROW_COOLDOWN, 0, 1);
          ctx.fillStyle = COL_BG;
          ctx.fillRect(cx + 8, cy + 70, CARD_W - 16, 6);
          ctx.fillStyle = cdFrac >= 0.99 ? COL_GREEN : ps.color;
          ctx.fillRect(cx + 9, cy + 71, Math.round((CARD_W - 18) * cdFrac), 4);

          if (isLeader) {
            drawText(ctx, '★ LİDER', cx + CARD_W * 0.5, cy + 86, 9, COL_YELLOW, 'center', COL_BG);
          } else if (ps.isLocal) {
            drawText(ctx, 'SEN', cx + CARD_W * 0.5, cy + 86, 9, COL_CYAN, 'center', COL_BG);
          } else {
            drawText(ctx, 'x' + ps.stampCount, cx + CARD_W * 0.5, cy + 86, 9, COL_MUTED, 'center', COL_BG);
          }
        }

        // Score (y = cy + 98 => 14px from bottom border 626 >= 12px)
        drawText(ctx, String(ps.score), cx + CARD_W * 0.5, cy + 98, 15, COL_WHITE, 'center', COL_BG);
      }
    }

    // ========================
    // PUBLIC INSTANCE METHODS
    // ========================

    function start() {
      started = true;
      phase = 'design';
      elapsed = 0;
      timeLeft = duration;
      designTimeLeft = PHASE1_MAX_SEC;
      lastDesignWholeSec = Math.ceil(PHASE1_MAX_SEC);
      rushAnnounced = false;
      sfxStart();
    }

    function update(dt, apiTimeLeft) {
      if (destroyed) return;
      var step = Math.min(Math.max(dt || 0, 0), 0.05);
      animTime += step;

      if (typeof apiTimeLeft === 'number') {
        timeLeft = apiTimeLeft;
      }

      if (!started) return;

      elapsed += step;
      if (wallFlashAlpha > 0) {
        wallFlashAlpha = Math.max(0, wallFlashAlpha - step * 2.2);
      }

      // Decay card flash & stamp pop animations
      for (var i = 0; i < pList.length; i++) {
        if (pList[i].cardFlash > 0) {
          pList[i].cardFlash = Math.max(0, pList[i].cardFlash - step * 3.5);
        }
      }
      for (var si = 0; si < placedStamps.length; si++) {
        if (placedStamps[si].scalePop > 0) {
          placedStamps[si].scalePop = Math.max(0, placedStamps[si].scalePop - step * 6.5);
        }
      }

      // Phase 1: Sticker Design (12s max, or early exit when all humans ready)
      if (phase === 'design') {
        designTimeLeft = Math.max(0, designTimeLeft - step);
        designPulse += step;

        var whole = Math.ceil(designTimeLeft);
        if (whole <= 3 && whole > 0 && whole !== lastDesignWholeSec) {
          sfxTick();
        }
        lastDesignWholeSec = whole;

        // Throttled local grid sync to host for non-host clients
        if (!isHost && gridDirty) {
          dirtyGridSyncTimer -= step;
          if (dirtyGridSyncTimer <= 0) {
            sendLocalGridUpdate(false);
            dirtyGridSyncTimer = 0.25;
          }
        }

        // Bot progressive pixel drawing on Host
        if (isHost) {
          for (var bi = 0; bi < pList.length; bi++) {
            var bot = pList[bi];
            if (!bot.isBot || bot.ready) continue;
            bot.botDrawTimer -= step;
            if (bot.botDrawTimer <= 0) {
              var bCfg = BOT_CFG[bot.difficulty] || BOT_CFG.normal;
              if (bot.botDrawIdx < bot.botDrawOrder.length) {
                var cellIdx = bot.botDrawOrder[bot.botDrawIdx++];
                bot.grid[cellIdx] = bot.botTargetGrid[cellIdx];
                bot.botDrawTimer = bCfg.drawInterval * (0.7 + rand() * 0.6);
              } else {
                bot.ready = true;
              }
            }
          }

          if (designTimeLeft <= 0 || allHumansReady()) {
            beginWallTransition();
          }
        }
      } else if (phase === 'transition') {
        transitionTimer -= step;
        wallScrollX += WALL_SPEED_BASE * 0.45 * step;
        var neededColT = Math.floor((wallScrollX + WALL_W) / TILE_SIZE) + 12;
        ensureWallGenerated(neededColT);

        if (transitionTimer <= 0) {
          phase = 'wall';
          sfxStart();
        }
      } else if (phase === 'wall') {
        // Accelerate wall in final 10 seconds for exciting finish!
        if (timeLeft <= 10.0) {
          wallSpeed = WALL_SPEED_RUSH;
          if (!rushAnnounced) {
            rushAnnounced = true;
            popup(LOGICAL_W * 0.5, WALL_Y + 46, 'SON 10 SN • HIZLANDI!', COL_PINK);
            sfxCombo(3);
            shake(3);
          }
        } else {
          wallSpeed = WALL_SPEED_BASE;
        }

        var remWhole = Math.ceil(timeLeft);
        if (remWhole <= 5 && remWhole > 0 && remWhole !== lastFinalWholeSec) {
          sfxTick();
        }
        lastFinalWholeSec = remWhole;

        // Scroll street wall smoothly to the left
        wallScrollX += wallSpeed * step;
        var rightCol = Math.floor((wallScrollX + WALL_W) / TILE_SIZE) + 12;
        ensureWallGenerated(rightCol);

        // Cooldown updates
        for (var ci = 0; ci < pList.length; ci++) {
          if (pList[ci].cooldown > 0) {
            pList[ci].cooldown = Math.max(0, pList[ci].cooldown - step);
          }
        }

        // Process local buffered tap as soon as cooldown expires
        if (bufferedTap) {
          bufferedTap.ttl -= step;
          var lp = getLocalPlayer();
          if (lp && lp.cooldown <= 0.01) {
            var bwx = bufferedTap.worldX;
            var bwy = bufferedTap.wallY;
            bufferedTap = null;
            if (isHost) {
              launchStampThrow(lp.id, bwx, bwy, false);
            } else {
              lp.cooldown = THROW_COOLDOWN;
              launchStampThrow(lp.id, bwx, bwy, true);
              if (api && api.sendAction) {
                api.sendAction({
                  type: 'throw_stamp',
                  worldX: Math.round(bwx),
                  wallY: Math.round(bwy)
                });
              }
            }
          } else if (bufferedTap.ttl <= 0) {
            bufferedTap = null;
          }
        }

        // Update flying stamp projectiles
        for (var fi = flyingStamps.length - 1; fi >= 0; fi--) {
          var fl = flyingStamps[fi];
          fl.t += step;
          if (fl.t >= fl.dur) {
            flyingStamps.splice(fi, 1);
            if (!fl.isOptimistic && isHost) {
              applyStampImpact(fl.playerId, fl.targetWorldX, fl.targetWallY);
            }
          }
        }

        // Smart Bot AI throwing on Host
        if (isHost) {
          for (var k = 0; k < pList.length; k++) {
            var b = pList[k];
            if (!b.isBot) continue;
            if (b.cooldown > 0) continue;
            b.botThrowTimer -= step;
            if (b.botThrowTimer <= 0) {
              var target = pickBotWallTarget(b);
              launchStampThrow(b.id, target.worldX, target.wallY, false);
              var cfg = BOT_CFG[b.difficulty] || BOT_CFG.normal;
              b.botThrowTimer = cfg.throwDelayMin + rand() * (cfg.throwDelayMax - cfg.throwDelayMin);
            }
          }
        }

        // Cull off-screen stamps, panels, and decos to maintain 60fps
        var cullWorldX = wallScrollX - 96;
        while (placedStamps.length > 0 && placedStamps[0].worldX < cullWorldX) {
          placedStamps.shift();
        }
        var cullCol = Math.floor(cullWorldX / TILE_SIZE) - 4;
        while (bonusPanels.length > 0 && (bonusPanels[0].col + bonusPanels[0].wCols) < cullCol) {
          bonusPanels.shift();
        }
        while (wallDecos.length > 0 && wallDecos[0].col < cullCol) {
          wallDecos.shift();
        }
      }

      // Host periodic network sync
      if (isHost) {
        syncTimer -= step;
        if (syncTimer <= 0) {
          broadcastStateSync();
          syncTimer = SYNC_INTERVAL;
        }
      }
    }

    function render(ctx) {
      if (!ctx || destroyed) return;

      // Clean dark 32-bit pixel background
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle vertical pixel scanline ambiance
      ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
      for (var y = 0; y < LOGICAL_H; y += 4) {
        ctx.fillRect(0, y, LOGICAL_W, 1);
      }

      renderTopBanner(ctx);

      if (phase === 'design') {
        renderPhase1Designer(ctx);
      } else {
        renderStreetWall(ctx);
      }

      renderPlayerCards(ctx);

      // Subtle transition flash
      if (wallFlashAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = wallFlashAlpha * 0.45;
        ctx.fillStyle = COL_WHITE;
        ctx.fillRect(FIELD_X, FIELD_Y, FIELD_W, FIELD_H);
        ctx.restore();
      }
    }

    function onPointerDown(x, y, playerId) {
      if (!started || destroyed) return;
      var lp = getLocalPlayer();
      if (!lp) return;
      if (playerId && playerId !== lp.id) return;

      if (phase === 'design') {
        if (lp.ready) return;

        // Check 8x8 drawing canvas
        var cell = getDrawCellAt(x, y);
        if (cell) {
          isPainting = true;
          var idx = cell.r * STAMP_DIM + cell.c;
          // Smart toggle: tapping a cell that already has the active color erases it on single tap/drag
          if (selectedColorIdx === 0) {
            paintValue = 0;
          } else {
            paintValue = (lp.grid[idx] === selectedColorIdx) ? 0 : selectedColorIdx;
          }
          if (paintSingleCell(lp, cell.c, cell.r, paintValue)) {
            sfxTap();
          }
          lastDrawCell = cell;
          return;
        }

        // Check 4 neon swatch buttons
        for (var si = 1; si <= 4; si++) {
          var sr = {
            x: SWATCH_X0 + (si - 1) * (SWATCH_W + SWATCH_GAP),
            y: TOOL_Y,
            w: SWATCH_W,
            h: TOOL_H
          };
          if (pointInRect(x, y, sr)) {
            selectedColorIdx = si;
            sfxTap();
            return;
          }
        }

        // Check Eraser button
        if (pointInRect(x, y, ERASER_BTN)) {
          selectedColorIdx = 0;
          sfxTap();
          return;
        }

        // Check Clear button
        if (pointInRect(x, y, CLEAR_BTN)) {
          lp.grid = createEmptyGrid();
          gridDirty = true;
          sendLocalGridUpdate(false);
          sfxBad();
          return;
        }

        // Check Preset Shape button
        if (pointInRect(x, y, PRESET_BTN)) {
          presetCycleIdx = (presetCycleIdx + 1) % PRESETS.length;
          lp.grid = presetToGrid(PRESETS[presetCycleIdx]);
          gridDirty = true;
          sendLocalGridUpdate(false);
          sfxGood();
          burst(PRESET_BTN.x + PRESET_BTN.w * 0.5, PRESET_BTN.y + 12, COL_CYAN, 8);
          return;
        }

        // Check Ready button
        if (pointInRect(x, y, READY_BTN)) {
          markLocalReady();
          return;
        }
      } else if (phase === 'wall') {
        // Any tap inside the brick wall (or playfield) throws a stamp!
        if (x >= FIELD_X && x <= FIELD_X + FIELD_W && y >= WALL_Y - 12 && y <= DOCK_Y + DOCK_H) {
          requestLocalThrow(x, y);
        }
      }
    }

    function onPointerMove(x, y, playerId) {
      if (!started || destroyed) return;
      var lp = getLocalPlayer();
      if (!lp) return;
      if (playerId && playerId !== lp.id) return;

      if (phase === 'design') {
        if (!isPainting || lp.ready) return;
        var cell = getDrawCellAt(x, y);
        if (cell) {
          var changed = false;
          if (lastDrawCell) {
            changed = paintLineCells(lp, lastDrawCell.c, lastDrawCell.r, cell.c, cell.r, paintValue);
          } else {
            changed = paintSingleCell(lp, cell.c, cell.r, paintValue);
          }
          if (changed) sfxTap();
          lastDrawCell = cell;
        }
      } else if (phase === 'wall') {
        if (x >= WALL_X && x <= WALL_X + WALL_W && y >= WALL_Y && y <= WALL_Y + WALL_H) {
          aimScreenX = clamp(x, WALL_X + 20, WALL_X + WALL_W - 20);
          aimScreenY = clamp(y, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);
        }
      }
    }

    function onPointerUp(x, y, playerId) {
      if (phase === 'design' && isPainting) {
        isPainting = false;
        lastDrawCell = null;
        if (gridDirty) sendLocalGridUpdate(false);
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || destroyed) return;
      var ps = pMap[playerId];
      if (!ps) return;

      if (action.type === 'stamp_grid' && phase === 'design') {
        if (typeof action.grid === 'string') {
          ps.grid = decodeGrid(action.grid);
        }
        if (action.ready) {
          assignDefaultStarIfEmpty(ps);
          ps.ready = true;
          if (allHumansReady()) {
            beginWallTransition();
          }
        }
      } else if (action.type === 'throw_stamp' && phase === 'wall') {
        var wx = Number(action.worldX);
        var wy = Number(action.wallY);
        if (!isFinite(wx) || !isFinite(wy)) return;
        // Validate reasonable visible bounds on wall
        var minWx = wallScrollX - 32;
        var maxWx = wallScrollX + WALL_W + 32;
        wx = clamp(wx, minWx, maxWx);
        wy = clamp(wy, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);
        launchStampThrow(playerId, wx, wy, false);
      }
    }

    function onPrivateData(payload) {
      // No private hidden roles needed in this creative party game
    }

    function onPublicData(payload) {
      if (!payload || isHost || destroyed) return;

      if (payload.type === 'phase_wall') {
        if (payload.grids) {
          for (var pid in payload.grids) {
            if (pMap[pid]) {
              pMap[pid].grid = decodeGrid(payload.grids[pid]);
              pMap[pid].ready = true;
            }
          }
        }
        if (typeof payload.wallScrollX === 'number') {
          wallScrollX = payload.wallScrollX;
        }
        if (phase === 'design') {
          phase = 'transition';
          transitionTimer = TRANSITION_SEC;
          wallFlashAlpha = 0.65;
          sfxStart();
          shake(4);
        }
      } else if (payload.type === 'stamp_applied') {
        var ps = pMap[payload.pid];
        if (ps && typeof payload.score === 'number') {
          ps.score = payload.score;
        }
        applyStampImpact(
          payload.pid,
          payload.worldX,
          payload.wallY,
          payload.id,
          payload.pts,
          payload.didRival,
          payload.didBonus
        );
      } else if (payload.type === 'sync') {
        if (payload.phase && payload.phase !== phase) {
          if (payload.phase === 'wall' && phase === 'design') {
            phase = 'wall';
          }
        }
        if (typeof payload.designTimeLeft === 'number') {
          designTimeLeft = payload.designTimeLeft;
        }
        if (typeof payload.wallScrollX === 'number') {
          // Smoothly reconcile scroll drift
          if (Math.abs(payload.wallScrollX - wallScrollX) > 28) {
            wallScrollX = payload.wallScrollX;
          } else {
            wallScrollX += (payload.wallScrollX - wallScrollX) * 0.25;
          }
        }
        if (typeof payload.wallSpeed === 'number') {
          wallSpeed = payload.wallSpeed;
        }
        if (Array.isArray(payload.players)) {
          for (var i = 0; i < payload.players.length; i++) {
            var sp = payload.players[i];
            var localObj = pMap[sp.id];
            if (!localObj) continue;
            localObj.score = sp.score;
            localObj.ready = sp.ready;
            localObj.stampCount = sp.stampCount;
            localObj.stealCount = sp.stealCount;
            if (sp.grid && !localObj.isLocal) {
              localObj.grid = decodeGrid(sp.grid);
            }
          }
        }
      }
    }

    function onKeyDown(key) {
      if (!started || destroyed) return;
      var k = String(key || '').toLowerCase();
      var lp = getLocalPlayer();
      if (!lp) return;

      if (phase === 'design' && !lp.ready) {
        if (k === 'enter' || k === ' ') {
          markLocalReady();
        } else if (k === '1' || k === '2' || k === '3' || k === '4') {
          selectedColorIdx = parseInt(k, 10);
          sfxTap();
        } else if (k === '0' || k === 'e') {
          selectedColorIdx = 0;
          sfxTap();
        } else if (k === 'r') {
          presetCycleIdx = (presetCycleIdx + 1) % PRESETS.length;
          lp.grid = presetToGrid(PRESETS[presetCycleIdx]);
          gridDirty = true;
          sendLocalGridUpdate(false);
          sfxGood();
        } else if (k === 'c') {
          lp.grid = createEmptyGrid();
          gridDirty = true;
          sendLocalGridUpdate(false);
          sfxBad();
        }
      } else if (phase === 'wall') {
        var stepMove = 24;
        if (k === 'arrowleft' || k === 'a') aimScreenX = clamp(aimScreenX - stepMove, WALL_X + 20, WALL_X + WALL_W - 20);
        else if (k === 'arrowright' || k === 'd') aimScreenX = clamp(aimScreenX + stepMove, WALL_X + 20, WALL_X + WALL_W - 20);
        else if (k === 'arrowup' || k === 'w') aimScreenY = clamp(aimScreenY - stepMove, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);
        else if (k === 'arrowdown' || k === 's') aimScreenY = clamp(aimScreenY + stepMove, GRID_TOP + TILE_SIZE + 4, GRID_TOP + (WALL_ROWS - 1) * TILE_SIZE - 4);
        else if (k === ' ' || k === 'enter') {
          requestLocalThrow(aimScreenX, aimScreenY);
        }
      }
    }

    function destroy() {
      destroyed = true;
      placedStamps = [];
      flyingStamps = [];
      bonusPanels = [];
      wallDecos = [];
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
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
