/* Lemon Interactive - Social Box
 * Mini Game 13: Lazer Sicrama (Refleks)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'lazer-sicrama';
  var GAME_NUMBER = '13';
  var GAME_TITLE = 'Lazer S\u0131\u00e7rama';
  var GAME_GENRE = 'Refleks';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = 'Uyar\u0131 yanan \u015feritten tek dokunu\u015fla ka\u00e7 ve elmaslar\u0131 topla!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 62;

  var ARENA_X = 18;
  var ARENA_Y = 82;
  var ARENA_W = 324;
  var ARENA_H = 328; // y: 82..410
  var LANE_COUNT = 3;
  var LANE_W = 104;
  var LANE_GAP = 6;
  var LANE_XS = [18, 128, 238];
  var LANE_CENTERS = [70, 180, 290];

  var EMITTER_Y = 84;
  var EMITTER_H = 26;
  var PICKUP_Y = 266;
  var LOCAL_Y = 332;
  var BOT_TRACK_YS = [160, 188, 216];

  var BTN_X = 18;
  var BTN_Y = 418;
  var BTN_W = 324;
  var BTN_H = 86; // y: 418..504

  var CARDS_Y = 514;
  var CARD_START_X = 11;
  var CARD_W = 80;
  var CARD_H = 112; // y: 514..626
  var CARD_GAP = 6;

  // Gameplay balance constants
  var WARN_DUR_START = 1.25;
  var WARN_DUR_END = 0.74;
  var FIRE_DURATION = 0.24;
  var POST_FIRE_GAP = 0.06;
  var DODGE_BASE_SCORE = 10;
  var STREAK_BONUS_STEP = 2;
  var STREAK_BONUS_CAP = 5;
  var LASER_PENALTY = -12;
  var DIAMOND_SCORE = 15;
  var CRYSTAL_SCORE = 25;

  // Bot AI profiles (reaction in seconds, error rate, gem pursuit rate)
  var BOT_PROFILES = {
    easy: { minReact: 0.36, maxReact: 0.56, errRate: 0.20, gemRate: 0.28 },
    normal: { minReact: 0.24, maxReact: 0.41, errRate: 0.10, gemRate: 0.58 },
    hard: { minReact: 0.15, maxReact: 0.29, errRate: 0.03, gemRate: 0.92 }
  };

  var SLOT_COLORS = ['#00F0FF', '#FFE600', '#FF3366', '#00FF9D'];

  // 10x10 Pixel Art: Cyan Diamond (+15)
  var SPRITE_DIAMOND = {
    palette: {
      K: '#0B0C18',
      W: '#FFFFFF',
      H: '#A8FFFF',
      C: '#00F0FF',
      B: '#0099CC',
      D: '#005588'
    },
    rows: [
      '..KKKKKK..',
      '.KHHCCBBK.',
      'KWHHCCCBBK',
      'KWWCCCCDDK',
      'KHHCCCCDDK',
      '.KCCCCDDK.',
      '..KCCDDK..',
      '...KCDK...',
      '....KK....',
      '..........'
    ]
  };

  // 11x11 Pixel Art: Super Crystal (+25)
  var SPRITE_CRYSTAL = {
    palette: {
      K: '#0B0C18',
      W: '#FFFFFF',
      Y: '#FFE600',
      H: '#FFF8B8',
      O: '#FF9933',
      M: '#FF3366',
      P: '#B366FF'
    },
    rows: [
      '.....K.....',
      '....KHK....',
      '...KWHYK...',
      '..KWWYYOK..',
      '.KHHYYOOMK.',
      'KHHYYYYOMMK',
      '.KYYYYOOMK.',
      '..KYYOOMK..',
      '...KOOPK...',
      '....KPK....',
      '.....K.....'
    ]
  };

  // 11x10 Pixel Art: Laser Warning Triangle
  var SPRITE_WARN = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF8B8',
      R: '#FF3366'
    },
    rows: [
      '.....K.....',
      '....KYK....',
      '...KHYRK...',
      '...KYKYK...',
      '..KHYKYRK..',
      '..KYYKYYK..',
      '.KHYKKKYRK.',
      '.KYYYKYYYK.',
      'KYYYYKYYYYK',
      'KKKKKKKKKKK'
    ]
  };

  // 8x11 Pixel Art: Neon Lightning Bolt
  var SPRITE_BOLT = {
    palette: {
      K: '#0B0C18',
      W: '#FFFFFF',
      Y: '#FFE600',
      O: '#FF9933'
    },
    rows: [
      '....KKK.',
      '...KWWK.',
      '..KWYYK.',
      '.KWWYOK.',
      'KWWYYOOK',
      'KKKKYYOK',
      '...KYYK.',
      '..KYYOK.',
      '.KYYOK..',
      '.KYOK...',
      '.KKK....'
    ]
  };

  // 9x7 Pixel Art: Leader Crown
  var SPRITE_CROWN = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF8B8',
      O: '#FF9933',
      R: '#FF3366'
    },
    rows: [
      'K...K...K',
      'KY.KHK.YK',
      'KYYKYYKYY',
      'KYYRYRYYK',
      'KYYYYYYYK',
      'KOOOOOOOK',
      'KKKKKKKKK'
    ]
  };

  function getBoxHelper() {
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      return function (ctx, x, y, w, h, fill, border, shadow) {
        window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow, 2);
      };
    }
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      return window.LemonBox.drawPixelBox;
    }
    return function (ctx, x, y, w, h, fill, border, shadow) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      if (shadow) {
        ctx.fillStyle = shadow;
        ctx.fillRect(rx + 2, ry + 2, rw, rh);
      }
      ctx.fillStyle = border || '#FFFFFF';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = fill || '#1B1936';
      ctx.fillRect(rx + 2, ry + 2, Math.max(0, rw - 4), Math.max(0, rh - 4));
    };
  }

  function paEnforceCrisp(ctx) {
    if (!ctx) return;
    if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
      window.PixelArt.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function paFillDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (window.PixelArt && typeof window.PixelArt.fillDitherBand === 'function') {
      window.PixelArt.fillDitherBand(ctx, rx, ry, rw, rh, topCol, botCol);
      return;
    }
    var halfH = Math.round(rh * 0.5);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, halfH);
    ctx.fillStyle = botCol;
    ctx.fillRect(rx, ry + halfH, rw, rh - halfH);
  }

  function paFillDitherRadial(ctx, cx, cy, r, col, density) {
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(2, Math.round(r));
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, rx, ry, rr, col, density);
      return;
    }
    var ps = 2;
    ctx.save();
    ctx.globalAlpha = Math.min(0.4, (density || 0.35) * 0.65);
    ctx.fillStyle = col;
    for (var dy = -rr; dy <= rr; dy += ps * 2) {
      var span = Math.round(Math.sqrt(Math.max(0, rr * rr - dy * dy)));
      ctx.fillRect(rx - span, ry + dy, span * 2, ps);
    }
    ctx.restore();
  }

  function paFillTileTexture(ctx, x, y, w, h, tileName) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, rx, ry, rw, rh, tileName);
      return;
    }
    ctx.fillStyle = '#1B1936';
    ctx.fillRect(rx, ry, rw, rh);
  }

  function paDrawContactShadow(ctx, cx, cy, rx, ry) {
    var ix = Math.round(cx);
    var iy = Math.round(cy);
    var irx = Math.max(4, Math.round(rx));
    var iry = Math.max(2, Math.round(ry));
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, ix, iy, irx, iry);
      return;
    }
    ctx.fillStyle = '#1B1936';
    ctx.fillRect(ix - irx, iy - iry, irx * 2, iry * 2);
    ctx.fillStyle = '#121024';
    ctx.fillRect(ix - Math.max(2, irx - 4), iy - Math.max(1, iry - 1), Math.max(4, (irx - 4) * 2), Math.max(2, (iry - 1) * 2));
  }

  function paStrokePixelCircle(ctx, cx, cy, r, col, thicknessPx) {
    var ix = Math.round(cx);
    var iy = Math.round(cy);
    var ir = Math.max(2, Math.round(r));
    var thick = Math.max(2, Math.round(thicknessPx || 2));
    if (window.PixelArt && typeof window.PixelArt.strokePixelCircle === 'function') {
      window.PixelArt.strokePixelCircle(ctx, ix, iy, ir, col, thick);
      return;
    }
    var step = 2;
    var rGrid = Math.max(1, Math.round(ir / step));
    var halfB = Math.floor(thick / 2);
    var x = 0;
    var y = rGrid;
    var d = 1 - rGrid;
    ctx.fillStyle = col;
    while (x <= y) {
      var px = x * step;
      var py = y * step;
      ctx.fillRect(ix + px - halfB, iy + py - halfB, thick, thick);
      ctx.fillRect(ix - px - halfB, iy + py - halfB, thick, thick);
      ctx.fillRect(ix + px - halfB, iy - py - halfB, thick, thick);
      ctx.fillRect(ix - px - halfB, iy - py - halfB, thick, thick);
      if (x !== y) {
        ctx.fillRect(ix + py - halfB, iy + px - halfB, thick, thick);
        ctx.fillRect(ix - py - halfB, iy + px - halfB, thick, thick);
        ctx.fillRect(ix + py - halfB, iy - px - halfB, thick, thick);
        ctx.fillRect(ix - py - halfB, iy - px - halfB, thick, thick);
      }
      x += 1;
      if (d < 0) {
        d += 2 * x + 1;
      } else {
        y -= 1;
        d += 2 * (x - y) + 1;
      }
    }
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
        ctx.fillText(String(text), x + 1, y + 1);
      }
      ctx.fillStyle = color || '#FFFFFF';
      ctx.fillText(String(text), x, y);
      ctx.restore();
    };
  }

  function drawSpriteGrid(ctx, sprite, x, y, pixelScale, overridePalette) {
    var rows = sprite.rows;
    var pal = overridePalette || sprite.palette;
    var ox = Math.round(x);
    var oy = Math.round(y);
    var cellW = Math.max(1, Math.round(pixelScale));
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !ch) continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.round(ox + c * pixelScale),
          Math.round(oy + r * pixelScale),
          cellW,
          cellW
        );
      }
    }
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : v > maxV ? maxV : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'OYUNCU');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen);
  }

  function createVisualRng(seed) {
    var state = (Number(seed) || 1337) >>> 0;
    if (state === 0) state = 2463534242;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createInstance(api) {
    var drawBox = getBoxHelper();
    var drawText = getTextHelper();
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var visRng = createVisualRng((api.seed || 13) * 97 + 13);

    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId != null ? api.localPlayerId : (players[0] ? players[0].id : 'local');
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Player states indexed by player.id
    var states = {};
    var botSlotCount = 0;

    // Wave controller (100% driven by deterministic api.rng())
    var wave = {
      id: 0,
      phase: 'warn', // 'warn' | 'fire' | 'gap'
      timer: 0,
      warnDuration: WARN_DUR_START,
      danger: [false, false, false],
      hasPickup: false,
      pickupLane: -1,
      pickupType: 'diamond',
      pickupPoints: DIAMOND_SCORE,
      resolvedFire: false,
      warnTicked: false
    };
    var lastDangerMask = -1;
    var sameMaskStreak = 0;

    // Local feedback visuals
    var buttonPress = 0;
    var redFlash = 0;
    var greenFlash = 0;
    var gemHudFlash = 0;
    var streakHudFlash = 0;
    var jumpTrails = [];
    var sparks = [];
    var collectRings = [];
    var bgStars = [];

    // Initialize ambient background pixel stars
    for (var sIdx = 0; sIdx < 28; sIdx++) {
      bgStars.push({
        x: Math.floor(visRng() * LOGICAL_W),
        y: Math.floor(visRng() * LOGICAL_H),
        size: visRng() < 0.35 ? 3 : 2,
        speed: 10 + visRng() * 24,
        color: visRng() < 0.5 ? '#2F3D73' : (visRng() < 0.7 ? '#3B285C' : '#1E4A68')
      });
    }

    function getPlayerObj(playerId) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) return players[i];
      }
      return null;
    }

    function getPlayerColor(pl, slotIndex) {
      if (pl && pl.color) return pl.color;
      return SLOT_COLORS[slotIndex % SLOT_COLORS.length];
    }

    function getAvatarId(pl) {
      if (!pl) return 0;
      if (pl.avatarId != null) return pl.avatarId;
      if (pl.avatar != null) return pl.avatar;
      return 0;
    }

    function getBotProfile(diff) {
      if (diff === 'easy') return BOT_PROFILES.easy;
      if (diff === 'hard') return BOT_PROFILES.hard;
      return BOT_PROFILES.normal;
    }

    function createPlayerState(pl, slotIndex) {
      var isLoc = Boolean(pl && (pl.isLocal || pl.id === localId));
      var trackIdx = -1;
      if (!isLoc) {
        trackIdx = botSlotCount % BOT_TRACK_YS.length;
        botSlotCount += 1;
      }
      var initLane = isLoc ? 1 : (slotIndex % LANE_COUNT);
      return {
        id: pl ? pl.id : ('p_' + slotIndex),
        slotIndex: slotIndex,
        isLocal: isLoc,
        isBot: Boolean(pl && pl.isBot),
        difficulty: (pl && pl.difficulty) || 'normal',
        trackIndex: trackIdx,
        lane: initLane,
        prevLane: initLane,
        renderX: LANE_CENTERS[initLane],
        jumpProgress: 1,
        hopBounce: 0,
        score: Number(pl && pl.score) || 0,
        streak: 0,
        gems: 0,
        collectedWaveId: -1,
        hitFlash: 0,
        dodgeFlash: 0,
        scoreFlash: 0,
        scoreFlashColor: '#00FF9D',
        recoil: 0,
        // Bot per-wave planning
        botWaveId: -1,
        botReactTime: 0.3,
        botTargetLane: initLane,
        botActed: false
      };
    }

    function ensureState(playerId) {
      if (states[playerId]) return states[playerId];
      var pl = getPlayerObj(playerId);
      var idx = 0;
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          idx = i;
          break;
        }
      }
      states[playerId] = createPlayerState(pl, idx);
      return states[playerId];
    }

    function getCurrentWarnDuration() {
      // Smoothly scales from 1.25s down to 0.74s by the last 10 seconds
      var rampSpan = Math.max(1, duration - 10);
      var progress = clamp(elapsed / rampSpan, 0, 1);
      return lerp(WARN_DUR_START, WARN_DUR_END, progress);
    }

    function getSpeedMultiplier() {
      var wd = wave.warnDuration || WARN_DUR_START;
      return WARN_DUR_START / wd;
    }

    function spawnSparks(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = visRng() * Math.PI * 2;
        var spd = 45 + visRng() * 145;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.24 + visRng() * 0.24,
          maxLife: 0.48,
          size: visRng() < 0.4 ? 4 : 3,
          color: color
        });
      }
      if (sparks.length > 90) {
        sparks.splice(0, sparks.length - 90);
      }
    }

    function spawnCollectRing(x, y, color) {
      collectRings.push({
        x: x,
        y: y,
        r: 8,
        maxR: 38,
        life: 0.30,
        maxLife: 0.30,
        color: color
      });
    }

    function addScoreAuthoritative(playerId, delta) {
      var st = ensureState(playerId);
      var pl = getPlayerObj(playerId);
      if (isHost) {
        var prevPlScore = pl && typeof pl.score === 'number' ? pl.score : null;
        if (typeof api.addScore === 'function') {
          api.addScore(playerId, delta);
        }
        if (pl && prevPlScore !== null && pl.score !== prevPlScore) {
          st.score = pl.score;
        } else {
          st.score += delta;
        }
      } else {
        // Guest predicts visually and reconciles with pl.score each frame
        st.score += delta;
      }
      st.scoreFlash = 0.35;
      st.scoreFlashColor = delta >= 0 ? '#00FF9D' : '#FF3366';
    }

    function tryCollectPickup(playerId, immediate) {
      if (!wave.hasPickup || wave.phase !== 'warn') return;
      var st = ensureState(playerId);
      if (!st || st.collectedWaveId === wave.id) return;
      if (st.lane !== wave.pickupLane) return;
      if (!immediate && wave.timer < 0.14) return;

      st.collectedWaveId = wave.id;
      st.gems += 1;
      var pts = wave.pickupPoints;
      var isCrystal = wave.pickupType === 'crystal';
      var col = isCrystal ? '#FFE600' : '#00F0FF';

      addScoreAuthoritative(playerId, pts);

      if (st.isLocal) {
        gemHudFlash = 0.42;
        greenFlash = 0.18;
        spawnCollectRing(LANE_CENTERS[st.lane], PICKUP_Y, col);
        spawnSparks(LANE_CENTERS[st.lane], PICKUP_Y, col, 14);
        if (typeof api.burst === 'function') {
          api.burst(LANE_CENTERS[st.lane], PICKUP_Y, col, isCrystal ? 18 : 12);
        }
        if (typeof api.popup === 'function') {
          api.popup(
            LANE_CENTERS[st.lane],
            PICKUP_Y - 12,
            '+' + pts,
            col
          );
        }
        if (api.sfx) {
          if (isCrystal && typeof api.sfx.combo === 'function') {
            api.sfx.combo(Math.max(2, Math.min(8, st.streak + 2)));
          } else if (typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
        }
      } else {
        var botY = BOT_TRACK_YS[clamp(st.trackIndex, 0, BOT_TRACK_YS.length - 1)];
        spawnSparks(LANE_CENTERS[st.lane], botY, col, 5);
      }
    }

    function planBotsForWave() {
      var safeLanes = [];
      var dangerLanes = [];
      for (var l = 0; l < LANE_COUNT; l++) {
        if (wave.danger[l]) dangerLanes.push(l);
        else safeLanes.push(l);
      }

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl || !pl.isBot) continue;
        var st = ensureState(pl.id);
        var prof = getBotProfile(pl.difficulty);

        st.botWaveId = wave.id;
        st.botActed = false;
        st.botReactTime = prof.minReact + rng() * (prof.maxReact - prof.minReact);

        // Keep reaction inside the warning window so bots actively react even in final 10s
        var maxAllowedReact = Math.max(0.12, wave.warnDuration - 0.11);
        if (st.botReactTime > maxAllowedReact) {
          st.botReactTime = maxAllowedReact * (0.78 + rng() * 0.22);
        }

        var makesError = rng() < prof.errRate;
        if (makesError && dangerLanes.length > 0) {
          // Mistake: stay in danger if already there, else jump into a danger lane
          if (wave.danger[st.lane]) {
            st.botTargetLane = st.lane;
          } else {
            st.botTargetLane = dangerLanes[Math.floor(rng() * dangerLanes.length)];
          }
        } else {
          // Correct dodge decision + gem pursuit probability
          var wantGem = wave.hasPickup && wave.pickupLane >= 0 && !wave.danger[wave.pickupLane] && rng() < prof.gemRate;
          if (wantGem) {
            st.botTargetLane = wave.pickupLane;
          } else if (!wave.danger[st.lane]) {
            // Already safe; slight chance to hop to another safe lane for lively movement
            if (safeLanes.length > 1 && rng() < 0.22) {
              var otherSafe = safeLanes[0] === st.lane ? safeLanes[1] : safeLanes[0];
              st.botTargetLane = otherSafe;
            } else {
              st.botTargetLane = st.lane;
            }
          } else {
            st.botTargetLane = safeLanes[Math.floor(rng() * safeLanes.length)];
          }
        }
      }
    }

    function spawnNextWave() {
      wave.id += 1;
      wave.phase = 'warn';
      wave.timer = 0;
      wave.warnDuration = getCurrentWarnDuration();
      wave.resolvedFire = false;
      wave.warnTicked = false;

      // Decide 1 or 2 laser lanes (never 0, never 3)
      var twoLaserChance = elapsed < 8 ? 0.48 : (elapsed < 22 ? 0.65 : 0.76);
      var numDanger = rng() < twoLaserChance ? 2 : 1;

      var danger = [false, false, false];
      var mask = 0;

      // Pick pattern and avoid repeating exact same mask 3 times in a row
      for (var attempt = 0; attempt < 4; attempt++) {
        danger = [false, false, false];
        if (numDanger === 1) {
          var dIdx = Math.floor(rng() * LANE_COUNT);
          danger[dIdx] = true;
        } else {
          var safeIdx = Math.floor(rng() * LANE_COUNT);
          danger[0] = safeIdx !== 0;
          danger[1] = safeIdx !== 1;
          danger[2] = safeIdx !== 2;
        }
        mask = (danger[0] ? 1 : 0) | (danger[1] ? 2 : 0) | (danger[2] ? 4 : 0);
        if (mask !== lastDangerMask || sameMaskStreak < 1) {
          break;
        }
      }

      if (mask === lastDangerMask) {
        sameMaskStreak += 1;
      } else {
        lastDangerMask = mask;
        sameMaskStreak = 0;
      }

      wave.danger = danger;

      // Collect safe lanes
      var safeLanes = [];
      for (var l = 0; l < LANE_COUNT; l++) {
        if (!danger[l]) safeLanes.push(l);
      }

      // Spawn Diamond (+15) or Super Crystal (+25) frequently in a safe lane
      wave.hasPickup = rng() < 0.82 && safeLanes.length > 0;
      if (wave.hasPickup) {
        wave.pickupLane = safeLanes[Math.floor(rng() * safeLanes.length)];
        var isCrystal = rng() < 0.30;
        wave.pickupType = isCrystal ? 'crystal' : 'diamond';
        wave.pickupPoints = isCrystal ? CRYSTAL_SCORE : DIAMOND_SCORE;
      } else {
        wave.pickupLane = -1;
        wave.pickupType = 'diamond';
        wave.pickupPoints = DIAMOND_SCORE;
      }

      planBotsForWave();
    }

    function movePlayerToLane(playerId, targetLane, isLocalActor) {
      var lane = clamp(Math.floor(targetLane), 0, LANE_COUNT - 1);
      var st = ensureState(playerId);
      if (!st) return;

      var prevX = st.renderX;
      var changed = lane !== st.lane;

      if (changed) {
        // Leave neon afterimage trails behind jump path
        var pl = getPlayerObj(playerId);
        var pCol = getPlayerColor(pl, st.slotIndex);
        var trailY = st.isLocal ? LOCAL_Y : BOT_TRACK_YS[clamp(st.trackIndex, 0, BOT_TRACK_YS.length - 1)];
        var ghostCount = st.isLocal ? 3 : 2;
        for (var g = 0; g < ghostCount; g++) {
          var frac = g / ghostCount;
          jumpTrails.push({
            x: lerp(prevX, LANE_CENTERS[lane], frac * 0.72),
            y: trailY - Math.sin(frac * Math.PI) * (st.isLocal ? 16 : 9),
            size: st.isLocal ? 34 : 20,
            life: 0.16 + g * 0.04,
            maxLife: 0.24,
            color: pCol
          });
        }
        if (jumpTrails.length > 40) {
          jumpTrails.splice(0, jumpTrails.length - 40);
        }

        st.prevLane = st.lane;
        st.lane = lane;
        st.jumpProgress = 0;
        st.hopBounce = 1;

        if (isLocalActor) {
          spawnSparks(LANE_CENTERS[lane], LOCAL_Y + 14, '#00F0FF', 6);
          if (api.sfx && typeof api.sfx.tap === 'function') {
            api.sfx.tap();
          }
        }
      } else {
        // Subtle hop-in-place feedback when already safe
        st.hopBounce = 0.65;
        if (isLocalActor && api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
      }

      // Check immediate collectible pickup on landing
      tryCollectPickup(playerId, true);
    }

    function findNextSafeLane(currentLane) {
      var cand1 = (currentLane + 1) % LANE_COUNT;
      var cand2 = (currentLane + 2) % LANE_COUNT;
      var candidates = [cand1, cand2];

      // Prefer a safe lane that currently holds an uncollected gem
      var localSt = ensureState(localId);
      if (wave.hasPickup && localSt && localSt.collectedWaveId !== wave.id) {
        for (var i = 0; i < candidates.length; i++) {
          if (!wave.danger[candidates[i]] && candidates[i] === wave.pickupLane) {
            return candidates[i];
          }
        }
      }

      // Otherwise first available safe lane
      for (var j = 0; j < candidates.length; j++) {
        if (!wave.danger[candidates[j]]) {
          return candidates[j];
        }
      }

      // Current lane is the only safe lane right now: stay safe
      return currentLane;
    }

    function performLocalJump(targetLane) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      var lane = clamp(Math.floor(targetLane), 0, LANE_COUNT - 1);
      movePlayerToLane(localId, lane, true);
      if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'jump', lane: lane });
      }
    }

    function resolveLaserFire() {
      wave.resolvedFire = true;

      for (var l = 0; l < LANE_COUNT; l++) {
        if (wave.danger[l]) {
          spawnSparks(LANE_CENTERS[l], EMITTER_Y + EMITTER_H + 4, '#FF3366', 6);
          spawnSparks(LANE_CENTERS[l], ARENA_Y + ARENA_H - 14, '#FFFFFF', 8);
        }
      }

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl) continue;
        var st = ensureState(pl.id);
        var inDanger = Boolean(wave.danger[st.lane]);

        if (inDanger) {
          st.streak = 0;
          st.hitFlash = 0.52;
          st.recoil = 1.0;
          addScoreAuthoritative(pl.id, LASER_PENALTY);

          if (st.isLocal) {
            redFlash = 0.45;
            if (typeof api.shake === 'function') {
              api.shake(8);
            }
            if (typeof api.burst === 'function') {
              api.burst(LANE_CENTERS[st.lane], LOCAL_Y, '#FF3366', 18);
            }
            if (typeof api.popup === 'function') {
              api.popup(LANE_CENTERS[st.lane], LOCAL_Y - 26, '-12!', '#FF3366');
            }
            if (api.sfx && typeof api.sfx.bad === 'function') {
              api.sfx.bad();
            }
          } else {
            var bY = BOT_TRACK_YS[clamp(st.trackIndex, 0, BOT_TRACK_YS.length - 1)];
            spawnSparks(LANE_CENTERS[st.lane], bY, '#FF3366', 6);
          }
        } else {
          st.streak += 1;
          var streakBonus = STREAK_BONUS_STEP * Math.min(st.streak, STREAK_BONUS_CAP);
          var dodgeGain = DODGE_BASE_SCORE + streakBonus;
          st.dodgeFlash = 0.36;
          addScoreAuthoritative(pl.id, dodgeGain);

          if (st.isLocal) {
            streakHudFlash = 0.34;
            greenFlash = 0.14;
            var popCol = st.streak >= 3 ? '#FFE600' : '#00FF9D';
            if (typeof api.burst === 'function') {
              api.burst(LANE_CENTERS[st.lane], LOCAL_Y, popCol, st.streak >= 3 ? 12 : 8);
            }
            if (typeof api.popup === 'function') {
              var lbl = '+' + dodgeGain + (st.streak >= 2 ? ' x' + st.streak : '');
              api.popup(LANE_CENTERS[st.lane], LOCAL_Y - 24, lbl, popCol);
            }
            if (api.sfx) {
              if (st.streak >= 2 && typeof api.sfx.combo === 'function') {
                api.sfx.combo(Math.min(st.streak, 8));
              } else if (typeof api.sfx.good === 'function') {
                api.sfx.good();
              }
            }
          } else {
            var bSafeY = BOT_TRACK_YS[clamp(st.trackIndex, 0, BOT_TRACK_YS.length - 1)];
            spawnSparks(LANE_CENTERS[st.lane], bSafeY, '#00FF9D', 4);
          }
        }
      }
    }

    // ==================== LIFECYCLE ====================

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      states = {};
      botSlotCount = 0;
      jumpTrails = [];
      sparks = [];
      collectRings = [];
      buttonPress = 0;
      redFlash = 0;
      greenFlash = 0;
      gemHudFlash = 0;
      streakHudFlash = 0;
      lastDangerMask = -1;
      sameMaskStreak = 0;
      wave.id = 0;

      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }

      spawnNextWave();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient stars drift
      for (var s = 0; s < bgStars.length; s++) {
        var stBg = bgStars[s];
        stBg.y += stBg.speed * safeDt;
        if (stBg.y > LOGICAL_H + 4) {
          stBg.y = -4;
          stBg.x = Math.floor(visRng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = Math.max(0, timeLeft);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay UI flashes & button spring
      if (buttonPress > 0) buttonPress = Math.max(0, buttonPress - safeDt * 6.5);
      if (redFlash > 0) redFlash = Math.max(0, redFlash - safeDt * 1.45);
      if (greenFlash > 0) greenFlash = Math.max(0, greenFlash - safeDt * 1.8);
      if (gemHudFlash > 0) gemHudFlash = Math.max(0, gemHudFlash - safeDt * 1.8);
      if (streakHudFlash > 0) streakHudFlash = Math.max(0, streakHudFlash - safeDt * 1.8);

      // Update trails
      for (var t = jumpTrails.length - 1; t >= 0; t--) {
        jumpTrails[t].life -= safeDt;
        if (jumpTrails[t].life <= 0) jumpTrails.splice(t, 1);
      }

      // Update sparks
      for (var k = sparks.length - 1; k >= 0; k--) {
        var sp = sparks[k];
        sp.life -= safeDt;
        sp.x += sp.vx * safeDt;
        sp.y += sp.vy * safeDt;
        sp.vy += 260 * safeDt;
        if (sp.life <= 0) sparks.splice(k, 1);
      }

      // Update collectible rings
      for (var c = collectRings.length - 1; c >= 0; c--) {
        var cr = collectRings[c];
        cr.life -= safeDt;
        var prog = 1 - clamp(cr.life / cr.maxLife, 0, 1);
        cr.r = lerp(8, cr.maxR, prog);
        if (cr.life <= 0) collectRings.splice(c, 1);
      }

      // Update per-player interpolation, bot AI & guest score sync
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl) continue;
        var st = ensureState(pl.id);

        if (!isHost && typeof pl.score === 'number') {
          st.score = pl.score;
        }

        if (st.jumpProgress < 1) {
          st.jumpProgress = Math.min(1, st.jumpProgress + safeDt * 8.5);
          var ease = 1 - Math.pow(1 - st.jumpProgress, 3);
          st.renderX = lerp(LANE_CENTERS[st.prevLane], LANE_CENTERS[st.lane], ease);
        } else {
          st.renderX = LANE_CENTERS[st.lane];
        }

        if (st.hopBounce > 0) st.hopBounce = Math.max(0, st.hopBounce - safeDt * 5.2);
        if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - safeDt * 1.4);
        if (st.dodgeFlash > 0) st.dodgeFlash = Math.max(0, st.dodgeFlash - safeDt * 1.6);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt * 1.6);
        if (st.recoil > 0) st.recoil = Math.max(0, st.recoil - safeDt * 4.5);

        // Execute bot jump when reaction timer expires during warning phase
        if (
          pl.isBot &&
          currentTimeLeft > 0 &&
          wave.phase === 'warn' &&
          st.botWaveId === wave.id &&
          !st.botActed &&
          wave.timer >= st.botReactTime
        ) {
          st.botActed = true;
          if (st.botTargetLane !== st.lane) {
            movePlayerToLane(pl.id, st.botTargetLane, false);
          }
        }

        // Standing collectible pickup check (after brief visual spawn beat)
        if (currentTimeLeft > 0 && wave.phase === 'warn' && wave.hasPickup) {
          tryCollectPickup(pl.id, false);
        }
      }

      if (currentTimeLeft <= 0) return;

      // Advance wave state machine
      wave.timer += safeDt;

      if (wave.phase === 'warn') {
        var chargeRatio = clamp(wave.timer / wave.warnDuration, 0, 1);
        if (!wave.warnTicked && chargeRatio >= 0.72) {
          wave.warnTicked = true;
          var locSt = ensureState(localId);
          if (locSt && wave.danger[locSt.lane] && api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
        }
        if (wave.timer >= wave.warnDuration) {
          wave.phase = 'fire';
          wave.timer = 0;
          resolveLaserFire();
        }
      } else if (wave.phase === 'fire') {
        if (wave.timer >= FIRE_DURATION) {
          wave.phase = 'gap';
          wave.timer = 0;
        }
      } else if (wave.phase === 'gap') {
        if (wave.timer >= POST_FIRE_GAP) {
          spawnNextWave();
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;

      // Zero dead-zone touch region: x:[10..350], y:[80..508]
      if (x < 10 || x > 350 || y < 80 || y > 508) return;

      var localSt = ensureState(localId);
      if (!localSt) return;

      if (y <= 412) {
        // Direct Arena lane tap (y: 80..412)
        var tappedLane = x < 125 ? 0 : (x < 235 ? 1 : 2);
        if (tappedLane === localSt.lane) {
          // Already in this lane -> auto-jump to next safe lane!
          var safeTarget = findNextSafeLane(localSt.lane);
          performLocalJump(safeTarget);
        } else {
          performLocalJump(tappedLane);
        }
      } else {
        // Giant thumb button (y: 413..508 covering visual button y: 418..504)
        buttonPress = 1.0;
        var nextLane = (localSt.lane + 1) % LANE_COUNT;
        performLocalJump(nextLane);
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!action || action.type !== 'jump') return;
      if (!playerId || playerId === localId) return;
      var lane = Number(action.lane);
      if (isNaN(lane)) return;
      movePlayerToLane(playerId, lane, false);
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      var localSt = ensureState(localId);
      if (!localSt) return;

      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        performLocalJump(Math.max(0, localSt.lane - 1));
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        performLocalJump(Math.min(LANE_COUNT - 1, localSt.lane + 1));
      } else if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        buttonPress = 1.0;
        performLocalJump((localSt.lane + 1) % LANE_COUNT);
      } else if (key === '1' || key === '2' || key === '3') {
        var direct = parseInt(key, 10) - 1;
        if (direct === localSt.lane) {
          performLocalJump(findNextSafeLane(localSt.lane));
        } else {
          performLocalJump(direct);
        }
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx) {
      // 4x4 Bayer dithered vertical backdrop (zero linear gradients)
      paFillDitherBand(ctx, 0, 0, LOGICAL_W, 220, '#121024', '#1B1936');
      ctx.fillStyle = '#1B1936';
      ctx.fillRect(0, 220, LOGICAL_W, 200);
      paFillDitherBand(ctx, 0, 420, LOGICAL_W, LOGICAL_H - 420, '#1B1936', '#121024');

      // Subtle tiled 32-bit pixel grid texture
      ctx.save();
      ctx.globalAlpha = 0.22;
      paFillTileTexture(ctx, 0, 0, LOGICAL_W, LOGICAL_H, 'grid');
      ctx.restore();

      // Drifting pixel stars
      for (var i = 0; i < bgStars.length; i++) {
        var stBg = bgStars[i];
        ctx.fillStyle = stBg.color;
        ctx.fillRect(Math.round(stBg.x), Math.round(stBg.y), stBg.size, stBg.size);
      }
    }

    function renderTopBand(ctx, localSt) {
      var isFiring = wave.phase === 'fire';
      var borderCol = redFlash > 0.1
        ? '#FF3366'
        : isFiring
          ? '#FF6699'
          : '#FF3366';

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#161933', borderCol, '#080914');

      // 3 crisp HUD sub-boxes inside TOP (x:18..342, y:16..66)
      var streakVal = localSt ? localSt.streak : 0;
      var gemsVal = localSt ? localSt.gems : 0;
      var spd = getSpeedMultiplier();

      // 1) Streak Box (x:18..126, w:108)
      var streakBorder = streakHudFlash > 0 ? '#FFE600' : (streakVal >= 3 ? '#FFE600' : '#2E3766');
      drawBox(ctx, 18, 16, 108, 50, '#101329', streakBorder, null);
      drawText(ctx, 'KA\u00c7I\u015e SER\u0130S\u0130', 72, 26, 7.5, '#9AA6D1', 'center', '#090A14');
      var streakCol = streakVal >= 3 ? '#FFE600' : (streakVal >= 1 ? '#00FF9D' : '#E6ECFF');
      drawText(ctx, 'SER\u0130 x' + streakVal, 72, 43, 12.5, streakCol, 'center', '#090A14');

      // 5 bonus tier pips inside streak box
      var filledPips = Math.min(streakVal, STREAK_BONUS_CAP);
      for (var p = 0; p < 5; p++) {
        var px = 34 + p * 16;
        ctx.fillStyle = p < filledPips ? (streakVal >= 3 ? '#FFE600' : '#00FF9D') : '#23294A';
        ctx.fillRect(px, 56, 12, 4);
      }

      // 2) Diamonds Box (x:132..228, w:96)
      var gemBorder = gemHudFlash > 0 ? '#FFE600' : '#2E3766';
      drawBox(ctx, 132, 16, 96, 50, '#101329', gemBorder, null);
      drawText(ctx, 'ELMAS', 180, 26, 7.5, '#9AA6D1', 'center', '#090A14');
      drawSpriteGrid(ctx, SPRITE_DIAMOND, 148, 37, 1.8);
      drawText(
        ctx,
        String(gemsVal),
        192,
        46,
        15,
        gemHudFlash > 0 ? '#FFE600' : '#00F0FF',
        'center',
        '#090A14'
      );

      // 3) Wave Speed Box (x:234..342, w:108)
      var spdCol = spd >= 1.5 ? '#FF3366' : (spd >= 1.25 ? '#FFE600' : '#00FF9D');
      var spdBorder = spd >= 1.5 ? '#FF3366' : '#2E3766';
      drawBox(ctx, 234, 16, 108, 50, '#101329', spdBorder, null);
      drawText(ctx, 'DALGA HIZI', 288, 26, 7.5, '#9AA6D1', 'center', '#090A14');
      drawText(ctx, 'HIZ x' + spd.toFixed(1), 288, 43, 12.5, spdCol, 'center', '#090A14');

      // Speed meter fill bar
      var spdRatio = clamp((spd - 1.0) / 0.72, 0.08, 1);
      ctx.fillStyle = '#23294A';
      ctx.fillRect(246, 56, 84, 4);
      ctx.fillStyle = spdCol;
      ctx.fillRect(246, 56, Math.round(84 * spdRatio), 4);
    }

    function renderLane(ctx, laneIdx, localSt) {
      var lx = LANE_XS[laneIdx];
      var cx = LANE_CENTERS[laneIdx];
      var isDanger = Boolean(wave.danger[laneIdx]);
      var isWarn = wave.phase === 'warn' && isDanger;
      var isFire = wave.phase === 'fire' && isDanger;
      var isLocalLane = Boolean(localSt && localSt.lane === laneIdx);
      var chargeRatio = wave.phase === 'warn'
        ? clamp(wave.timer / Math.max(0.01, wave.warnDuration), 0, 1)
        : (isFire ? 1 : 0);

      // Lane container colors
      var pulseFast = 0.5 + 0.5 * Math.sin(animTime * (12 + chargeRatio * 20));
      var laneFill = '#13162D';
      var laneBorder = isLocalLane ? '#00F0FF' : '#28325E';

      if (isWarn) {
        laneFill = chargeRatio > 0.72 && pulseFast > 0.5 ? '#3C1226' : '#281122';
        laneBorder = pulseFast > 0.5 ? '#FFE600' : '#FF3366';
      } else if (isFire) {
        laneFill = '#4B102D';
        laneBorder = '#FFFFFF';
      } else if (isLocalLane && localSt.dodgeFlash > 0) {
        laneFill = '#122E30';
        laneBorder = '#00FF9D';
      }

      drawBox(ctx, lx, ARENA_Y, LANE_W, ARENA_H, laneFill, laneBorder, '#080914');

      // Subtle vertical neon center guide inside lane
      ctx.fillStyle = isWarn
        ? 'rgba(255, 51, 102, 0.14)'
        : 'rgba(0, 240, 255, 0.06)';
      ctx.fillRect(cx - 1, ARENA_Y + 30, 2, ARENA_H - 52);

      // Horizontal floor grid ticks inside lane
      ctx.fillStyle = isWarn
        ? 'rgba(255, 230, 0, 0.08)'
        : 'rgba(130, 150, 230, 0.06)';
      for (var gy = ARENA_Y + 46; gy < ARENA_Y + ARENA_H - 24; gy += 28) {
        ctx.fillRect(lx + 6, gy, LANE_W - 12, 2);
      }

      // Scrolling hazard stripes during laser warning
      if (isWarn) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(lx + 3, ARENA_Y + 28, LANE_W - 6, ARENA_H - 48);
        ctx.clip();
        var scrollOff = Math.floor((animTime * 90) % 24);
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (0.09 + chargeRatio * 0.12).toFixed(3) + ')';
        for (var sy = ARENA_Y + 12 + scrollOff; sy < ARENA_Y + ARENA_H; sy += 24) {
          ctx.fillRect(lx + 4, sy, LANE_W - 8, 8);
        }
        ctx.restore();

        // Targeting laser sightline (dashed beam preview)
        var dashColor = chargeRatio > 0.72 ? '#FFFFFF' : '#FFE600';
        ctx.fillStyle = dashColor;
        var dashShift = Math.floor((animTime * 110) % 16);
        for (var dy = ARENA_Y + 68 + dashShift; dy < ARENA_Y + ARENA_H - 22; dy += 16) {
          ctx.fillRect(cx - 1, dy, 2, 8);
        }
      }

      // Top Laser Emitter Cannon (y: 84..110) with metal tile texture
      ctx.fillStyle = '#121024';
      ctx.fillRect(lx + 8, EMITTER_Y + 2, LANE_W - 16, EMITTER_H);
      paFillTileTexture(ctx, lx + 10, EMITTER_Y + 4, LANE_W - 20, EMITTER_H - 6, 'metal');
      ctx.fillStyle = '#4B5794';
      ctx.fillRect(lx + 12, EMITTER_Y + 5, LANE_W - 24, 4);

      // Emitter muzzle lens
      var lensCol = isFire ? '#FFFFFF' : (isWarn ? (pulseFast > 0.5 ? '#FFE600' : '#FF3366') : '#00F0FF');
      ctx.fillStyle = '#090A14';
      ctx.fillRect(cx - 18, EMITTER_Y + EMITTER_H - 6, 36, 9);
      ctx.fillStyle = lensCol;
      ctx.fillRect(cx - 15, EMITTER_Y + EMITTER_H - 4, 30, 5);

      // Lane number badge on emitter
      drawText(ctx, '\u015e' + (laneIdx + 1), lx + 21, EMITTER_Y + 14, 8.5, '#C8D4FF', 'center', '#090A14');
      // Status LED on emitter right
      ctx.fillStyle = isDanger ? '#FF3366' : '#00FF9D';
      ctx.fillRect(lx + LANE_W - 22, EMITTER_Y + 11, 8, 6);

      // Warning Header & Charge Bar (y: 114..144) — cleanly above bots (y: 160..216)
      if (isWarn) {
        drawSpriteGrid(ctx, SPRITE_WARN, lx + 10, 114, 1.5);
        drawText(
          ctx,
          chargeRatio > 0.72 ? 'LAZER!' : 'UYARI',
          cx + 9,
          122,
          9.5,
          pulseFast > 0.5 ? '#FFE600' : '#FF6688',
          'center',
          '#090A14'
        );

        // Charge bar frame & fill
        var barX = lx + 9;
        var barY = 133;
        var barW = LANE_W - 18;
        var barH = 9;
        ctx.fillStyle = '#090A14';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = '#24142B';
        ctx.fillRect(barX + 1, barY + 1, barW - 2, barH - 2);
        var fillW = Math.round((barW - 2) * chargeRatio);
        ctx.fillStyle = chargeRatio > 0.72 ? '#FF3366' : (chargeRatio > 0.4 ? '#FF9933' : '#FFE600');
        ctx.fillRect(barX + 1, barY + 1, fillW, barH - 2);
        if (fillW > 3) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(barX + fillW - 2, barY + 1, 3, barH - 2);
        }
      } else if (!isFire) {
        // Subtle calm safe-lane tag at top
        drawText(ctx, 'G\u00dcVENL\u0130', cx, 124, 8, 'rgba(0, 255, 157, 0.55)', 'center', null);
      }

      // Bottom Laser Receiver Pad (y: 386..406)
      ctx.fillStyle = '#090A14';
      ctx.fillRect(lx + 10, ARENA_Y + ARENA_H - 22, LANE_W - 20, 16);
      ctx.fillStyle = '#23284A';
      ctx.fillRect(lx + 12, ARENA_Y + ARENA_H - 20, LANE_W - 24, 12);
      ctx.fillStyle = isFire ? '#FFFFFF' : (isWarn ? '#FF3366' : (isLocalLane ? '#00F0FF' : '#354173'));
      ctx.fillRect(cx - 18, ARENA_Y + ARENA_H - 18, 36, 4);

      // Collectible Gem / Super Crystal in this lane (if active & not yet collected by local player)
      var showPickup = wave.hasPickup &&
        wave.pickupLane === laneIdx &&
        wave.phase === 'warn' &&
        (!localSt || localSt.collectedWaveId !== wave.id);

      if (showPickup) {
        var bob = Math.round(Math.sin(animTime * 7.5) * 4);
        var py = Math.round(PICKUP_Y + bob);
        var isCrystal = wave.pickupType === 'crystal';
        var ringSize = 20 + Math.round(Math.sin(animTime * 9) * 3);

        paFillDitherRadial(ctx, cx, py, ringSize + 4, isCrystal ? '#FFE600' : '#00F0FF', 0.42);

        if (isCrystal) {
          drawSpriteGrid(ctx, SPRITE_CRYSTAL, cx - 15, py - 15, 2.75);
          drawText(ctx, '+25', cx, py + 23, 10, '#FFE600', 'center', '#121024');
        } else {
          drawSpriteGrid(ctx, SPRITE_DIAMOND, cx - 14, py - 14, 2.8);
          drawText(ctx, '+15', cx, py + 22, 10, '#00F0FF', 'center', '#121024');
        }
      }

      // Firing Laser Beam (0.24s blazing magenta/white beam!)
      if (isFire) {
        var fireProgress = clamp(wave.timer / FIRE_DURATION, 0, 1);
        var beamScale = fireProgress < 0.15 ? 1.15 : (1.0 - fireProgress * 0.25);
        var outerW = Math.round(60 * beamScale);
        var midW = Math.round(34 * beamScale);
        var coreW = Math.round(14 * beamScale);
        var beamTop = EMITTER_Y + EMITTER_H - 2;
        var beamH = (ARENA_Y + ARENA_H - 18) - beamTop;

        ctx.fillStyle = 'rgba(255, 51, 102, 0.42)';
        ctx.fillRect(cx - Math.floor(outerW / 2) - 6, beamTop, outerW + 12, beamH);

        ctx.fillStyle = '#FF3366';
        ctx.fillRect(cx - Math.floor(outerW / 2), beamTop, outerW, beamH);

        ctx.fillStyle = '#FF77B7';
        ctx.fillRect(cx - Math.floor(midW / 2), beamTop, midW, beamH);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - Math.floor(coreW / 2), beamTop, coreW, beamH);

        // Crackling horizontal energy bands inside beam
        ctx.fillStyle = '#FFE600';
        for (var band = 0; band < 5; band++) {
          var by = beamTop + 14 + Math.floor(((animTime * 420 + band * 58) % (beamH - 24)));
          ctx.fillRect(cx - Math.floor(outerW / 2) - 4, by, outerW + 8, 3);
        }

        // Impact flash at receiver
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 26, ARENA_Y + ARENA_H - 24, 52, 8);
      }
    }

    function renderArenaPlayers(ctx, localSt) {
      // Horizontal neon rail track for local player across all 3 lanes
      ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
      ctx.fillRect(ARENA_X + 12, LOCAL_Y + 20, ARENA_W - 24, 4);
      for (var ln = 0; ln < LANE_COUNT; ln++) {
        var padCol = localSt && localSt.lane === ln ? '#00F0FF' : '#2C3768';
        ctx.fillStyle = padCol;
        ctx.fillRect(LANE_CENTERS[ln] - 22, LOCAL_Y + 18, 44, 7);
      }

      // Render jump afterimage trails
      for (var t = 0; t < jumpTrails.length; t++) {
        var tr = jumpTrails[t];
        var alpha = clamp(tr.life / tr.maxLife, 0, 1) * 0.45;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = tr.color;
        ctx.fillRect(
          Math.round(tr.x - tr.size / 2),
          Math.round(tr.y - tr.size / 2),
          tr.size,
          tr.size
        );
        ctx.restore();
      }

      // Render 3 Bot / Remote mini avatars in upper-middle band (y: 160, 188, 216)
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl) continue;
        var st = ensureState(pl.id);
        if (st.isLocal) continue;

        var trackY = BOT_TRACK_YS[clamp(st.trackIndex, 0, BOT_TRACK_YS.length - 1)];
        var hopLift = Math.sin(clamp(st.hopBounce, 0, 1) * Math.PI) * 9;
        var recoilX = st.recoil > 0 ? Math.sin(animTime * 60) * 4 * st.recoil : 0;
        var bx = Math.round(st.renderX + recoilX);
        var by = Math.round(trackY - hopLift);
        var pCol = getPlayerColor(pl, st.slotIndex);
        var miniSize = 22;

        // Stepped deep purple-navy contact shadow on bot track
        paDrawContactShadow(ctx, bx, trackY + 12, 11, 3);

        // Colored frame + mini avatar
        var frameCol = st.hitFlash > 0 ? '#FF3366' : (st.dodgeFlash > 0 ? '#00FF9D' : pCol);
        ctx.fillStyle = '#090A14';
        ctx.fillRect(bx - 13, by - 13, miniSize + 4, miniSize + 4);
        ctx.fillStyle = frameCol;
        ctx.fillRect(bx - 12, by - 12, miniSize + 2, miniSize + 2);

        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, getAvatarId(pl), bx - 11, by - 11, miniSize);
        }

        // Compact full name tag centered cleanly below bot avatar inside lane
        drawText(
          ctx,
          truncateName(pl.name, 6),
          bx,
          by + 18,
          7,
          st.hitFlash > 0 ? '#FF3366' : '#DCE4FF',
          'center',
          '#090A14'
        );
      }

      // Render Local Player hero avatar at y ≈ 332
      if (localSt) {
        var locPl = getPlayerObj(localId);
        var locColor = getPlayerColor(locPl, localSt.slotIndex);
        var arcLift = Math.sin(clamp(localSt.hopBounce, 0, 1) * Math.PI) * 18;
        var shakeX = localSt.recoil > 0 ? Math.sin(animTime * 65) * 6 * localSt.recoil : 0;
        var lx = Math.round(localSt.renderX + shakeX);
        var ly = Math.round(LOCAL_Y - arcLift);
        var avSize = 38;

        // Stepped contact shadow shrinking with jump height
        var shadW = Math.round(34 - arcLift * 0.55);
        paDrawContactShadow(ctx, lx, LOCAL_Y + 22, Math.max(8, Math.round(shadW / 2)), 4);

        // Streak Bayer dither aura glow behind local player when streak >= 3
        if (localSt.streak >= 3) {
          var auraPulse = 2 + Math.round(Math.sin(animTime * 10) * 2);
          paFillDitherRadial(ctx, lx, ly, 26 + auraPulse, '#FFE600', 0.40);
        }

        // Avatar pixel border
        var borderCol = localSt.hitFlash > 0
          ? '#FF3366'
          : (localSt.streak >= 3 ? '#FFE600' : (localSt.dodgeFlash > 0 ? '#00FF9D' : locColor));
        ctx.fillStyle = '#090A14';
        ctx.fillRect(lx - 22, ly - 22, avSize + 6, avSize + 6);
        ctx.fillStyle = borderCol;
        ctx.fillRect(lx - 21, ly - 21, avSize + 4, avSize + 4);
        ctx.fillStyle = '#121428';
        ctx.fillRect(lx - 19, ly - 19, avSize, avSize);

        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, getAvatarId(locPl), lx - 19, ly - 19, avSize);
        }

        // Local danger prompt directly above avatar if standing in warning lane
        if (wave.phase === 'warn' && wave.danger[localSt.lane]) {
          var blink = Math.sin(animTime * 24) > 0;
          drawText(
            ctx,
            'KA\u00c7!',
            lx,
            ly - 30,
            10.5,
            blink ? '#FFE600' : '#FF3366',
            'center',
            '#090A14'
          );
        }

        // Local badge pill beneath feet
        ctx.fillStyle = '#090A14';
        ctx.fillRect(lx - 18, LOCAL_Y + 26, 36, 13);
        ctx.fillStyle = borderCol;
        ctx.fillRect(lx - 17, LOCAL_Y + 27, 34, 11);
        drawText(ctx, 'SEN', lx, LOCAL_Y + 32.5, 8, '#090A14', 'center', null);
      }

      // Render collectible pixel rings & sparks on top of arena
      for (var c = 0; c < collectRings.length; c++) {
        var cr = collectRings[c];
        ctx.save();
        ctx.globalAlpha = clamp(cr.life / cr.maxLife, 0, 1);
        paStrokePixelCircle(ctx, Math.round(cr.x), Math.round(cr.y), Math.round(cr.r), cr.color, 4);
        ctx.restore();
      }

      for (var k = 0; k < sparks.length; k++) {
        var sp = sparks[k];
        ctx.save();
        ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }
    }

    function renderJumpButton(ctx, localSt) {
      var inDanger = Boolean(localSt && wave.phase === 'warn' && wave.danger[localSt.lane]);
      var pulse = 0.5 + 0.5 * Math.sin(animTime * (inDanger ? 18 : 6));
      var pressOffset = Math.round(buttonPress * 7);
      var lipH = Math.max(4, 11 - pressOffset);

      // Outer dark arcade bezel
      drawBox(
        ctx,
        BTN_X - 2,
        BTN_Y - 2,
        BTN_W + 4,
        BTN_H + 4,
        '#090A15',
        inDanger ? (pulse > 0.5 ? '#FFE600' : '#FF3366') : '#344075',
        '#05060C'
      );

      // 3D bottom extruded lip
      ctx.fillStyle = '#090A14';
      ctx.fillRect(BTN_X, BTN_Y + BTN_H - lipH - 1, BTN_W, lipH + 1);
      ctx.fillStyle = inDanger ? '#9E1438' : '#1E5B73';
      ctx.fillRect(BTN_X + 3, BTN_Y + BTN_H - lipH, BTN_W - 6, lipH - 2);

      // Movable top face
      var faceY = BTN_Y + pressOffset;
      var faceH = BTN_H - lipH;
      var faceBorder = inDanger
        ? (pulse > 0.5 ? '#FFE600' : '#FF3366')
        : '#00F0FF';
      var faceFill = inDanger
        ? '#3B142C'
        : '#1A2447';

      ctx.fillStyle = faceBorder;
      ctx.fillRect(BTN_X, faceY, BTN_W, faceH);
      ctx.fillStyle = faceFill;
      ctx.fillRect(BTN_X + 4, faceY + 4, BTN_W - 8, faceH - 8);

      // Top & bottom inner neon shine
      ctx.fillStyle = inDanger ? 'rgba(255, 230, 0, 0.22)' : 'rgba(0, 240, 255, 0.18)';
      ctx.fillRect(BTN_X + 8, faceY + 7, BTN_W - 16, 4);
      ctx.fillStyle = 'rgba(18, 16, 36, 0.35)';
      ctx.fillRect(BTN_X + 8, faceY + faceH - 11, BTN_W - 16, 4);

      // Pixel lightning bolts on left and right edges
      drawSpriteGrid(ctx, SPRITE_BOLT, BTN_X + 14, faceY + Math.floor(faceH / 2) - 11, 2.0);
      drawSpriteGrid(ctx, SPRITE_BOLT, BTN_X + BTN_W - 30, faceY + Math.floor(faceH / 2) - 11, 2.0);

      // Main bold action label
      drawText(
        ctx,
        '\u26a1 G\u00dcVENL\u0130 \u015eER\u0130DE SI\u00c7RA!',
        BTN_X + BTN_W / 2,
        faceY + Math.floor(faceH * 0.42),
        12.5,
        inDanger ? '#FFE600' : '#FFFFFF',
        'center',
        '#090A14'
      );

      // Next lane indicator + dual-mode control hint
      var curL = localSt ? localSt.lane : 1;
      var nextL = (curL + 1) % LANE_COUNT;
      var hintText = '\u015eER\u0130T ' + (curL + 1) + ' \u2192 ' + (nextL + 1) + '  \u00b7  YA DA \u015eER\u0130DE DOKUN';
      drawText(
        ctx,
        hintText,
        BTN_X + BTN_W / 2,
        faceY + Math.floor(faceH * 0.74),
        8.5,
        inDanger ? '#FFB8CC' : '#9CEEFF',
        'center',
        '#090A14'
      );
    }

    function renderBottomCards(ctx) {
      // Compute live rankings
      var scores = [];
      for (var s = 0; s < players.length; s++) {
        var plS = players[s];
        var stS = states[plS.id];
        scores.push({ id: plS.id, score: stS ? stS.score : (Number(plS.score) || 0) });
      }
      scores.sort(function (a, b) { return b.score - a.score; });

      var rankMap = {};
      for (var r = 0; r < scores.length; r++) {
        if (r > 0 && scores[r].score === scores[r - 1].score) {
          rankMap[scores[r].id] = rankMap[scores[r - 1].id];
        } else {
          rankMap[scores[r].id] = r + 1;
        }
      }

      var count = Math.min(4, players.length);
      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        var cx = CARD_START_X + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var midX = cx + CARD_W / 2;
        var pColor = getPlayerColor(pl, i);
        var rank = rankMap[pl.id] || (i + 1);
        var isLocal = Boolean(st && st.isLocal);

        var cardBorder = st && st.hitFlash > 0.1
          ? '#FF3366'
          : isLocal
            ? '#FFE600'
            : (rank === 1 ? '#00FF9D' : '#2C345E');
        var cardFill = isLocal ? '#1E2242' : '#151831';

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#080914');

        // Top neon accent strip
        ctx.fillStyle = pColor;
        ctx.fillRect(cx + 2, cy + 2, CARD_W - 4, 3);

        // Top row: rank (#1 crown cleanly spaced) + role/difficulty tag
        if (rank === 1) {
          drawSpriteGrid(ctx, SPRITE_CROWN, cx + 6, cy + 7, 1.3);
          drawText(ctx, '#1', cx + 22, cy + 12, 8, '#FFE600', 'left', '#090A14');
        } else {
          drawText(ctx, '#' + rank, cx + 8, cy + 12, 8, '#9AA6D1', 'left', '#090A14');
        }

        var diffTag = isLocal
          ? 'SEN'
          : pl.isBot
            ? (pl.difficulty === 'hard' ? 'ZOR' : (pl.difficulty === 'easy' ? 'KOL' : 'NRM'))
            : 'OYN';
        var diffCol = isLocal
          ? '#FFE600'
          : (pl.difficulty === 'hard' ? '#FF3366' : (pl.difficulty === 'easy' ? '#00FF9D' : '#00F0FF'));
        drawText(ctx, diffTag, cx + CARD_W - 6, cy + 12, 7.5, diffCol, 'right', '#090A14');

        // Avatar (30x30 centered)
        var avSize = 30;
        var avX = Math.round(midX - avSize / 2);
        var avY = cy + 20;
        ctx.fillStyle = '#090A14';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        ctx.fillStyle = pColor;
        ctx.fillRect(avX - 1, avY - 1, avSize + 2, avSize + 2);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, getAvatarId(pl), avX, avY, avSize);
        }

        // Player name
        var dispName = isLocal ? 'SEN' : truncateName(pl.name, 7);
        drawText(ctx, dispName, midX, cy + 60, 8.5, isLocal ? '#FFE600' : '#F2F5FF', 'center', '#090A14');

        // Live Score
        var scVal = st ? st.score : (Number(pl.score) || 0);
        var scCol = st && st.scoreFlash > 0 ? st.scoreFlashColor : pColor;
        drawText(ctx, String(scVal), midX, cy + 77, 14, scCol, 'center', '#090A14');

        // Bottom pill: Lane & Streak tag (e.g., Ş2 · x3)
        var laneNum = st ? (st.lane + 1) : 1;
        var streakNum = st ? st.streak : 0;
        var pillBg = st && st.hitFlash > 0.1
          ? '#4D1428'
          : (streakNum >= 3 ? '#3A3110' : '#0F1226');
        var pillBorder = st && st.hitFlash > 0.1
          ? '#FF3366'
          : (streakNum >= 3 ? '#FFE600' : '#2A335C');

        ctx.fillStyle = pillBorder;
        ctx.fillRect(cx + 6, cy + 90, CARD_W - 12, 16);
        ctx.fillStyle = pillBg;
        ctx.fillRect(cx + 7, cy + 91, CARD_W - 14, 14);

        var tagColor = st && st.hitFlash > 0.1
          ? '#FF6688'
          : (streakNum >= 3 ? '#FFE600' : (streakNum >= 1 ? '#00FF9D' : '#9AA6D1'));
        drawText(
          ctx,
          '\u015e' + laneNum + ' \u00b7 x' + streakNum,
          midX,
          cy + 98,
          8.5,
          tagColor,
          'center',
          '#090A14'
        );
      }
    }

    function render(ctx) {
      if (destroyed) return;
      paEnforceCrisp(ctx);
      var localSt = ensureState(localId);

      renderBackground(ctx);
      renderTopBand(ctx, localSt);

      // Render 3 vertical laser lanes
      for (var l = 0; l < LANE_COUNT; l++) {
        renderLane(ctx, l, localSt);
      }

      renderArenaPlayers(ctx, localSt);
      renderJumpButton(ctx, localSt);
      renderBottomCards(ctx);

      // Fullscreen crisp flash overlays (red hit flash / subtle emerald collect flash)
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.36).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (greenFlash > 0) {
        ctx.fillStyle = 'rgba(0, 255, 157, ' + (greenFlash * 0.16).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
    }

    function destroy() {
      destroyed = true;
      jumpTrails = [];
      sparks = [];
      collectRings = [];
      bgStars = [];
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
