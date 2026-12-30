/* Lemon Interactive - Social Box
 * Mini Game 08: Kule Denge (Zamanlama)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kule-denge';
  var GAME_NUMBER = '08';
  var GAME_TITLE = 'Kule Denge';
  var GAME_GENRE = 'Zamanlama';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = 'Kayan blo\u011fu tam hizada b\u0131rak, ta\u015fan kenarlar kesilir!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Stage geometry (strictly inside x:[10..350], y:[8..630])
  var STAGE_X = 18;
  var STAGE_Y = 82;
  var STAGE_W = 324;
  var STAGE_H = 324;
  var STAGE_CENTER_X = STAGE_X + STAGE_W / 2; // 180
  var GROUND_OFFSET_Y = 36; // Ground sits at STAGE_Y + STAGE_H - 36 = 370 when camY = 0

  // Tower mechanics constants
  var BASE_W = 130;
  var MAX_BLOCK_W = 154;
  var MIN_OVERLAP_W = 3;
  var BLOCK_H = 22;
  var HOVER_GAP = 34;
  var PERFECT_TOL = 5;
  var STREAK_EXPAND_STEP = 3;
  var STREAK_EXPAND_PX = 8;
  var MISS_PENALTY = -18;
  var CRANE_RELOAD_DELAY = 0.28;
  var MISS_RELOAD_DELAY = 0.85;
  var BASE_MOVE_SPEED = 112;
  var MAX_SPEED_BONUS = 178;
  var GRAVITY = 720;

  // Big bottom button geometry
  var BTN_X = 24;
  var BTN_Y = 416;
  var BTN_W = 312;
  var BTN_H = 86;

  // Bottom 4-player strip geometry
  var CARD_START_X = 11;
  var CARD_Y = 514;
  var CARD_W = 80;
  var CARD_H = 112;
  var CARD_GAP = 6; // 11 + 4*80 + 3*6 = 349

  // Block neon color cycle
  var BLOCK_COLORS = [
    { fill: '#00F0FF', light: '#A8FBFF', dark: '#007C8F', edge: '#004B59' },
    { fill: '#00FF9D', light: '#B0FFDF', dark: '#008C56', edge: '#005233' },
    { fill: '#FFE600', light: '#FFF7A3', dark: '#B39800', edge: '#665700' },
    { fill: '#FF9933', light: '#FFD4A3', dark: '#B35900', edge: '#663300' },
    { fill: '#FF3366', light: '#FFA3BA', dark: '#9E1238', edge: '#59081F' },
    { fill: '#B366FF', light: '#E0C2FF', dark: '#6729A3', edge: '#3B1461' }
  ];

  // Bot difficulty tuning
  var BOT_DIFF_CONFIG = {
    easy: {
      minDelay: 1.35,
      maxDelay: 2.05,
      perfectChance: 0.10,
      missChance: 0.16,
      maxErrPx: 42,
      minErrPx: 14
    },
    normal: {
      minDelay: 0.90,
      maxDelay: 1.40,
      perfectChance: 0.26,
      missChance: 0.08,
      maxErrPx: 24,
      minErrPx: 7
    },
    hard: {
      minDelay: 0.78,
      maxDelay: 1.18,
      perfectChance: 0.48,
      missChance: 0.04,
      maxErrPx: 13,
      minErrPx: 6
    }
  };

  // Safe helpers for LemonBox / PixelArt pixel draw primitives
  var FALLBACK_BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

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
      ctx.fillRect(ix + 2, iy + 3, iw, ih);
    }
    ctx.fillStyle = fill || '#1B1936';
    ctx.fillRect(ix, iy, iw, ih);
    if (border) {
      ctx.fillStyle = border;
      ctx.fillRect(ix, iy, iw, 2);
      ctx.fillRect(ix, iy + ih - 2, iw, 2);
      ctx.fillRect(ix, iy, 2, ih);
      ctx.fillRect(ix + iw - 2, iy, 2, ih);
    }
  }

  function pxDitherBand(ctx, x, y, w, h, topCol, botCol) {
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
    var cols = Math.ceil(rw / s);
    var rows = Math.ceil(rh / s);
    ctx.fillStyle = botCol;
    for (var r = 0; r < rows; r++) {
      var thr = Math.floor((rows <= 1 ? 0.5 : r / (rows - 1)) * 16);
      if (thr <= 0) continue;
      if (thr >= 16) {
        ctx.fillRect(rx, ry + r * s, rw, s);
        continue;
      }
      var bRow = FALLBACK_BAYER4[r & 3];
      for (var c = 0; c < cols; c++) {
        if (bRow[c & 3] < thr) {
          ctx.fillRect(rx + c * s, ry + r * s, s, s);
        }
      }
    }
  }

  function pxTileTexture(ctx, x, y, w, h, tileName, fallbackCol) {
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = fallbackCol || '#121024';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, cx, cy, rx, ry);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(1, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, String(text), x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
      ctx.fillText(String(text), Math.round(x) - 1, Math.round(y) + 1);
      ctx.fillText(String(text), Math.round(x), Math.round(y) + 2);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function shortName(name, fallback) {
    var s = String(name || fallback || 'OYN').trim();
    if (s.length > 7) return s.slice(0, 7).toUpperCase();
    return s.toUpperCase();
  }

  function getPalette(colorIndex) {
    var idx = ((colorIndex % BLOCK_COLORS.length) + BLOCK_COLORS.length) % BLOCK_COLORS.length;
    return BLOCK_COLORS[idx];
  }

  function createStarField(rng) {
    var stars = [];
    for (var i = 0; i < 34; i++) {
      stars.push({
        x: STAGE_X + 6 + Math.floor(rng() * (STAGE_W - 12)),
        y: Math.floor(rng() * (STAGE_H + 80)),
        size: rng() > 0.78 ? 3 : 2,
        speed: 0.12 + rng() * 0.25,
        phase: rng() * Math.PI * 2,
        color: rng() > 0.85 ? '#00F0FF' : (rng() > 0.72 ? '#FFE600' : '#4E5B99')
      });
    }
    return stars;
  }

  function createSkyline() {
    return [
      { x: 0, w: 32, h: 66 },
      { x: 30, w: 22, h: 48 },
      { x: 50, w: 36, h: 88 },
      { x: 84, w: 24, h: 58 },
      { x: 106, w: 28, h: 74 },
      { x: 132, w: 40, h: 52 },
      { x: 170, w: 26, h: 92 },
      { x: 194, w: 34, h: 64 },
      { x: 226, w: 24, h: 78 },
      { x: 248, w: 32, h: 50 },
      { x: 278, w: 26, h: 84 },
      { x: 302, w: 24, h: 56 }
    ];
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = api.isHost !== false;
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var stars = createStarField(rng);
    var skyline = createSkyline();

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Feedback & UI state
    var camY = 0;
    var targetCamY = 0;
    var btnPress = 0;
    var redFlash = 0;
    var cyanFlash = 0;
    var goldFlash = 0;
    var dropCooldown = 0;
    var heldKeys = {};
    var statusBannerText = '';
    var statusBannerColor = '#00F0FF';
    var statusBannerTimer = 0;

    // Dynamic FX arrays (in stage world coordinates)
    var fallingPieces = [];
    var shockwaves = [];
    var seamSparks = [];

    // Per-player parallel towers
    var towers = {};
    var scoreMap = {};

    function makeBaseBlock(level, colorIdx) {
      return {
        x: STAGE_CENTER_X - BASE_W / 2,
        w: BASE_W,
        wy: level * BLOCK_H,
        colorIdx: colorIdx,
        isBase: true,
        isPerfect: false,
        flash: 0.45
      };
    }

    function createTower(player, idx) {
      var startColor = idx % BLOCK_COLORS.length;
      var baseBlock = makeBaseBlock(0, startColor);
      var moveDir = rng() > 0.5 ? 1 : -1;
      var minX = STAGE_X + 12;
      var maxX = STAGE_X + STAGE_W - 12 - BASE_W;
      var startX = moveDir > 0 ? minX : maxX;

      var diffKey = (player && player.difficulty) || 'normal';
      var diff = BOT_DIFF_CONFIG[diffKey] || BOT_DIFF_CONFIG.normal;

      return {
        playerId: player.id,
        color: player.color || '#00F0FF',
        isBot: Boolean(player.isBot),
        difficulty: diffKey,
        blocks: [baseBlock],
        floors: 0,
        perfectCount: 0,
        streak: 0,
        bestStreak: 0,
        misses: 0,
        currentW: BASE_W,
        colorCursor: startColor + 1,
        scoreFlash: 0,
        lastDelta: 0,
        lastEvent: '',
        lastEventTimer: 0,
        dropping: null,
        craneDelay: 0,
        lastWasMiss: false,
        // Active moving block
        moving: {
          x: startX,
          w: BASE_W,
          wy: BLOCK_H,
          dir: moveDir,
          speed: BASE_MOVE_SPEED,
          colorIdx: startColor + 1,
          trail: []
        },
        // Bot decision timer
        botTimer: diff.minDelay + rng() * (diff.maxDelay - diff.minDelay)
      };
    }

    function initTowers() {
      towers = {};
      scoreMap = {};
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        towers[pl.id] = createTower(pl, i);
        scoreMap[pl.id] = typeof pl.score === 'number' ? pl.score : 0;
      }
      if (!towers[localId]) {
        var fallbackPlayer = { id: localId || 'local', name: 'SEN', color: '#FFE600', isBot: false, isLocal: true };
        towers[fallbackPlayer.id] = createTower(fallbackPlayer, 0);
        scoreMap[fallbackPlayer.id] = 0;
      }
    }

    initTowers();

    function getTower(pid) {
      return towers[pid] || towers[localId] || null;
    }

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getLocalTower() {
      return towers[localId] || null;
    }

    function worldToScreenY(wy) {
      return STAGE_Y + STAGE_H - GROUND_OFFSET_Y - wy + camY;
    }

    function computeBlockSpeed(floors) {
      var timeFactor = clamp((duration - currentTimeLeft) / duration, 0, 1);
      var finalBoost = currentTimeLeft <= 10 ? 28 : 0;
      return BASE_MOVE_SPEED + Math.min(MAX_SPEED_BONUS, floors * 7.2 + timeFactor * 55) + finalBoost;
    }

    function spawnNextMoving(tower) {
      var top = tower.blocks[tower.blocks.length - 1];
      var nextDir = (tower.blocks.length % 2 === 0) ? 1 : -1;
      var w = clamp(tower.currentW, MIN_OVERLAP_W, MAX_BLOCK_W);
      var minX = STAGE_X + 10;
      var maxX = STAGE_X + STAGE_W - 10 - w;
      tower.colorCursor = (tower.colorCursor + 1) % BLOCK_COLORS.length;
      tower.moving = {
        x: nextDir > 0 ? minX : maxX,
        w: w,
        wy: top.wy + BLOCK_H,
        dir: nextDir,
        speed: computeBlockSpeed(tower.floors),
        colorIdx: tower.colorCursor,
        trail: []
      };
    }

    function pushFallingPiece(x, wy, w, colorIdx, kickDir, spinDir, isWholeMiss) {
      fallingPieces.push({
        x: x,
        wy: wy,
        w: w,
        h: BLOCK_H,
        vx: kickDir * (isWholeMiss ? 62 : 46 + rng() * 28),
        vy: isWholeMiss ? -40 : -75,
        angle: 0,
        vAngle: spinDir * (isWholeMiss ? 2.8 : 3.6 + rng() * 1.8),
        colorIdx: colorIdx,
        isMiss: Boolean(isWholeMiss),
        life: 1.4,
        maxLife: 1.4
      });
      if (fallingPieces.length > 18) fallingPieces.shift();
    }

    function pushShockwave(cx, wy, w, color) {
      shockwaves.push({
        cx: cx,
        wy: wy,
        w: w,
        color: color,
        life: 0.42,
        maxLife: 0.42
      });
      if (shockwaves.length > 10) shockwaves.shift();
    }

    function pushSeamSparks(x, wy, color, count) {
      for (var i = 0; i < count; i++) {
        seamSparks.push({
          x: x + (rng() - 0.5) * 16,
          wy: wy,
          vx: (rng() - 0.5) * 140,
          vy: 40 + rng() * 120,
          size: rng() > 0.5 ? 4 : 3,
          color: color,
          life: 0.35 + rng() * 0.25,
          maxLife: 0.6
        });
      }
      if (seamSparks.length > 64) {
        seamSparks.splice(0, seamSparks.length - 64);
      }
    }

    function applyScore(playerId, delta, isLocal) {
      scoreMap[playerId] = (scoreMap[playerId] || 0) + delta;
      if (delta !== 0 && (isHost || isLocal)) {
        if (typeof api.addScore === 'function') {
          api.addScore(playerId, delta);
        }
      }
    }

    function setBanner(text, color, time) {
      statusBannerText = text;
      statusBannerColor = color;
      statusBannerTimer = time || 0.7;
    }

    function trimTowerBlocks(tower) {
      // Keep memory bounded while retaining enough history for smooth camera & mini-tower
      if (tower.blocks.length > 48) {
        tower.blocks.splice(0, tower.blocks.length - 48);
      }
    }

    function resolveDrop(playerId, forcedX, forcedW, isLocalAction, isBotAction, forcedColorIdx) {
      var tower = getTower(playerId);
      if (!tower) return;

      var src = tower.dropping || tower.moving;
      if (!src && typeof forcedX !== 'number') return;

      var top = tower.blocks[tower.blocks.length - 1];
      var dropX = typeof forcedX === 'number' ? forcedX : src.x;
      var dropW = typeof forcedW === 'number' ? clamp(forcedW, MIN_OVERLAP_W, MAX_BLOCK_W) : src.w;
      var dropColor = typeof forcedColorIdx === 'number' ? forcedColorIdx : (src ? src.colorIdx : tower.colorCursor);
      var dropWy = top.wy + BLOCK_H;

      tower.moving = null;
      tower.dropping = null;

      var dx = dropX - top.x;
      var absDx = Math.abs(dx);
      var overlapLeft = Math.max(dropX, top.x);
      var overlapRight = Math.min(dropX + dropW, top.x + top.w);
      var overlapW = overlapRight - overlapLeft;

      var delta = 0;
      var isMiss = false;

      if (absDx <= PERFECT_TOL) {
        // PERFECT ALIGNMENT
        tower.streak += 1;
        tower.perfectCount += 1;
        if (tower.streak > tower.bestStreak) tower.bestStreak = tower.streak;
        tower.floors += 1;

        var newW = top.w;
        var expanded = false;
        if (tower.streak % STREAK_EXPAND_STEP === 0 && newW < MAX_BLOCK_W) {
          newW = Math.min(MAX_BLOCK_W, newW + STREAK_EXPAND_PX);
          expanded = true;
        }
        tower.currentW = newW;

        var centeredX = clamp(top.x + (top.w - newW) / 2, STAGE_X + 6, STAGE_X + STAGE_W - 6 - newW);
        tower.blocks.push({
          x: centeredX,
          w: newW,
          wy: dropWy,
          colorIdx: dropColor,
          isBase: false,
          isPerfect: true,
          expanded: expanded,
          flash: 1.0
        });

        delta = 25 + tower.streak * 4;
        tower.lastDelta = delta;
        tower.scoreFlash = 0.6;
        tower.lastEvent = expanded ? '+8px!' : 'KUSURSUZ';
        tower.lastEventTimer = 0.7;
        applyScore(playerId, delta, isLocalAction);

        if (isLocalAction) {
          var screenY = clamp(worldToScreenY(dropWy + BLOCK_H / 2), STAGE_Y + 34, STAGE_Y + STAGE_H - 30);
          var cx = centeredX + newW / 2;
          pushShockwave(cx, dropWy, newW, expanded ? '#00FF9D' : '#00F0FF');
          pushSeamSparks(cx, dropWy, expanded ? '#00FF9D' : '#FFE600', expanded ? 20 : 12);
          cyanFlash = expanded ? 0.28 : 0.16;
          goldFlash = expanded ? 0.18 : 0.10;
          setBanner(expanded ? '3\'L\u00dc SER\u0130! +8PX GEN\u0130\u015e!' : 'KUSURSUZ! x' + tower.streak, expanded ? '#00FF9D' : '#00F0FF', 0.85);
          if (api.sfx) {
            if (typeof api.sfx.combo === 'function') api.sfx.combo(tower.streak);
            else if (typeof api.sfx.good === 'function') api.sfx.good();
          }
          if (api.shake) api.shake(expanded ? 6 : 3);
          if (api.burst) api.burst(cx, screenY, expanded ? '#00FF9D' : '#00F0FF', expanded ? 20 : 12);
          if (api.popup) {
            api.popup(cx, screenY - 18, 'KUSURSUZ! +' + delta, '#00F0FF');
            if (expanded) {
              api.popup(cx, screenY + 6, '+8PX GEN\u0130\u015e!', '#00FF9D');
            }
          }
        } else if (isBotAction) {
          // Subtle visual pulse only via score flash on bot card
        }
      } else if (overlapW >= MIN_OVERLAP_W) {
        // PARTIAL OVERLAP - slice overhang
        tower.streak = 0;
        tower.floors += 1;
        tower.currentW = overlapW;

        var ratio = clamp(overlapW / Math.max(1, top.w), 0, 1);
        var isSliver = false;
        if (ratio >= 0.65) {
          delta = 10 + Math.round(((ratio - 0.65) / 0.35) * 8); // +10..+18
        } else if (ratio >= 0.35) {
          delta = 4 + Math.round(((ratio - 0.35) / 0.30) * 4); // +4..+8
        } else {
          delta = 0;
          isSliver = true;
        }
        tower.lastDelta = delta;
        tower.scoreFlash = 0.45;
        tower.lastEvent = isSliver ? '+0' : '+' + delta;
        tower.lastEventTimer = 0.55;
        applyScore(playerId, delta, isLocalAction);

        tower.blocks.push({
          x: overlapLeft,
          w: overlapW,
          wy: dropWy,
          colorIdx: dropColor,
          isBase: false,
          isPerfect: false,
          expanded: false,
          flash: 0.4
        });

        if (isLocalAction) {
          var sY = clamp(worldToScreenY(dropWy + BLOCK_H / 2), STAGE_Y + 34, STAGE_Y + STAGE_H - 30);
          var cutX;
          var cutW;
          var kickDir;
          if (dropX < top.x) {
            cutX = dropX;
            cutW = top.x - dropX;
            kickDir = -1;
          } else {
            cutX = top.x + top.w;
            cutW = (dropX + dropW) - (top.x + top.w);
            kickDir = 1;
          }
          if (cutW > 0.5) {
            pushFallingPiece(cutX, dropWy, cutW, dropColor, kickDir, kickDir, false);
            pushSeamSparks(kickDir < 0 ? overlapLeft : overlapRight, dropWy + BLOCK_H / 2, getPalette(dropColor).light, 8);
          }
          if (isSliver) {
            if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
            if (api.burst) api.burst(overlapLeft + overlapW / 2, sY, '#FF9933', 6);
            if (api.popup) api.popup(overlapLeft + overlapW / 2, sY - 12, '\u00c7OK KENAR! +0', '#FF9933');
            setBanner('\u00c7OK KENAR! +0', '#FF9933', 0.6);
          } else {
            var hitCol = ratio >= 0.65 ? '#FFE600' : '#FF9933';
            if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
            if (api.burst) api.burst(overlapLeft + overlapW / 2, sY, getPalette(dropColor).fill, 8);
            if (api.popup) api.popup(overlapLeft + overlapW / 2, sY - 12, '+' + delta, hitCol);
            setBanner('KES\u0130LD\u0130! +' + delta, hitCol, 0.45);
          }
        }
      } else {
        // COMPLETE MISS - heavy penalty & rebuild cooldown!
        isMiss = true;
        tower.streak = 0;
        tower.misses += 1;
        tower.currentW = BASE_W;
        delta = MISS_PENALTY;
        tower.lastDelta = delta;
        tower.scoreFlash = 0.65;
        tower.lastEvent = 'YEN\u0130 TABAN';
        tower.lastEventTimer = 0.8;
        applyScore(playerId, delta, isLocalAction);

        // Fresh 130px base on next level so tower continues smoothly after cooldown
        var freshBase = makeBaseBlock(Math.round(dropWy / BLOCK_H), tower.colorCursor);
        tower.blocks.push(freshBase);

        if (isLocalAction) {
          var missY = clamp(worldToScreenY(dropWy + BLOCK_H / 2), STAGE_Y + 34, STAGE_Y + STAGE_H - 30);
          var missDir = dropX + dropW / 2 < STAGE_CENTER_X ? -1 : 1;
          pushFallingPiece(dropX, dropWy, dropW, dropColor, missDir, missDir, true);
          redFlash = 0.46;
          setBanner('ISKA! ' + MISS_PENALTY + '  \u2022  YEN\u0130 TABAN!', '#FF3366', 0.95);
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
          if (api.shake) api.shake(10);
          if (api.burst) api.burst(clamp(dropX + dropW / 2, STAGE_X + 20, STAGE_X + STAGE_W - 20), missY, '#FF3366', 16);
          if (api.popup) {
            api.popup(STAGE_CENTER_X, missY - 22, 'YEN\u0130 TABAN!', '#FF3366');
            api.popup(STAGE_CENTER_X, missY + 4, MISS_PENALTY + ' PUAN', '#FF809F');
          }
        }
      }

      trimTowerBlocks(tower);
      tower.lastWasMiss = isMiss;
      tower.craneDelay = isMiss ? MISS_RELOAD_DELAY : CRANE_RELOAD_DELAY;

      if (isLocalAction) {
        var newTop = tower.blocks[tower.blocks.length - 1];
        targetCamY = Math.max(0, newTop.wy - 148);
      }
    }

    function triggerLocalDrop(playerId) {
      if (destroyed || !started || dropCooldown > 0) return;
      var pid = playerId || localId;
      var tower = getTower(pid);
      if (!tower || !tower.moving || tower.dropping || tower.craneDelay > 0) return;

      var top = tower.blocks[tower.blocks.length - 1];
      var isLocal = pid === localId;
      var m = tower.moving;

      if (isLocal) {
        btnPress = 1.0;
        dropCooldown = 0.08;
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      }

      tower.dropping = {
        x: m.x,
        w: m.w,
        wy: top.wy + BLOCK_H + HOVER_GAP,
        targetWy: top.wy + BLOCK_H,
        vy: 80,
        colorIdx: m.colorIdx,
        isLocal: isLocal
      };
      tower.moving = null;
    }

    function updateBotTower(tower, dt) {
      if (!isHost || !tower.isBot) return;
      if (!tower.moving || tower.dropping || tower.craneDelay > 0) return;
      tower.botTimer -= dt;
      if (tower.botTimer > 0) return;

      var diff = BOT_DIFF_CONFIG[tower.difficulty] || BOT_DIFF_CONFIG.normal;
      var top = tower.blocks[tower.blocks.length - 1];
      var m = tower.moving;

      var roll = rng();
      var plannedX;

      if (roll < diff.missChance) {
        // Deliberate miss (outside top block)
        var side = rng() > 0.5 ? 1 : -1;
        plannedX = top.x + side * (top.w + 10 + rng() * 18);
      } else if (roll < diff.missChance + diff.perfectChance) {
        // Crisp perfect drop (<= 4px error)
        plannedX = top.x + (rng() * 2 - 1) * 4;
      } else {
        // Partial overlap drop with realistic error range
        var sign = rng() > 0.5 ? 1 : -1;
        var err = diff.minErrPx + rng() * (diff.maxErrPx - diff.minErrPx);
        plannedX = top.x + sign * err;
      }

      plannedX = clamp(plannedX, STAGE_X + 6, STAGE_X + STAGE_W - 6 - m.w);
      resolveDrop(tower.playerId, plannedX, m.w, false, true, m.colorIdx);

      // Faster slightly near final 10s
      var tempo = currentTimeLeft <= 10 ? 0.85 : 1.0;
      tower.botTimer = (diff.minDelay + rng() * (diff.maxDelay - diff.minDelay)) * tempo;
    }

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      camY = 0;
      targetCamY = 0;
      btnPress = 0;
      redFlash = 0;
      cyanFlash = 0;
      goldFlash = 0;
      dropCooldown = 0;
      heldKeys = {};
      fallingPieces = [];
      shockwaves = [];
      seamSparks = [];
      for (var pid in towers) {
        if (!Object.prototype.hasOwnProperty.call(towers, pid)) continue;
        towers[pid].dropping = null;
        towers[pid].craneDelay = 0;
        towers[pid].lastWasMiss = false;
      }
      setBanner('HIZALA VE BIRAK!', '#00F0FF', 1.2);
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;
      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      if (btnPress > 0) btnPress = Math.max(0, btnPress - safeDt * 6.5);
      if (redFlash > 0) redFlash = Math.max(0, redFlash - safeDt * 1.6);
      if (cyanFlash > 0) cyanFlash = Math.max(0, cyanFlash - safeDt * 1.9);
      if (goldFlash > 0) goldFlash = Math.max(0, goldFlash - safeDt * 2.1);
      if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - safeDt);
      if (statusBannerTimer > 0) statusBannerTimer = Math.max(0, statusBannerTimer - safeDt);

      // Smooth upward camera follow
      camY += (targetCamY - camY) * Math.min(1, safeDt * 8.5);

      // Update all player towers
      var minBound = STAGE_X + 10;
      var maxBoundBase = STAGE_X + STAGE_W - 10;

      for (var pid in towers) {
        if (!Object.prototype.hasOwnProperty.call(towers, pid)) continue;
        var tower = towers[pid];
        if (tower.scoreFlash > 0) tower.scoreFlash = Math.max(0, tower.scoreFlash - safeDt);
        if (tower.lastEventTimer > 0) tower.lastEventTimer = Math.max(0, tower.lastEventTimer - safeDt);

        for (var b = 0; b < tower.blocks.length; b++) {
          if (tower.blocks[b].flash > 0) {
            tower.blocks[b].flash = Math.max(0, tower.blocks[b].flash - safeDt * 2.4);
          }
        }

        // Physical falling block flight -> resolveDrop on landing
        if (tower.dropping) {
          var dr = tower.dropping;
          dr.vy += GRAVITY * 1.4 * safeDt;
          dr.wy -= dr.vy * safeDt;
          if (dr.wy <= dr.targetWy) {
            dr.wy = dr.targetWy;
            var landedX = dr.x;
            var landedW = dr.w;
            var landedColor = dr.colorIdx;
            var landedIsLocal = Boolean(dr.isLocal);
            tower.dropping = null;
            resolveDrop(pid, landedX, landedW, landedIsLocal, false, landedColor);
            if (landedIsLocal && typeof api.sendAction === 'function') {
              api.sendAction({
                type: 'drop',
                x: Math.round(landedX),
                w: Math.round(landedW)
              });
            }
          }
        } else if (tower.craneDelay > 0) {
          // Crane reload pause before releasing next swinging block
          tower.craneDelay = Math.max(0, tower.craneDelay - safeDt);
          if (tower.craneDelay <= 0 && !tower.moving) {
            spawnNextMoving(tower);
          }
        } else {
          // Slide moving block horizontally
          var m = tower.moving;
          if (m) {
            m.speed = computeBlockSpeed(tower.floors);
            if (pid === localId) {
              m.trail.unshift({ x: m.x, w: m.w });
              if (m.trail.length > 4) m.trail.pop();
            }
            m.x += m.dir * m.speed * safeDt;
            var maxX = maxBoundBase - m.w;
            if (m.x <= minBound) {
              m.x = minBound;
              m.dir = 1;
            } else if (m.x >= maxX) {
              m.x = maxX;
              m.dir = -1;
            }
          }
        }

        // Tick bots on Host
        if (tower.isBot && isHost) {
          updateBotTower(tower, safeDt);
        }
      }

      // Update falling sliced pieces
      for (var f = fallingPieces.length - 1; f >= 0; f--) {
        var fp = fallingPieces[f];
        fp.life -= safeDt;
        fp.vy += GRAVITY * safeDt;
        fp.x += fp.vx * safeDt;
        fp.wy -= fp.vy * safeDt; // screen-down gravity in upward worldY
        fp.angle += fp.vAngle * safeDt;
        if (fp.life <= 0) fallingPieces.splice(f, 1);
      }

      // Update shockwaves
      for (var sw = shockwaves.length - 1; sw >= 0; sw--) {
        shockwaves[sw].life -= safeDt;
        if (shockwaves[sw].life <= 0) shockwaves.splice(sw, 1);
      }

      // Update seam sparks
      for (var sp = seamSparks.length - 1; sp >= 0; sp--) {
        var pt = seamSparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.wy += pt.vy * safeDt;
        pt.vy -= 420 * safeDt;
        if (pt.life <= 0) seamSparks.splice(sp, 1);
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started) return;
      // Generous mobile hit area across tower stage, drop button, and gap above player cards
      var inPlayArea = x >= 10 && x <= 350 && y >= 78 && y <= 510;
      if (inPlayArea) {
        triggerLocalDrop(playerId || localId);
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;
      if (playerId === localId) return;
      if (action.type === 'drop') {
        var tower = getTower(playerId);
        if (!tower) return;
        var rx = typeof action.x === 'number' ? action.x : (tower.moving ? tower.moving.x : STAGE_CENTER_X - tower.currentW / 2);
        var rw = typeof action.w === 'number' ? action.w : (tower.moving ? tower.moving.w : tower.currentW);
        var rc = tower.moving ? tower.moving.colorIdx : tower.colorCursor;
        resolveDrop(playerId, rx, rw, false, false, rc);
      }
    }

    function normalizeKey(key) {
      var k = String(key || '').toLowerCase();
      if (k === ' ' || k === 'space' || k === 'spacebar') return 'space';
      return k;
    }

    function onKeyDown(key) {
      if (destroyed || !started) return;
      var k = normalizeKey(key);
      if (k === 'space' || k === 'enter' || k === 'arrowdown') {
        if (heldKeys[k]) return;
        heldKeys[k] = true;
        triggerLocalDrop(localId);
      }
    }

    function onKeyUp(key) {
      var k = normalizeKey(key);
      if (k) {
        delete heldKeys[k];
      }
    }

    function handleWindowKeyUp(e) {
      if (!e) return;
      if (e.key) onKeyUp(e.key);
      if (e.code) onKeyUp(e.code);
    }

    function handleWindowBlur() {
      heldKeys = {};
    }

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('keyup', handleWindowKeyUp);
      window.addEventListener('blur', handleWindowBlur);
    }

    // ---- Rendering helpers ----

    function renderOuterBackdrop(ctx) {
      pxTileTexture(ctx, 0, 0, LOGICAL_W, LOGICAL_H, 'grid', '#121024');

      // Subtle retro pixel grid accent
      ctx.fillStyle = 'rgba(66, 70, 122, 0.22)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }

      // Final 10s neon side alert bars
      if (currentTimeLeft <= 10) {
        var pulse = 0.14 + 0.12 * Math.sin(animTime * 16);
        ctx.fillStyle = 'rgba(255, 51, 102, ' + pulse.toFixed(3) + ')';
        ctx.fillRect(0, 0, 5, LOGICAL_H);
        ctx.fillRect(LOGICAL_W - 5, 0, 5, LOGICAL_H);
      }
    }

    function renderTopBand(ctx) {
      var lt = getLocalTower();
      var floors = lt ? lt.floors : 0;
      var streak = lt ? lt.streak : 0;
      var widthPx = lt ? lt.currentW : BASE_W;
      var widthPct = Math.round((widthPx / BASE_W) * 100);

      // Left Card: KAT (x:12..120, y:10..72)
      drawBox(ctx, 12, 10, 108, 62, '#1B1E38', '#00F0FF', '#0A0B14');
      drawText(ctx, 'KAT', 66, 23, 10, '#9AA6D1', 'center', '#090A14');
      drawText(ctx, String(floors), 66, 46, 24, '#00F0FF', 'center', '#090A14');
      drawText(ctx, floors > 0 ? (floors * 3) + 'm' : 'BA\u015eLA', 66, 64, 8, '#7A86B8', 'center', '#090A14');

      // Center Card: SERI (x:126..234, y:10..72)
      var streakColor = streak >= 3 ? '#00FF9D' : (streak > 0 ? '#FFE600' : '#9AA6D1');
      var streakBorder = streak >= 3 ? '#00FF9D' : (streak > 0 ? '#FFE600' : '#404A85');
      drawBox(ctx, 126, 10, 108, 62, '#1B1E38', streakBorder, '#0A0B14');
      drawText(ctx, 'SER\u0130', 180, 23, 10, '#9AA6D1', 'center', '#090A14');
      drawText(ctx, streak > 0 ? 'x' + streak : '0', 180, 44, 22, streakColor, 'center', '#090A14');
      // 3-step pip bar toward +8px reward
      var pipCount = streak > 0 ? (streak % STREAK_EXPAND_STEP === 0 ? STREAK_EXPAND_STEP : streak % STREAK_EXPAND_STEP) : 0;
      for (var p = 0; p < STREAK_EXPAND_STEP; p++) {
        ctx.fillStyle = '#0B0D1C';
        ctx.fillRect(150 + p * 22, 57, 16, 8);
        ctx.fillStyle = p < pipCount ? streakColor : '#2B325E';
        ctx.fillRect(152 + p * 22, 59, 12, 4);
      }

      // Right Card: BLOK % (x:240..348, y:10..72)
      var pctColor = widthPct >= 90 ? '#00FF9D' : (widthPct >= 55 ? '#FFE600' : '#FF3366');
      drawBox(ctx, 240, 10, 108, 62, '#1B1E38', widthPct < 55 ? '#FF3366' : '#404A85', '#0A0B14');
      drawText(ctx, 'GEN\u0130\u015eL\u0130K', 294, 23, 9, '#9AA6D1', 'center', '#090A14');
      drawText(ctx, widthPct + '%', 294, 44, 20, pctColor, 'center', '#090A14');
      // Horizontal width bar
      ctx.fillStyle = '#0B0D1C';
      ctx.fillRect(254, 57, 80, 8);
      var fillW = Math.round(76 * clamp(widthPx / MAX_BLOCK_W, 0, 1));
      ctx.fillStyle = pctColor;
      ctx.fillRect(256, 59, fillW, 4);
    }

    function drawPixelSlab(ctx, x, y, w, h, colorIdx, isBase, isPerfect, flash, isMoving) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.max(2, Math.round(w));
      var rh = Math.round(h);

      if (isBase) {
        // High-contrast steel/neon platform base
        ctx.fillStyle = '#0A0C18';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.fillStyle = '#334075';
        ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(rx + 2, ry + 2, rw - 4, 3);
        // Hazard pixel stripes
        ctx.fillStyle = '#1D2448';
        for (var sx = rx + 6; sx < rx + rw - 10; sx += 14) {
          ctx.fillRect(sx, ry + 7, 7, rh - 10);
        }
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(rx + 4, ry + rh - 5, rw - 8, 2);
        return;
      }

      var pal = getPalette(colorIdx);
      // Outer dark pixel outline
      ctx.fillStyle = '#090A14';
      ctx.fillRect(rx, ry, rw, rh);
      // Main slab body
      ctx.fillStyle = pal.fill;
      ctx.fillRect(rx + 2, ry + 2, Math.max(0, rw - 4), rh - 4);
      // Top specular highlight
      ctx.fillStyle = pal.light;
      ctx.fillRect(rx + 2, ry + 2, Math.max(0, rw - 4), 4);
      // Bottom bevel shade
      ctx.fillStyle = pal.dark;
      ctx.fillRect(rx + 2, ry + rh - 6, Math.max(0, rw - 4), 4);
      // Side pixel edges
      if (rw >= 12) {
        ctx.fillStyle = pal.edge;
        ctx.fillRect(rx + rw - 5, ry + 6, 3, rh - 12);
      }

      // Crisp inner pixel windows / rivets for modern pixel-art building feel
      if (rw >= 26) {
        ctx.fillStyle = isMoving ? '#FFFFFF' : '#121324';
        var winStep = 14;
        for (var wx = rx + 8; wx <= rx + rw - 14; wx += winStep) {
          ctx.fillRect(wx, ry + 8, 6, 5);
        }
      }

      // Perfect crown trim
      if (isPerfect) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(rx + 2, ry + 1, Math.max(0, rw - 4), 2);
      }

      // Impact white flash
      if (flash > 0.01) {
        ctx.save();
        ctx.globalAlpha = clamp(flash * 0.75, 0, 0.75);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.restore();
      }
    }

    function renderStage(ctx) {
      var lt = getLocalTower();

      // Stage outer neon bezel (x:14..346, y:78..410)
      var bezelColor = redFlash > 0.05 ? '#FF3366' : (cyanFlash > 0.05 ? '#00FF9D' : '#00F0FF');
      drawBox(ctx, STAGE_X - 4, STAGE_Y - 4, STAGE_W + 8, STAGE_H + 8, '#0D0F21', bezelColor, '#070811');

      // Clipped stage viewport
      ctx.save();
      ctx.beginPath();
      ctx.rect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      ctx.clip();

      // Altitude-tinted deep night indigo 4x4 Bayer dither transition
      var altFactor = clamp(camY / 600, 0, 1);
      var skyTop = altFactor > 0.5 ? '#121024' : '#14122B';
      var skyBot = altFactor > 0.5 ? '#1B1936' : '#242754';
      pxDitherBand(ctx, STAGE_X, STAGE_Y, STAGE_W, STAGE_H, skyTop, skyBot);

      // Parallax star field
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        var twinkle = 0.5 + 0.5 * Math.sin(animTime * 4 + st.phase);
        var sy = STAGE_Y + (((st.y + camY * st.speed) % (STAGE_H + 80)) + (STAGE_H + 80)) % (STAGE_H + 80) - 20;
        ctx.globalAlpha = 0.35 + twinkle * 0.6;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(sy), st.size, st.size);
      }
      ctx.globalAlpha = 1;

      // Subtle vertical synth-grid inside stage
      ctx.fillStyle = 'rgba(0, 240, 255, 0.05)';
      for (var gx = STAGE_X + 36; gx < STAGE_X + STAGE_W; gx += 36) {
        ctx.fillRect(gx, STAGE_Y, 1, STAGE_H);
      }

      // Distant pixel city skyline (scrolls slowly down as tower rises)
      var skyBaseY = STAGE_Y + STAGE_H + camY * 0.35;
      if (skyBaseY < STAGE_Y + STAGE_H + 140) {
        for (var sk = 0; sk < skyline.length; sk++) {
          var bld = skyline[sk];
          var bx = STAGE_X + bld.x;
          var by = Math.round(skyBaseY - bld.h - 14);
          ctx.fillStyle = '#141833';
          ctx.fillRect(bx, by, bld.w, bld.h + 40);
          ctx.fillStyle = '#212852';
          ctx.fillRect(bx, by, bld.w, 2);
          // Tiny neon windows
          ctx.fillStyle = sk % 3 === 0 ? '#00F0FF' : '#FFE600';
          ctx.globalAlpha = 0.25;
          for (var wy = by + 8; wy < by + bld.h - 6; wy += 12) {
            ctx.fillRect(bx + 5, wy, 4, 4);
            if (bld.w >= 28) ctx.fillRect(bx + bld.w - 10, wy, 4, 4);
          }
          ctx.globalAlpha = 1;
        }
      }

      // Altitude milestone horizontal ticks (every 5 floors)
      var startLvl = Math.max(5, Math.floor((camY - 60) / BLOCK_H / 5) * 5);
      for (var lvl = startLvl; lvl < startLvl + 25; lvl += 5) {
        var ly = Math.round(worldToScreenY(lvl * BLOCK_H));
        if (ly >= STAGE_Y - 10 && ly <= STAGE_Y + STAGE_H + 10) {
          ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
          for (var dx = STAGE_X + 10; dx < STAGE_X + STAGE_W - 10; dx += 12) {
            ctx.fillRect(dx, ly, 6, 1);
          }
          drawText(ctx, 'K' + lvl, STAGE_X + 22, ly - 7, 8, '#536299', 'center', null);
        }
      }

      // Ground neon floor slab
      var groundY = Math.round(worldToScreenY(0));
      if (groundY < STAGE_Y + STAGE_H + 20) {
        var floorH = Math.max(4, STAGE_Y + STAGE_H - groundY + 20);
        pxTileTexture(ctx, STAGE_X, groundY, STAGE_W, floorH, 'metal', '#121024');
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(STAGE_X, groundY, STAGE_W, 3);
        ctx.fillStyle = '#1E274F';
        for (var tx = STAGE_X + 8; tx < STAGE_X + STAGE_W - 8; tx += 22) {
          ctx.fillRect(tx, groundY + 8, 12, 4);
          ctx.fillRect(tx + 6, groundY + 18, 12, 4);
        }
        pxContactShadow(ctx, Math.round(STAGE_CENTER_X), groundY + 4, Math.round(BASE_W * 0.52), 4);
      }

      // Render local player's tower
      if (lt) {
        var blocks = lt.blocks;
        var topBlock = blocks[blocks.length - 1];

        // Subtle alignment laser guide above top block
        if (topBlock && (lt.moving || lt.dropping)) {
          var topScreenY = worldToScreenY(topBlock.wy + BLOCK_H);
          var guideBottomWy = lt.dropping ? lt.dropping.wy : (lt.moving.wy + HOVER_GAP);
          var moveBottomY = worldToScreenY(guideBottomWy);
          var activeX = lt.dropping ? lt.dropping.x : lt.moving.x;
          var isAlignedNow = Math.abs(activeX - topBlock.x) <= PERFECT_TOL;
          ctx.fillStyle = isAlignedNow ? 'rgba(0, 255, 157, 0.70)' : 'rgba(0, 240, 255, 0.28)';
          for (var gy2 = Math.max(STAGE_Y, moveBottomY); gy2 < topScreenY; gy2 += 6) {
            ctx.fillRect(Math.round(topBlock.x), Math.round(gy2), 2, 3);
            ctx.fillRect(Math.round(topBlock.x + topBlock.w - 2), Math.round(gy2), 2, 3);
          }
          // Subtle glow band when aligned inside PERFECT zone
          if (isAlignedNow) {
            ctx.fillStyle = 'rgba(0, 255, 157, 0.16)';
            ctx.fillRect(Math.round(topBlock.x), Math.round(moveBottomY), Math.round(topBlock.w), Math.max(0, Math.round(topScreenY - moveBottomY)));
          }
        }

        // Stacked tower blocks
        for (var k = 0; k < blocks.length; k++) {
          var blk = blocks[k];
          var by2 = worldToScreenY(blk.wy + BLOCK_H);
          if (by2 > STAGE_Y + STAGE_H + 30 || by2 + BLOCK_H < STAGE_Y - 30) continue;
          drawPixelSlab(ctx, blk.x, by2, blk.w, BLOCK_H, blk.colorIdx, blk.isBase, blk.isPerfect, blk.flash, false);
        }

        // Actively falling block (physical drop flight)
        var dr = lt.dropping;
        if (dr) {
          var dry = worldToScreenY(dr.wy + BLOCK_H);
          var drPal = getPalette(dr.colorIdx);
          // Crisp upward motion streak lines showing physical drop velocity
          var streakH = Math.min(26, Math.max(6, Math.round(dr.vy * 0.06)));
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = drPal.light;
          ctx.fillRect(Math.round(dr.x + 2), Math.round(dry - streakH), Math.max(2, Math.round(dr.w - 4)), streakH);
          ctx.globalAlpha = 0.65;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(Math.round(dr.x + 4), Math.round(dry - streakH - 4), 2, streakH);
          ctx.fillRect(Math.round(dr.x + dr.w - 6), Math.round(dry - streakH - 4), 2, streakH);
          ctx.restore();

          drawPixelSlab(ctx, dr.x, dry, dr.w, BLOCK_H, dr.colorIdx, false, false, 0.14, true);
        }

        // Moving block + trail (with crane cable & crisp hover gap above tower top)
        var m = lt.moving;
        if (m) {
          var my = worldToScreenY(m.wy + HOVER_GAP + BLOCK_H);
          var mcx = Math.round(m.x + m.w / 2);

          // Vertical crane cable from stage ceiling to moving block
          if (my > STAGE_Y) {
            ctx.fillStyle = '#3B4880';
            ctx.fillRect(mcx - 1, STAGE_Y, 2, Math.max(0, Math.round(my - STAGE_Y - 4)));
            ctx.fillStyle = '#00F0FF';
            ctx.fillRect(mcx - 4, Math.round(my - 5), 8, 3);
          }

          // Speed echo trail
          for (var t = m.trail.length - 1; t >= 0; t--) {
            var tr = m.trail[t];
            ctx.save();
            ctx.globalAlpha = 0.08 + (m.trail.length - t) * 0.04;
            ctx.fillStyle = getPalette(m.colorIdx).fill;
            ctx.fillRect(Math.round(tr.x), Math.round(my + 2), Math.round(tr.w), BLOCK_H - 4);
            ctx.restore();
          }
          drawPixelSlab(ctx, m.x, my, m.w, BLOCK_H, m.colorIdx, false, false, 0, true);

          // Tiny arrow chevron above moving block center
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(mcx - 1, Math.round(my - 8), 2, 4);
          ctx.fillRect(mcx - 3, Math.round(my - 10), 6, 2);
        }
      }

      // Falling sliced pieces (rotating)
      for (var f = 0; f < fallingPieces.length; f++) {
        var fp = fallingPieces[f];
        var fsy = worldToScreenY(fp.wy + fp.h);
        var fAlpha = clamp(fp.life / fp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = fAlpha;
        ctx.translate(Math.round(fp.x + fp.w / 2), Math.round(fsy + fp.h / 2));
        ctx.rotate(fp.angle);
        drawPixelSlab(ctx, -fp.w / 2, -fp.h / 2, fp.w, fp.h, fp.colorIdx, false, false, fp.isMiss ? 0.35 : 0, false);
        ctx.restore();
      }

      // Shockwaves on perfect hit
      for (var sw = 0; sw < shockwaves.length; sw++) {
        var wv = shockwaves[sw];
        var prog = 1 - wv.life / wv.maxLife;
        var sy2 = worldToScreenY(wv.wy);
        var expand = prog * 28;
        ctx.save();
        ctx.globalAlpha = clamp(1 - prog, 0, 1);
        ctx.fillStyle = wv.color;
        ctx.fillRect(Math.round(wv.cx - wv.w / 2 - expand), Math.round(sy2 - 3 - prog * 10), Math.round(wv.w + expand * 2), 3);
        ctx.fillRect(Math.round(wv.cx - wv.w / 2 - expand), Math.round(sy2 + prog * 10), Math.round(wv.w + expand * 2), 2);
        ctx.restore();
      }

      // Seam pixel sparks
      for (var sp = 0; sp < seamSparks.length; sp++) {
        var pt = seamSparks[sp];
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(worldToScreenY(pt.wy)), pt.size, pt.size);
        ctx.restore();
      }

      // Top status chip inside stage (non-blocking)
      if (statusBannerTimer > 0 && statusBannerText) {
        var bannerAlpha = clamp(statusBannerTimer * 2.5, 0, 1);
        ctx.save();
        ctx.globalAlpha = bannerAlpha;
        drawBox(ctx, STAGE_CENTER_X - 118, STAGE_Y + 8, 236, 26, '#121324', statusBannerColor, null);
        drawText(ctx, statusBannerText, STAGE_CENTER_X, STAGE_Y + 21, 11, statusBannerColor, 'center', '#090A14');
        ctx.restore();
      }

      // Red / cyan flash overlay inside stage
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.48).toFixed(3) + ')';
        ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      } else if (cyanFlash > 0) {
        ctx.fillStyle = 'rgba(0, 255, 157, ' + (cyanFlash * 0.24).toFixed(3) + ')';
        ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      } else if (goldFlash > 0) {
        ctx.fillStyle = 'rgba(255, 230, 0, ' + (goldFlash * 0.16).toFixed(3) + ')';
        ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      }

      // Subtle corner rivets on stage frame
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(STAGE_X + 4, STAGE_Y + 4, 3, 3);
      ctx.fillRect(STAGE_X + STAGE_W - 7, STAGE_Y + 4, 3, 3);
      ctx.fillRect(STAGE_X + 4, STAGE_Y + STAGE_H - 7, 3, 3);
      ctx.fillRect(STAGE_X + STAGE_W - 7, STAGE_Y + STAGE_H - 7, 3, 3);

      ctx.restore();
    }

    function renderDropButton(ctx) {
      var lt = getLocalTower();
      var isDropping = Boolean(lt && lt.dropping);
      var isReloading = Boolean(lt && !lt.moving && !lt.dropping && lt.craneDelay > 0);
      var isMissReload = Boolean(isReloading && lt && lt.lastWasMiss);
      var aligned = false;
      if (lt && lt.moving && lt.blocks.length > 0) {
        var top = lt.blocks[lt.blocks.length - 1];
        aligned = Math.abs(lt.moving.x - top.x) <= PERFECT_TOL;
      }

      var pressOffset = (isDropping || isReloading) ? 5 : Math.round(btnPress * 5);
      var btnFill = aligned ? '#00C982' : '#00D4E6';
      var btnTop = aligned ? '#70FFC6' : '#8CF8FF';
      var btnShadow = aligned ? '#005C3A' : '#005E6B';
      var btnBorder = aligned ? '#FFE600' : '#FFFFFF';
      var labelColor = '#090A14';
      var labelOutline = '#FFFFFF';
      var subColor = '#102033';

      if (isDropping) {
        btnFill = '#2B5B84';
        btnTop = '#4E89B8';
        btnShadow = '#163047';
        btnBorder = '#00F0FF';
        labelColor = '#E6FBFF';
        labelOutline = '#090A14';
        subColor = '#9DDDF2';
      } else if (isReloading) {
        btnFill = isMissReload ? '#592038' : '#262C52';
        btnTop = isMissReload ? '#853152' : '#3C457A';
        btnShadow = isMissReload ? '#2E0F1C' : '#141833';
        btnBorder = isMissReload ? '#FF3366' : '#5B68A8';
        labelColor = isMissReload ? '#FFB3C6' : '#B8C4F0';
        labelOutline = '#090A14';
        subColor = isMissReload ? '#FF809F' : '#7E8BC2';
      }

      // Dark arcade socket base
      drawBox(ctx, BTN_X, BTN_Y + 4, BTN_W, BTN_H, '#0A0B14', '#2C3666', null);

      // 3D pressable button cap
      var capY = BTN_Y + pressOffset;
      var capH = BTN_H - 4;
      drawBox(ctx, BTN_X, capY, BTN_W, capH, btnFill, btnBorder, btnShadow);

      // Top glossy pixel lip
      ctx.fillStyle = btnTop;
      ctx.fillRect(BTN_X + 4, capY + 3, BTN_W - 8, 8);

      // Bottom inner shade
      ctx.fillStyle = btnShadow;
      ctx.fillRect(BTN_X + 4, capY + capH - 12, BTN_W - 8, 8);

      // Corner pixel bolts
      ctx.fillStyle = '#090A14';
      ctx.fillRect(BTN_X + 10, capY + 14, 5, 5);
      ctx.fillRect(BTN_X + BTN_W - 15, capY + 14, 5, 5);
      ctx.fillRect(BTN_X + 10, capY + capH - 22, 5, 5);
      ctx.fillRect(BTN_X + BTN_W - 15, capY + capH - 22, 5, 5);

      // Label
      var mainText = aligned ? 'TAM H\u0130ZA!' : 'BLO\u011eU BIRAK!';
      var subText = aligned ? 'KUSURSUZ \u015eANSI  [SPACE]' : 'DOKUN  \u2022  SPACE / ENTER';
      if (isDropping) {
        mainText = 'D\u00dc\u015e\u00dcYOR...';
        subText = 'BLOK \u0130N\u0130YOR';
      } else if (isReloading) {
        mainText = isMissReload ? 'YEN\u0130 TABAN...' : 'V\u0130N\u00c7 HAZIRLANIYOR';
        subText = isMissReload ? 'TOPARLANIYOR' : 'YEN\u0130 BLOK GEL\u0130YOR';
      }
      drawText(ctx, mainText, BTN_X + BTN_W / 2, capY + 34, isReloading ? 18 : 24, labelColor, 'center', labelOutline);
      drawText(ctx, subText, BTN_X + BTN_W / 2, capY + 61, 10, subColor, 'center', null);
    }

    function renderMiniTower(ctx, tower, x, y, w, h) {
      // Dark mini tower window
      ctx.fillStyle = '#0D0F21';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#2B3463';
      ctx.fillRect(x, y, w, 1);
      ctx.fillRect(x, y + h - 1, w, 1);

      var blocks = tower ? tower.blocks : [];
      if (blocks.length === 0) return;

      var maxVisible = 9;
      var startIdx = Math.max(0, blocks.length - maxVisible);
      var sliceH = Math.floor((h - 4) / maxVisible);
      var bottomY = y + h - 2;

      for (var i = startIdx; i < blocks.length; i++) {
        var b = blocks[i];
        var row = i - startIdx;
        var normW = clamp(b.w / MAX_BLOCK_W, 0.14, 1);
        var mw = Math.max(3, Math.round((w - 6) * normW));
        var normOffset = (b.x + b.w / 2 - STAGE_CENTER_X) / (STAGE_W / 2);
        var mcx = x + w / 2 + Math.round(normOffset * (w * 0.25));
        var mx = clamp(Math.round(mcx - mw / 2), x + 2, x + w - 2 - mw);
        var my = bottomY - (row + 1) * sliceH;
        ctx.fillStyle = b.isBase ? '#FFE600' : (b.isPerfect ? '#00FF9D' : (tower.color || '#00F0FF'));
        ctx.fillRect(mx, my, mw, Math.max(2, sliceH - 1));
      }
    }

    function renderBottomPlayers(ctx) {
      var list = players.slice(0, 4);
      if (list.length === 0) {
        list = [{ id: localId, name: 'SEN', color: '#FFE600', isLocal: true, isBot: false }];
      }

      // Compute leader score
      var bestScore = -999999;
      for (var s = 0; s < list.length; s++) {
        var sc = scoreMap[list[s].id] || 0;
        if (sc > bestScore) bestScore = sc;
      }

      for (var i = 0; i < 4; i++) {
        var cx = CARD_START_X + i * (CARD_W + CARD_GAP);
        if (i >= list.length) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#16192E', '#2A3159', '#090A14');
          continue;
        }

        var pl = list[i];
        var tower = towers[pl.id];
        var score = scoreMap[pl.id] || 0;
        var isLocal = pl.id === localId;
        var isLeader = bestScore > 0 && score === bestScore;
        var pColor = pl.color || '#00F0FF';

        var cardBorder = isLocal ? '#FFE600' : (isLeader ? '#00FF9D' : '#394278');
        if (tower && tower.scoreFlash > 0.2) {
          cardBorder = tower.lastDelta > 0 ? '#00FF9D' : (tower.lastDelta < 0 ? '#FF3366' : '#FF9933');
        }
        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, isLocal ? '#21264A' : '#191D38', cardBorder, '#090A14');

        // Top color stripe
        ctx.fillStyle = pColor;
        ctx.fillRect(cx + 2, CARD_Y + 2, CARD_W - 4, 4);

        // Mini avatar (top-left of card)
        var avId = pl.avatarId !== undefined ? pl.avatarId : (pl.avatar !== undefined ? pl.avatar : i);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, avId, cx + 6, CARD_Y + 11, 28);
        } else {
          ctx.fillStyle = pColor;
          ctx.fillRect(cx + 6, CARD_Y + 11, 28, 28);
        }

        // Leader pixel crown
        if (isLeader) {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(cx + 12, CARD_Y + 7, 16, 3);
          ctx.fillRect(cx + 12, CARD_Y + 5, 3, 2);
          ctx.fillRect(cx + 18, CARD_Y + 4, 4, 3);
          ctx.fillRect(cx + 25, CARD_Y + 5, 3, 2);
        }

        // Mini tower silhouette on right side of card
        renderMiniTower(ctx, tower, cx + 38, CARD_Y + 11, 36, 44);

        // Player name
        var nm = isLocal ? 'SEN' : shortName(pl.name, 'BOT ' + (i + 1));
        drawText(ctx, nm, cx + 20, CARD_Y + 47, 8, isLocal ? '#FFE600' : '#DCE2FF', 'center', '#090A14');

        // Floor count badge
        var fl = tower ? tower.floors : 0;
        drawText(ctx, 'KAT ' + fl, cx + CARD_W / 2, CARD_Y + 66, 10, '#00F0FF', 'center', '#090A14');

        // Score readout
        var scCol = '#FFFFFF';
        if (tower && tower.scoreFlash > 0.1) {
          scCol = tower.lastDelta > 0 ? '#00FF9D' : (tower.lastDelta < 0 ? '#FF3366' : '#FF9933');
        }
        drawText(ctx, String(score), cx + CARD_W / 2, CARD_Y + 86, 18, scCol, 'center', '#090A14');

        // Micro role / difficulty tag
        var tag = pl.isBot
          ? (pl.difficulty === 'hard' ? 'ZOR BOT' : pl.difficulty === 'easy' ? 'KOLAY' : 'NORM BOT')
          : (isLocal ? 'OYUNCU' : 'ONL\u0130NE');
        var tagCol = tower && tower.streak >= 3 ? '#00FF9D' : '#8591C4';
        if (tower && tower.streak >= 3) {
          tag = 'SER\u0130 x' + tower.streak;
        }
        drawText(ctx, tag, cx + CARD_W / 2, CARD_Y + 103, 7, tagCol, 'center', '#090A14');
      }
    }

    function render(ctx) {
      if (destroyed) return;
      ctx.imageSmoothingEnabled = false;
      if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
        window.PixelArt.enforceCrisp(ctx);
      }
      renderOuterBackdrop(ctx);
      renderTopBand(ctx);
      renderStage(ctx);
      renderDropButton(ctx);
      renderBottomPlayers(ctx);
    }

    function destroy() {
      destroyed = true;
      heldKeys = {};
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('keyup', handleWindowKeyUp);
        window.removeEventListener('blur', handleWindowBlur);
      }
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onRemoteAction: onRemoteAction,
      onKeyDown: onKeyDown,
      onKeyUp: onKeyUp,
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
