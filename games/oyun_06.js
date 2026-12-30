/* Lemon Interactive - Social Box
 * Mini Game 06: Turbo Cekic (Hiz)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'turbo-cekic';
  var GAME_NUMBER = '06';
  var GAME_TITLE = 'Turbo \u00c7eki\u00e7';
  var GAME_GENRE = 'H\u0131z';
  var GAME_DURATION = 30;
  var GAME_ACCENT = '#FF9933';
  var GAME_RULE = 'Dev neon d\u00fc\u011fmeye h\u0131zla dokun, 20 vuru\u015fta x2 \u015farj a\u00e7!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Gameplay balance constants
  var HIT_POINTS_NORMAL = 5;
  var HIT_POINTS_OVERCHARGE = 10;
  var OVERCHARGE_TARGET = 20;
  var OVERCHARGE_DURATION = 3.5;
  var BELL_STEP = 100;
  var BELL_BONUS = 20;

  // Anti-cheat & physical input limits
  var MIN_HIT_INTERVAL = 0.072;
  var MACRO_SAMPLE_COUNT = 10;
  var MACRO_MAX_AVG_INTERVAL = 0.085;
  var MACRO_MAX_STD_DEV = 0.006;
  var OVERHEAT_DURATION = 0.7;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var MID_X = 12;
  var MID_Y = 84;
  var MID_W = 336;
  var MID_H = 228;
  var COL_START_X = 20;
  var COL_W = 74;
  var COL_GAP = 8;

  var BTN_X = 36;
  var BTN_Y = 322;
  var BTN_W = 288;
  var BTN_H = 180;
  var BTN_CX = BTN_X + BTN_W / 2;
  var BTN_CY = BTN_Y + BTN_H / 2;

  var CARDS_Y = 515;
  var CARD_START_X = 11;
  var CARD_W = 80;
  var CARD_H = 110;
  var CARD_GAP = 6;

  // Bot speed ranges (hits per second)
  var BOT_RATES = {
    easy: { min: 3.4, max: 4.2 },
    normal: { min: 4.8, max: 5.9 },
    hard: { min: 6.3, max: 7.4 }
  };

  // Fallback neon player colors
  var SLOT_COLORS = ['#00F0FF', '#FFE600', '#FF3366', '#00FF9D'];

  // 12x12 Pixel Art: Golden Bell target
  var SPRITE_BELL = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF8B8',
      O: '#FF9933',
      D: '#B85A00',
      C: '#FF3366',
      W: '#FFFFFF'
    },
    rows: [
      '....KKKK....',
      '...KOYYOK...',
      '..KYYYYOOK..',
      '..KYHYYOOK..',
      '.KYYHYOODK..',
      '.KYYYYOODKK.',
      '.KYYYYOODDK.',
      'KYYYYYYODDDK',
      'KOOOOOOODDDK',
      '.KKKKKKKKKK.',
      '....KCCK....',
      '.....KK.....'
    ]
  };

  // 16x9 Pixel Art: Arcade Anvil
  var SPRITE_ANVIL = {
    palette: {
      K: '#0B0C18',
      L: '#9EB1E8',
      M: '#5F71A8',
      D: '#2F3961',
      H: '#E6EEFF',
      O: '#FF9933'
    },
    rows: [
      '.KKKKKKKKKKKKKK.',
      'KHHHHHHHHLLLLLLK',
      'KMMMMMMMMMMDDDDK',
      '.KKKMMMMDDDDKKK.',
      '....KMMDDDDK....',
      '....KMMDDDDK....',
      '...KMMMDDDDDK...',
      '..KMMMMDDDDDDK..',
      '.KKKKKKKKKKKKKK.'
    ]
  };

  // 14x10 Pixel Art: Turbo Hammer Head + Handle
  var SPRITE_HAMMER = {
    palette: {
      K: '#0B0C18',
      O: '#FF9933',
      Y: '#FFE600',
      H: '#FFF8B8',
      D: '#9E4300',
      R: '#FF3366',
      W: '#C28A52',
      B: '#7A4D24'
    },
    rows: [
      '.KKKKKKKKKK...',
      'KHHYYYYYYYYK..',
      'KOYYYYYYYYORK.',
      'KOOOOOOODDDDK.',
      'KDDDDDDDDDDDK.',
      '.KKKKKKKKKKK..',
      '....KWWBK.....',
      '....KWWBK.....',
      '....KWWBK.....',
      '.....KKK......'
    ]
  };

  // 7x5 Pixel Art: Mini Crown for Rank #1
  var SPRITE_CROWN = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF9B0',
      O: '#FF9933'
    },
    rows: [
      'K..K..K',
      'KY.KY.K',
      'KYYHYOK',
      'KYYYYOK',
      '.KKKKK.'
    ]
  };

  // Helpers (uses window.LemonBox / window.PixelArt helpers with crisp pixel fallbacks)
  var FALLBACK_BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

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
      ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
    };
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

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, cx, cy, r, col, density);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    var dens = density === undefined ? 0.4 : density;
    ctx.fillStyle = col;
    for (var dy = -gr; dy <= gr; dy++) {
      var bRow = FALLBACK_BAYER4[(gy + dy) & 3];
      for (var dx = -gr; dx <= gr; dx++) {
        var dist = Math.sqrt(dx * dx + dy * dy) / gr;
        if (dist >= 1) continue;
        if (bRow[(gx + dx) & 3] < Math.floor((1 - dist) * dens * 16)) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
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

  function pxStrokeCircle(ctx, cx, cy, r, col, thicknessPx) {
    if (window.PixelArt && typeof window.PixelArt.strokePixelCircle === 'function') {
      window.PixelArt.strokePixelCircle(ctx, cx, cy, r, col, thicknessPx);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var t = Math.max(1, Math.round((thicknessPx || s) / s));
    var outer2 = (gr + t * 0.5) * (gr + t * 0.5);
    var innerR = Math.max(0, gr - t * 0.5);
    var inner2 = innerR * innerR;
    var bound = Math.ceil(gr + t * 0.5);
    ctx.fillStyle = col;
    for (var dy = -bound; dy <= bound; dy++) {
      for (var dx = -bound; dx <= bound; dx++) {
        var d2 = dx * dx + dy * dy;
        if (d2 <= outer2 && d2 >= inner2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxTileTexture(ctx, x, y, w, h, tileName, fallbackCol) {
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = fallbackCol || '#262D54';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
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
    var bx = Math.round(x);
    var by = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var py0 = by + Math.round(r * pixelScale);
      var ph = Math.max(1, Math.round((r + 1) * pixelScale) - Math.round(r * pixelScale));
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !ch) continue;
        var col = pal[ch];
        if (!col) continue;
        var px0 = bx + Math.round(c * pixelScale);
        var pw = Math.max(1, Math.round((c + 1) * pixelScale) - Math.round(c * pixelScale));
        ctx.fillStyle = col;
        ctx.fillRect(px0, py0, pw, ph);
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
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Button & impact visual feedback
    var buttonPress = 0;
    var hammerAnim = 0;
    var hammerFlash = 0;
    var overchargeBannerFlash = 0;
    var screenFlash = 0;
    var screenFlashColor = '#FFE600';
    var shockRings = [];
    var sparks = [];
    var bgStars = [];
    var bgBolts = [];

    // Per-player gameplay state
    var states = {};

    // Rolling local tap stats for top band
    var peakRate = 0;
    var localTotalHits = 0;
    var localPopupSide = 1;

    // Press-and-release key latch & anti-macro guard
    var heldKeys = {};
    var keyListenersAttached = false;
    var lastLocalHitTime = -1;
    var recentHitIntervals = [];
    var overheatTimer = 0;

    // Init decorative 32-bit background starfield & cyber sparks
    for (var sIdx = 0; sIdx < 28; sIdx++) {
      bgStars.push({
        x: Math.floor(rng() * LOGICAL_W),
        y: Math.floor(rng() * LOGICAL_H),
        size: rng() > 0.72 ? 3 : 2,
        speed: 6 + rng() * 14,
        phase: rng() * Math.PI * 2,
        color: rng() > 0.65 ? '#FF9933' : (rng() > 0.45 ? '#00F0FF' : '#B366FF')
      });
    }

    function createPlayerState(p, idx) {
      var diffKey = p.difficulty === 'easy' || p.difficulty === 'hard' ? p.difficulty : 'normal';
      var rateCfg = BOT_RATES[diffKey];
      var initDelay = p.isBot ? (0.28 + rng() * 0.25) : 0;
      return {
        id: p.id,
        slotIndex: idx,
        score: Number(p.score) || 0,
        displayScore: Number(p.score) || 0,
        lastSeenApiScore: Number(p.score) || 0,
        charge: 0,
        overchargeTimer: 0,
        bellCount: 0,
        nextBellScore: BELL_STEP,
        bellSwing: 0,
        bellFlash: 0,
        bellPopupTimer: 0,
        bellPopupText: '',
        hitFlash: 0,
        scoreFlash: 0,
        scoreFlashColor: '#00FF9D',
        pulseY: -1,
        hitTimestamps: [],
        hitsCount: 0,
        botRateCfg: rateCfg,
        botTimer: initDelay
      };
    }

    function ensureState(playerId) {
      if (states[playerId]) return states[playerId];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          states[playerId] = createPlayerState(players[i], i);
          return states[playerId];
        }
      }
      return null;
    }

    for (var pIdx = 0; pIdx < players.length; pIdx++) {
      states[players[pIdx].id] = createPlayerState(players[pIdx], pIdx);
    }

    function getPlayerObj(playerId) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) return players[i];
      }
      return null;
    }

    function getPlayerColor(pl, idx) {
      if (pl && pl.color) return pl.color;
      return SLOT_COLORS[(idx || 0) % SLOT_COLORS.length];
    }

    function getColumnCenterX(slotIdx) {
      return COL_START_X + slotIdx * (COL_W + COL_GAP) + COL_W / 2;
    }

    function getLocalRate(st) {
      if (!st) return 0;
      var cutoff = elapsed - 1.0;
      var count = 0;
      for (var i = st.hitTimestamps.length - 1; i >= 0; i--) {
        if (st.hitTimestamps[i] >= cutoff) {
          count++;
        } else {
          break;
        }
      }
      var divisor = Math.max(0.45, Math.min(1.0, elapsed));
      return count / divisor;
    }

    function spawnShockRing(x, y, maxR, color, thickness) {
      shockRings.push({
        x: x,
        y: y,
        r: 10,
        maxR: maxR,
        color: color,
        thickness: thickness || 4,
        life: 0.28,
        maxLife: 0.28
      });
    }

    function spawnLocalSparks(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 70 + rng() * 170;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: rng() > 0.45 ? 4 : 3,
          color: color,
          life: 0.24 + rng() * 0.22,
          maxLife: 0.46
        });
      }
    }

    function triggerBellCelebration(playerId, st, isLocal) {
      var colX = getColumnCenterX(clamp(st.slotIndex, 0, 3));
      var bellY = MID_Y + 37;
      st.bellSwing = 1.0;
      st.bellFlash = 0.95;
      st.bellPopupTimer = 1.05;
      st.bellPopupText = '+' + BELL_BONUS + ' \u00c7AN';
      st.scoreFlash = 0.65;
      st.scoreFlashColor = '#FFE600';

      if (typeof api.burst === 'function') {
        api.burst(colX, bellY, '#FFE600', isLocal ? 20 : 10);
        if (isLocal) {
          api.burst(colX, bellY, '#FF9933', 12);
          api.burst(colX, bellY, '#00F0FF', 10);
        }
      }

      spawnShockRing(colX, bellY, isLocal ? 48 : 30, '#FFE600', 4);
      spawnLocalSparks(colX, bellY, '#FFE600', isLocal ? 12 : 5);

      if (isLocal) {
        if (api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(Math.max(2, st.bellCount || 2));
        }
        if (typeof api.shake === 'function') {
          api.shake(4.4);
        }
        if (typeof api.popup === 'function') {
          api.popup(colX, bellY - 12, '+' + BELL_BONUS + ' \u00c7AN!', '#FFE600');
        }
        screenFlash = Math.max(screenFlash, 0.24);
        screenFlashColor = '#FFE600';
      }
    }

    function triggerOverchargeVisuals(isLocal) {
      if (isLocal) {
        overchargeBannerFlash = 0.85;
        screenFlash = Math.max(screenFlash, 0.34);
        screenFlashColor = '#FF9933';
        if (api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(3);
        } else if (api.sfx && typeof api.sfx.good === 'function') {
          api.sfx.good();
        }
        if (typeof api.shake === 'function') {
          api.shake(3.4);
        }
        if (typeof api.burst === 'function') {
          api.burst(BTN_CX, BTN_CY - 12, '#FFE600', 22);
          api.burst(BTN_CX, BTN_CY - 12, '#FF9933', 14);
        }
        if (typeof api.popup === 'function') {
          api.popup(BTN_CX, BTN_Y + 34, '\u26a1 A\u015eIRI \u015eARJ x2!', '#FFE600');
        }
        // Decorative lightning arcs across top band
        bgBolts = [];
        for (var i = 0; i < 6; i++) {
          bgBolts.push({
            x: 24 + rng() * (LOGICAL_W - 48),
            y: TOP_Y + 8 + rng() * 44,
            life: 0.35 + rng() * 0.25
          });
        }
      }
    }

    function triggerLocalHitFeedback(isOvercharged, deltaLabel) {
      buttonPress = 1.0;
      hammerAnim = 1.0;
      hammerFlash = 0.14;

      var impactX = BTN_CX;
      var impactY = BTN_Y + 102;
      var ringColor = isOvercharged ? '#FFE600' : '#FF9933';

      spawnShockRing(impactX, impactY, isOvercharged ? 102 : 76, ringColor, isOvercharged ? 5 : 4);
      spawnLocalSparks(
        impactX,
        impactY,
        isOvercharged ? '#FFE600' : '#FF9933',
        isOvercharged ? 9 : 6
      );

      if (typeof api.burst === 'function') {
        api.burst(impactX, impactY, ringColor, isOvercharged ? 12 : 7);
      }
      if (typeof api.shake === 'function') {
        api.shake(isOvercharged ? 2.6 : 1.5);
      }
      if (api.sfx) {
        if (isOvercharged && typeof api.sfx.good === 'function') {
          api.sfx.good();
        } else if (typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
      }
      if (typeof api.popup === 'function' && deltaLabel) {
        localPopupSide = -localPopupSide;
        var popX = BTN_CX + localPopupSide * (28 + Math.floor(rng() * 18));
        var popY = BTN_Y + 76 + Math.floor(rng() * 14);
        api.popup(popX, popY, deltaLabel, isOvercharged ? '#FFE600' : '#FF9933');
      }
    }

    // Authoritative hit processor (used by Host for self, guests & bots)
    function applyHit(playerId, isLocalActor, applyScoreToApi) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      var st = ensureState(playerId);
      if (!st) return;

      st.hitTimestamps.push(elapsed);
      if (st.hitTimestamps.length > 48) {
        st.hitTimestamps.shift();
      }
      st.hitsCount += 1;
      st.hitFlash = 0.22;
      st.pulseY = 0;

      var wasOvercharged = st.overchargeTimer > 0;
      var hitDelta = wasOvercharged ? HIT_POINTS_OVERCHARGE : HIT_POINTS_NORMAL;

      var activatedOvercharge = false;
      if (!wasOvercharged) {
        st.charge += 1;
        if (st.charge >= OVERCHARGE_TARGET) {
          st.charge = 0;
          st.overchargeTimer = OVERCHARGE_DURATION;
          activatedOvercharge = true;
        }
      }

      if (applyScoreToApi) {
        st.score += hitDelta;
        st.scoreFlash = 0.26;
        st.scoreFlashColor = wasOvercharged ? '#FFE600' : '#00FF9D';
        if (typeof api.addScore === 'function') {
          api.addScore(playerId, hitDelta);
        }
      }

      if (isLocalActor) {
        localTotalHits += 1;
        var curRate = getLocalRate(st);
        if (curRate > peakRate) peakRate = curRate;
        triggerLocalHitFeedback(wasOvercharged || activatedOvercharge, '+' + hitDelta);
      } else {
        // Subtle tower spark for other players / bots
        var colX = getColumnCenterX(clamp(st.slotIndex, 0, 3));
        var pl = getPlayerObj(playerId);
        var pCol = getPlayerColor(pl, st.slotIndex);
        spawnLocalSparks(colX, MID_Y + 188, wasOvercharged ? '#FFE600' : pCol, 2);
      }

      if (activatedOvercharge) {
        triggerOverchargeVisuals(isLocalActor);
      }

      // Check 100-point Bell Bonus thresholds (Host authoritative)
      if (applyScoreToApi) {
        while (st.score >= st.nextBellScore) {
          st.nextBellScore += BELL_STEP;
          st.bellCount += 1;
          st.score += BELL_BONUS;
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, BELL_BONUS);
          }
          triggerBellCelebration(playerId, st, isLocalActor);
        }
      }
    }

    function normalizeKey(key) {
      return (key === ' ' || key === 'Space' || key === 'Spacebar') ? 'Space' : key;
    }

    function getInputTimeSeconds() {
      if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now() / 1000;
      }
      return elapsed;
    }

    function handleWindowKeyUp(e) {
      if (!e) return;
      if (e.code === 'Space') {
        heldKeys.Space = false;
      }
      if (e.key !== undefined) {
        onKeyUp(e.key);
      }
    }

    function handleWindowBlur() {
      heldKeys = {};
    }

    function attachKeyListeners() {
      if (keyListenersAttached) return;
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('keyup', handleWindowKeyUp);
        window.addEventListener('blur', handleWindowBlur);
        keyListenersAttached = true;
      }
    }

    function detachKeyListeners() {
      if (!keyListenersAttached) return;
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('keyup', handleWindowKeyUp);
        window.removeEventListener('blur', handleWindowBlur);
      }
      keyListenersAttached = false;
    }

    function handleLocalInput() {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (overheatTimer > 0) return;

      var now = getInputTimeSeconds();
      if (lastLocalHitTime >= 0) {
        var interval = now - lastLocalHitTime;
        if (interval < MIN_HIT_INTERVAL) return;

        if (interval > 0.25) {
          recentHitIntervals = [];
        } else {
          recentHitIntervals.push(interval);
          if (recentHitIntervals.length > MACRO_SAMPLE_COUNT) {
            recentHitIntervals.shift();
          }
          if (recentHitIntervals.length >= MACRO_SAMPLE_COUNT) {
            var sum = 0;
            for (var ri = 0; ri < recentHitIntervals.length; ri++) {
              sum += recentHitIntervals[ri];
            }
            var avg = sum / recentHitIntervals.length;
            var varSum = 0;
            for (var rj = 0; rj < recentHitIntervals.length; rj++) {
              var diff = recentHitIntervals[rj] - avg;
              varSum += diff * diff;
            }
            var stdDev = Math.sqrt(varSum / recentHitIntervals.length);
            if (avg < MACRO_MAX_AVG_INTERVAL && stdDev < MACRO_MAX_STD_DEV) {
              overheatTimer = OVERHEAT_DURATION;
              recentHitIntervals = [];
              lastLocalHitTime = now;
              screenFlash = Math.max(screenFlash, 0.28);
              screenFlashColor = '#FF3366';
              if (typeof api.shake === 'function') {
                api.shake(3.0);
              }
              if (api.sfx && typeof api.sfx.bad === 'function') {
                api.sfx.bad();
              }
              if (typeof api.popup === 'function') {
                api.popup(BTN_CX, BTN_Y + 40, 'A\u015eIRI ISINDI! BAS-BIRAK!', '#FF3366');
              }
              return;
            }
          }
        }
      }
      lastLocalHitTime = now;

      if (isHost) {
        applyHit(localId, true, true);
      } else {
        // Guest: send hit action to Host + immediate tactile client feedback
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'hit' });
        }
        applyHit(localId, true, false);
      }
    }

    function isInsideButton(x, y) {
      // Generous mobile thumb zone covering the anvil button and surrounding margin above cards
      return x >= 10 && x <= 350 && y >= 312 && y <= 512;
    }

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      peakRate = 0;
      localTotalHits = 0;
      heldKeys = {};
      lastLocalHitTime = -1;
      recentHitIntervals = [];
      overheatTimer = 0;
      attachKeyListeners();
      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Update background twinkle particles
      for (var b = 0; b < bgStars.length; b++) {
        var stBg = bgStars[b];
        stBg.y -= stBg.speed * safeDt;
        if (stBg.y < -4) {
          stBg.y = LOGICAL_H + 4;
          stBg.x = Math.floor(rng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay global animations
      if (overheatTimer > 0) overheatTimer = Math.max(0, overheatTimer - safeDt);
      if (buttonPress > 0) buttonPress = Math.max(0, buttonPress - safeDt * 7.8);
      if (hammerAnim > 0) hammerAnim = Math.max(0, hammerAnim - safeDt * 5.8);
      if (hammerFlash > 0) hammerFlash = Math.max(0, hammerFlash - safeDt);
      if (overchargeBannerFlash > 0) {
        overchargeBannerFlash = Math.max(0, overchargeBannerFlash - safeDt * 1.4);
      }
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 1.6);

      // Update expanding shockwave rings
      for (var r = shockRings.length - 1; r >= 0; r--) {
        var ring = shockRings[r];
        ring.life -= safeDt;
        var prog = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.r = 12 + (ring.maxR - 12) * prog;
        if (ring.life <= 0) shockRings.splice(r, 1);
      }

      // Update local sparks
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var pt = sparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 320 * safeDt;
        if (pt.life <= 0) sparks.splice(sp, 1);
      }

      // Update decorative lightning flashes
      for (var bl = bgBolts.length - 1; bl >= 0; bl--) {
        bgBolts[bl].life -= safeDt;
        if (bgBolts[bl].life <= 0) bgBolts.splice(bl, 1);
      }

      // Update players (timers, host sync, bot AI)
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;
        st.slotIndex = i;

        // Keep score in sync from authoritative api.players
        var apiScore = Number(pl.score) || 0;
        if (!isHost && apiScore > st.lastSeenApiScore) {
          var diff = apiScore - st.lastSeenApiScore;
          st.score = apiScore;
          st.scoreFlash = 0.25;
          st.scoreFlashColor = diff >= BELL_BONUS ? '#FFE600' : '#00FF9D';
          if (pl.id !== localId) {
            st.hitFlash = 0.22;
            st.pulseY = 0;
          }
          // Guest detects bell milestones from host score updates for visual FX
          while (st.score >= st.nextBellScore) {
            st.nextBellScore += BELL_STEP;
            st.bellCount += 1;
            triggerBellCelebration(pl.id, st, pl.id === localId);
          }
        } else if (isHost && apiScore > st.score) {
          st.score = apiScore;
        }
        st.lastSeenApiScore = apiScore;

        // Smooth display score animation for buttery power column fill
        if (st.displayScore < st.score) {
          var stepUp = Math.max(45 * safeDt, (st.score - st.displayScore) * 14 * safeDt);
          st.displayScore = Math.min(st.score, st.displayScore + stepUp);
        } else {
          st.displayScore = st.score;
        }

        // Prune rolling 1s tap window
        var cutoff = elapsed - 1.0;
        while (st.hitTimestamps.length > 0 && st.hitTimestamps[0] < cutoff) {
          st.hitTimestamps.shift();
        }

        // Overcharge countdown
        if (st.overchargeTimer > 0) {
          st.overchargeTimer = Math.max(0, st.overchargeTimer - safeDt);
        }

        // Decay per-player animations
        if (st.bellSwing > 0) st.bellSwing = Math.max(0, st.bellSwing - safeDt * 0.95);
        if (st.bellFlash > 0) st.bellFlash = Math.max(0, st.bellFlash - safeDt * 1.15);
        if (st.bellPopupTimer > 0) st.bellPopupTimer = Math.max(0, st.bellPopupTimer - safeDt);
        if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - safeDt);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);
        if (st.pulseY >= 0) {
          st.pulseY += safeDt * 3.8;
          if (st.pulseY > 1.15) st.pulseY = -1;
        }

        // Bot AI execution (Host runs all bots with exact target rates)
        if (isHost && pl.isBot && currentTimeLeft > 0) {
          st.botTimer -= safeDt;
          if (st.botTimer <= 0) {
            applyHit(pl.id, false, true);
            var cfg = st.botRateCfg || BOT_RATES.normal;
            var hitRate = cfg.min + rng() * (cfg.max - cfg.min);
            // Tiny carry-over prevents frame-quantization slowing bots down
            st.botTimer += 1 / hitRate;
            if (st.botTimer < 0.04) st.botTimer = 0.08;
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      if (isInsideButton(x, y)) {
        handleLocalInput();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!isHost) return;
      if (!action || action.type !== 'hit') return;
      if (!playerId || playerId === localId) return;
      applyHit(playerId, false, true);
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      var k = normalizeKey(key);
      if (k === 'Space' || k === 'Enter') {
        if (heldKeys[k]) return;
        heldKeys[k] = true;
        handleLocalInput();
      }
    }

    function onKeyUp(key) {
      var k = normalizeKey(key);
      if (k) {
        heldKeys[k] = false;
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx, isOvercharged) {
      // Base deep modern night/indigo Bayer 4x4 dither bands
      var halfH = Math.round(LOGICAL_H / 2);
      if (isOvercharged) {
        pxDitherBand(ctx, 0, 0, LOGICAL_W, halfH, '#24182D', '#1B1936');
        pxDitherBand(ctx, 0, halfH, LOGICAL_W, LOGICAL_H - halfH, '#1B1936', '#121024');
      } else {
        pxDitherBand(ctx, 0, 0, LOGICAL_W, halfH, '#121024', '#1B1936');
        pxDitherBand(ctx, 0, halfH, LOGICAL_W, LOGICAL_H - halfH, '#1B1936', '#121024');
      }

      // Crisp subtle pixel grid
      ctx.fillStyle = isOvercharged ? 'rgba(255, 153, 51, 0.06)' : 'rgba(90, 110, 180, 0.045)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }

      // Floating neon dust pixels
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(animTime * 3.5 + st.phase));
        ctx.globalAlpha = isOvercharged ? Math.min(0.85, alpha + 0.25) : alpha;
        ctx.fillStyle = isOvercharged && i % 2 === 0 ? '#FFE600' : st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }
      ctx.globalAlpha = 1;

      // Subtle side rails pulsing during overcharge
      if (isOvercharged) {
        var railAlpha = 0.22 + 0.14 * Math.sin(animTime * 16);
        ctx.fillStyle = 'rgba(255, 230, 0, ' + railAlpha.toFixed(3) + ')';
        ctx.fillRect(2, 0, 4, LOGICAL_H);
        ctx.fillRect(LOGICAL_W - 6, 0, 4, LOGICAL_H);
      }
    }

    function renderTopBand(ctx, localSt) {
      var isOver = localSt && localSt.overchargeTimer > 0;
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 18);
      var borderCol = isOver
        ? (pulse > 0.5 ? '#FFE600' : '#FF9933')
        : '#FF9933';
      var fillCol = isOver ? '#2B1F11' : '#1B1E38';

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, fillCol, borderCol, '#090A14');

      // Decorative pixel accent corner lights
      ctx.fillStyle = isOver ? '#FFE600' : '#FF9933';
      ctx.fillRect(TOP_X + 4, TOP_Y + 4, 4, 4);
      ctx.fillRect(TOP_X + TOP_W - 8, TOP_Y + 4, 4, 4);

      // Vertical divider between Speed and Overcharge meter
      ctx.fillStyle = isOver ? '#705018' : '#323A66';
      ctx.fillRect(122, TOP_Y + 10, 2, TOP_H - 20);

      // LEFT BLOCK: VURUS/SN (x: 18..118, center: 68)
      var rate = getLocalRate(localSt);
      drawText(ctx, 'VURU\u015e/SN', 68, TOP_Y + 15, 9, '#9AA6D1', 'center', '#090A14');
      var rateCol = isOver ? '#FFE600' : (rate >= 5 ? '#00FF9D' : (rate > 0 ? '#00F0FF' : '#F4F6FF'));
      drawText(ctx, rate.toFixed(1), 68, TOP_Y + 37, 21, rateCol, 'center', '#090A14');
      drawText(
        ctx,
        'Z\u0130RVE ' + peakRate.toFixed(1),
        68,
        TOP_Y + 54,
        8,
        peakRate > 0 ? '#FF9933' : '#6A75A0',
        'center',
        '#090A14'
      );

      // RIGHT BLOCK: Overcharge Meter (x: 132..338)
      var barX = 132;
      var barW = 206;
      var barY = TOP_Y + 26;
      var barH = 19;

      if (isOver) {
        var titleCol = pulse > 0.5 ? '#FFE600' : '#FFFFFF';
        drawText(ctx, '\u26a1 A\u015eIRI \u015eARJ x2!', barX, TOP_Y + 14, 9, titleCol, 'left', '#090A14');
        drawText(
          ctx,
          localSt.overchargeTimer.toFixed(1) + 's',
          barX + barW,
          TOP_Y + 14,
          10,
          '#FF9933',
          'right',
          '#090A14'
        );
      } else {
        var chargeVal = localSt ? localSt.charge : 0;
        drawText(ctx, 'A\u015eIRI \u015eARJ', barX, TOP_Y + 14, 9, '#FFE600', 'left', '#090A14');
        drawText(
          ctx,
          chargeVal + '/' + OVERCHARGE_TARGET,
          barX + barW,
          TOP_Y + 14,
          10,
          chargeVal >= 15 ? '#FF9933' : '#F4F6FF',
          'right',
          '#090A14'
        );
      }

      // Segmented 20-cell pixel charge bar
      ctx.fillStyle = '#0B0D1A';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = isOver ? '#FF9933' : '#3A4478';
      ctx.fillRect(barX, barY, barW, 2);
      ctx.fillRect(barX, barY + barH - 2, barW, 2);
      ctx.fillRect(barX, barY, 2, barH);
      ctx.fillRect(barX + barW - 2, barY, 2, barH);

      var segCount = OVERCHARGE_TARGET;
      var segW = 8;
      var segGap = 2;
      var segStartX = barX + 4;
      var segY = barY + 4;
      var segH = barH - 8;
      var overRatio = isOver ? clamp(localSt.overchargeTimer / OVERCHARGE_DURATION, 0, 1) : 0;
      var filledCount = isOver
        ? Math.ceil(overRatio * segCount)
        : (localSt ? localSt.charge : 0);

      for (var c = 0; c < segCount; c++) {
        var sx = segStartX + c * (segW + segGap);
        if (c < filledCount) {
          if (isOver) {
            ctx.fillStyle = ((c + Math.floor(animTime * 16)) % 3 === 0) ? '#FFFFFF' : (c % 2 === 0 ? '#FFE600' : '#FF9933');
          } else {
            ctx.fillStyle = c >= 15 ? '#FFE600' : (c >= 8 ? '#FF9933' : '#FF7722');
          }
          ctx.fillRect(sx, segY, segW, segH);
          // Bright pixel top sheen
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(sx, segY, segW, 2);
        } else {
          ctx.fillStyle = '#1D2240';
          ctx.fillRect(sx, segY, segW, segH);
        }
      }

      // Micro footer text inside right section
      var footerTxt = isOver
        ? 'HER VURU\u015e +10 PUAN!'
        : '20 vuru\u015fta 3.5 sn x2 modu!';
      var footerCol = isOver ? '#FFE600' : '#8F9BC7';
      drawText(ctx, footerTxt, barX + barW / 2, TOP_Y + 54, 8, footerCol, 'center', '#090A14');

      // Decorative electric sparks over top band right when overcharge activates
      for (var bl = 0; bl < bgBolts.length; bl++) {
        var bolt = bgBolts[bl];
        ctx.fillStyle = bl % 2 === 0 ? '#FFE600' : '#FFFFFF';
        ctx.fillRect(Math.round(bolt.x), Math.round(bolt.y), 3, 9);
        ctx.fillRect(Math.round(bolt.x + 3), Math.round(bolt.y + 4), 3, 6);
      }
    }

    function renderBellColumns(ctx) {
      drawBox(ctx, MID_X, MID_Y, MID_W, MID_H, '#14172C', '#343D6E', '#121024');

      // Top decorative horizontal gantry beam supporting the 4 bells
      pxTileTexture(ctx, MID_X + 6, MID_Y + 12, MID_W - 12, 6, 'metal', '#262D54');
      ctx.fillStyle = '#4A5694';
      ctx.fillRect(MID_X + 6, MID_Y + 12, MID_W - 12, 2);

      var count = Math.min(4, Math.max(players.length, 4));
      for (var i = 0; i < count; i++) {
        var pl = players[i] || null;
        var st = pl ? ensureState(pl.id) : null;
        var colX = COL_START_X + i * (COL_W + COL_GAP);
        var colY = MID_Y + 10;
        var colH = MID_H - 18;
        var cx = colX + COL_W / 2;
        var pColor = getPlayerColor(pl, i);
        var isOver = st && st.overchargeTimer > 0;
        var isHit = st && st.hitFlash > 0;
        var isBellFlash = st && st.bellFlash > 0;

        // Column container
        var colBorder = isBellFlash
          ? '#FFE600'
          : isOver
            ? ((Math.floor(animTime * 14) % 2 === 0) ? '#FFE600' : '#FF9933')
            : isHit
              ? pColor
              : '#2B335C';
        var colFill = isBellFlash ? '#2C2310' : (isOver ? '#241B14' : '#181C36');
        drawBox(ctx, colX, colY, COL_W, colH, colFill, colBorder, '#0A0C18');

        // Bracket mount holding bell
        var rcx = Math.round(cx);
        ctx.fillStyle = '#53609E';
        ctx.fillRect(rcx - 4, colY + 4, 8, 9);
        ctx.fillStyle = '#121024';
        ctx.fillRect(rcx - 2, colY + 6, 4, 4);

        // Bell swing animation
        var swingAmp = st ? st.bellSwing : 0;
        var swingAngle = swingAmp > 0 ? Math.sin(animTime * 36) * swingAmp * 0.44 : 0;
        var bellPivotY = colY + 11;

        if (isBellFlash) {
          ctx.fillStyle = 'rgba(255, 230, 0, ' + (st.bellFlash * 0.25).toFixed(3) + ')';
          ctx.fillRect(colX + 4, colY + 8, COL_W - 8, 42);
        }

        ctx.save();
        ctx.translate(rcx, Math.round(bellPivotY));
        ctx.rotate(swingAngle);
        drawSpriteGrid(ctx, SPRITE_BELL, -15, 0, 2.5);
        ctx.restore();

        // Bell count mini pill (top-right inside column if >= 1)
        var bells = st ? st.bellCount : 0;
        if (bells > 0) {
          var badgeX = colX + COL_W - 22;
          var badgeY = colY + 5;
          ctx.fillStyle = '#090A14';
          ctx.fillRect(badgeX - 1, badgeY - 1, 19, 13);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(badgeX, badgeY, 17, 11);
          drawText(ctx, 'x' + bells, badgeX + 8.5, badgeY + 5.5, 8, '#090A14', 'center', null);
        }

        // Next Bell target pill inside column (cleanly separated below bell sprite)
        var targetY = colY + 48;
        var pillW = 60;
        var pillH = 14;
        var pillX = cx - pillW / 2;
        ctx.fillStyle = isBellFlash ? '#FFE600' : '#0E1122';
        ctx.fillRect(pillX, targetY, pillW, pillH);
        ctx.fillStyle = isBellFlash ? '#FF9933' : '#323C70';
        ctx.fillRect(pillX, targetY, pillW, 1);
        ctx.fillRect(pillX, targetY + pillH - 1, pillW, 1);
        if (isBellFlash) {
          drawText(ctx, '+20!', cx, targetY + 7.5, 8.5, '#090A14', 'center', null);
        } else {
          var nextBellVal = st ? st.nextBellScore : BELL_STEP;
          drawText(ctx, 'H:' + nextBellVal, cx, targetY + 7.5, 8.5, '#FFE600', 'center', '#090A14');
        }

        // Vertical Neon Power Tower Tube (10 crisp segments)
        var tubeW = 46;
        var tubeH = 114;
        var tubeX = cx - tubeW / 2;
        var tubeY = colY + 69;

        ctx.fillStyle = '#0B0D1B';
        ctx.fillRect(tubeX, tubeY, tubeW, tubeH);
        // Inner border
        ctx.fillStyle = isOver ? '#FF9933' : '#353F73';
        ctx.fillRect(tubeX, tubeY, tubeW, 2);
        ctx.fillRect(tubeX, tubeY + tubeH - 2, tubeW, 2);
        ctx.fillRect(tubeX, tubeY, 2, tubeH);
        ctx.fillRect(tubeX + tubeW - 2, tubeY, 2, tubeH);

        // Compute fill fraction inside current 100-point cycle
        var dispScore = st ? st.displayScore : 0;
        var cycleVal = Math.floor(dispScore) % BELL_STEP;
        var fillRatio = isBellFlash && st.bellFlash > 0.55 ? 1 : (cycleVal / BELL_STEP);
        var totalSegs = 10;
        var segH = 9;
        var segGap = 1.5;
        var litSegs = Math.round(fillRatio * totalSegs);
        if (fillRatio > 0 && litSegs === 0) litSegs = 1;

        for (var seg = 0; seg < totalSegs; seg++) {
          var sy = tubeY + tubeH - 6 - seg * (segH + segGap) - segH + 1;
          var sColor;
          if (seg < litSegs) {
            if (isBellFlash) {
              sColor = (seg % 2 === 0) ? '#FFE600' : '#FFFFFF';
            } else if (isOver) {
              sColor = ((seg + Math.floor(animTime * 14)) % 2 === 0) ? '#FFE600' : '#FF9933';
            } else {
              sColor = pColor;
            }
            ctx.fillStyle = sColor;
            ctx.fillRect(tubeX + 5, Math.round(sy), tubeW - 10, segH);
            // Pixel highlight strip
            ctx.fillStyle = 'rgba(255,255,255,0.32)';
            ctx.fillRect(tubeX + 5, Math.round(sy), tubeW - 10, 2);
          } else {
            ctx.fillStyle = '#181C36';
            ctx.fillRect(tubeX + 5, Math.round(sy), tubeW - 10, segH);
          }
        }

        // Traveling kinetic energy pulse on hit
        if (st && st.pulseY >= 0 && st.pulseY <= 1) {
          var py = tubeY + tubeH - 6 - st.pulseY * (tubeH - 12);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.fillRect(tubeX + 4, Math.round(py - 2), tubeW - 8, 4);
        }

        // Crisp cycle readout inside center of tube
        var readout = isBellFlash ? '100!' : String(cycleVal);
        drawText(ctx, readout, cx, tubeY + tubeH / 2, 11, '#FFFFFF', 'center', '#090A14');

        // Player short name at bottom of column (strictly inside col)
        var labelTxt = pl
          ? (pl.isLocal ? 'SEN' : truncateName(pl.name, 6))
          : '---';
        var labelCol = pl && pl.isLocal ? '#FFE600' : (pl ? pColor : '#535D85');
        drawText(ctx, labelTxt, cx, colY + colH - 11, 9, labelCol, 'center', '#090A14');

        // Per-column floating bell bonus badge (stays strictly inside column)
        if (st && st.bellPopupTimer > 0) {
          var lift = (1 - st.bellPopupTimer / 1.05) * 26;
          drawText(
            ctx,
            st.bellPopupText,
            cx,
            colY + 46 - lift,
            8.5,
            '#FFE600',
            'center',
            '#090A14'
          );
        }
      }
    }

    function renderBigButton(ctx, localSt) {
      var isOver = localSt && localSt.overchargeTimer > 0;
      var isOverheated = overheatTimer > 0;
      var pressOffset = Math.round(buttonPress * 9);
      var lipH = Math.max(4, 14 - pressOffset);
      var pulse = 0.5 + 0.5 * Math.sin(animTime * (isOver || isOverheated ? 16 : 5));

      // Outer recessed arcade socket
      var socketBorder = isOverheated ? '#FF3366' : (isOver ? '#FFE600' : '#2C345E');
      drawBox(ctx, BTN_X - 4, BTN_Y - 4, BTN_W + 8, BTN_H + 8, '#090A15', socketBorder, '#05060C');

      // Base 3D bottom lip (extruded depth)
      var lipColor = isOverheated ? '#8F1936' : (isOver ? '#B85A00' : '#8F3E0A');
      ctx.fillStyle = '#090A14';
      ctx.fillRect(BTN_X, BTN_Y + BTN_H - lipH - 2, BTN_W, lipH + 2);
      ctx.fillStyle = lipColor;
      ctx.fillRect(BTN_X + 3, BTN_Y + BTN_H - lipH, BTN_W - 6, lipH - 2);

      // Movable top button face
      var faceY = BTN_Y + pressOffset;
      var faceH = BTN_H - lipH;
      var faceBorder = isOverheated
        ? (pulse > 0.5 ? '#FF3366' : '#FF88AA')
        : hammerFlash > 0
          ? '#FFFFFF'
          : isOver
            ? (pulse > 0.5 ? '#FFE600' : '#FF9933')
            : '#FF9933';
      var faceFill = isOverheated
        ? '#3A1424'
        : hammerFlash > 0
          ? (isOver ? '#705108' : '#572E10')
          : isOver
            ? '#3D2609'
            : '#251C36';

      // Solid button face border & fill
      ctx.fillStyle = faceBorder;
      ctx.fillRect(BTN_X, faceY, BTN_W, faceH);
      ctx.fillStyle = faceFill;
      ctx.fillRect(BTN_X + 4, faceY + 4, BTN_W - 8, faceH - 8);

      // Inner neon bevel glow ring
      ctx.fillStyle = isOverheated
        ? 'rgba(255, 51, 102, 0.28)'
        : (isOver ? 'rgba(255, 230, 0, 0.25)' : 'rgba(255, 153, 51, 0.16)');
      ctx.fillRect(BTN_X + 8, faceY + 8, BTN_W - 16, 6);
      ctx.fillRect(BTN_X + 8, faceY + faceH - 12, BTN_W - 16, 4);

      // Side hazard pixel stripes (arcade industrial vibe)
      for (var stIdx = 0; stIdx < 5; stIdx++) {
        var stripeY = faceY + 34 + stIdx * 20;
        if (stripeY + 10 > faceY + faceH - 14) break;
        ctx.fillStyle = isOverheated ? '#FF3366' : (isOver ? '#FFE600' : '#FF9933');
        ctx.globalAlpha = 0.28 + 0.18 * (isOver || isOverheated ? pulse : 0);
        ctx.fillRect(BTN_X + 12, stripeY, 8, 10);
        ctx.fillRect(BTN_X + BTN_W - 20, stripeY, 8, 10);
      }
      ctx.globalAlpha = 1;

      // Subtle corner labels inside button top strip
      drawText(
        ctx,
        isOverheated ? '\u26a0 A\u015eIRI ISINDI!' : (isOver ? '\u26a1 TURBO AKT\u0130F' : 'BA\u015ePARMAK'),
        BTN_X + 18,
        faceY + 20,
        8.5,
        isOverheated ? '#FF6688' : (isOver ? '#FFE600' : '#FFB866'),
        'left',
        '#090A14'
      );
      drawText(
        ctx,
        '[SPACE / ENTER]',
        BTN_X + BTN_W - 18,
        faceY + 20,
        8,
        '#9AA6D1',
        'right',
        '#090A14'
      );

      // Shockwave rings radiating from anvil strike point
      for (var r = 0; r < shockRings.length; r++) {
        var ring = shockRings[r];
        if (ring.y < BTN_Y - 12) continue;
        var alpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.thickness;
        ctx.strokeRect(
          Math.round(ring.x - ring.r),
          Math.round(ring.y - ring.r * 0.52),
          Math.round(ring.r * 2),
          Math.round(ring.r * 1.04)
        );
        ctx.restore();
      }

      // Bayer radial dither aura behind anvil on overcharge or strike
      if (isOver || hammerFlash > 0) {
        pxDitherRadial(
          ctx,
          Math.round(BTN_CX),
          Math.round(faceY + 98),
          isOver ? 56 : 44,
          isOver ? '#FFE600' : '#FF9933',
          hammerFlash > 0 ? 0.36 : 0.20
        );
      }

      // Draw stepped pixel contact shadow + pixel Anvil centered inside button
      var anvilScale = 5;
      var anvilW = 16 * anvilScale; // 80
      var anvilX = Math.round(BTN_CX - anvilW / 2);
      var anvilY = Math.round(faceY + 78);
      pxContactShadow(ctx, Math.round(BTN_CX), anvilY + 45, 42, 6);
      drawSpriteGrid(ctx, SPRITE_ANVIL, anvilX, anvilY, anvilScale);

      // Impact glow strip right on top of anvil on strike
      if (hammerFlash > 0 || isOver) {
        ctx.fillStyle = hammerFlash > 0
          ? 'rgba(255, 255, 255, 0.85)'
          : 'rgba(255, 230, 0, ' + (0.28 + 0.25 * pulse).toFixed(3) + ')';
        ctx.fillRect(anvilX + 4, anvilY - 4, anvilW - 8, 5);
      }

      // Draw animated Turbo Hammer slamming down onto the anvil
      // Handle base pivots on the right; counter-clockwise rotation (-0.95 rad)
      // slams the hammer head dead-center onto the anvil top (x=180, y=faceY+78).
      var hammerPivotX = Math.round(BTN_CX + 38);
      var hammerPivotY = Math.round(faceY + 76);
      var idleBob = localTotalHits === 0 ? Math.sin(animTime * 8) * 0.1 : 0;
      var slamAngle;
      if (hammerAnim > 0.62) {
        // Peak impact frame: flat slam onto anvil surface
        slamAngle = -0.96;
      } else if (hammerAnim > 0) {
        // Crisp spring rebound back to raised ready angle
        var t = 1 - hammerAnim / 0.62;
        slamAngle = -0.96 + t * (0.22 - (-0.96));
      } else {
        slamAngle = 0.22 + idleBob;
      }

      ctx.save();
      ctx.translate(hammerPivotX, hammerPivotY);
      ctx.rotate(slamAngle);
      drawSpriteGrid(ctx, SPRITE_HAMMER, -30, -48, 5);
      ctx.restore();

      // Main action CTA label inside lower strip of button
      var ctaText = isOverheated
        ? 'BAS-BIRAK!'
        : isOver
          ? '\u26a1 VUR!  +' + HIT_POINTS_OVERCHARGE + ' x2'
          : 'VUR!  +' + HIT_POINTS_NORMAL;
      var ctaCol = isOverheated ? '#FF6688' : (isOver ? '#FFFFFF' : '#FFE600');
      drawText(ctx, ctaText, BTN_CX, faceY + faceH - 29, 15, ctaCol, 'center', '#090A14');

      // Subtitle showing press-and-release instruction or overheat warning
      var subText = isOverheated
        ? 'A\u015eIRI ISINDI!'
        : 'DOKUN / SPACE (BAS-BIRAK!)';
      var subCol = isOverheated ? '#FFE600' : (isOver ? '#FFE600' : '#B8C4EE');
      drawText(ctx, subText, BTN_CX, faceY + faceH - 12, 8.5, subCol, 'center', '#090A14');

      // First-time prompt pulse cue before first hit
      if (localTotalHits === 0 && elapsed < 4.0) {
        var cueAlpha = 0.45 + 0.55 * Math.sin(animTime * 9);
        ctx.globalAlpha = cueAlpha;
        drawText(ctx, 'HEMEN DOKUN!', BTN_CX, faceY + 38, 10, '#00FF9D', 'center', '#090A14');
        ctx.globalAlpha = 1;
      }

      // Foreground sparks inside button area
      for (var s = 0; s < sparks.length; s++) {
        var pt = sparks[s];
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    function renderBottomCards(ctx) {
      // Compute rankings sorted by score desc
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
      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        var cx = CARD_START_X + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var midX = cx + CARD_W / 2;
        var pColor = getPlayerColor(pl, i);
        var isOver = st && st.overchargeTimer > 0;
        var isFlashing = st && st.hitFlash > 0;
        var rank = rankMap[pl.id] || (i + 1);

        var cardBorder = isOver
          ? ((Math.floor(animTime * 16) % 2 === 0) ? '#FFE600' : '#FF9933')
          : isFlashing
            ? pColor
            : (pl.isLocal ? '#FF9933' : '#3A4478');
        var cardFill = isOver ? '#2B2012' : (isFlashing ? '#22274A' : '#1B1E38');

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top accent strip
        ctx.fillStyle = isOver ? '#FFE600' : pColor;
        ctx.fillRect(cx + 2, cy + 2, CARD_W - 4, 3);

        // Top row: rank + x2 badge (or mini crown if #1)
        var rankColor = rank === 1 ? '#FFE600' : (rank === 2 ? '#00F0FF' : '#9AA6D1');
        if (rank === 1) {
          drawSpriteGrid(ctx, SPRITE_CROWN, cx + 6, cy + 8, 1.8);
          drawText(ctx, '1', cx + 24, cy + 12, 9, '#FFE600', 'left', '#090A14');
        } else {
          drawText(ctx, '#' + rank, cx + 14, cy + 12, 9, rankColor, 'center', '#090A14');
        }

        if (isOver) {
          var badgeX = cx + CARD_W - 28;
          var badgeY = cy + 6;
          ctx.fillStyle = '#090A14';
          ctx.fillRect(badgeX - 1, badgeY - 1, 24, 13);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(badgeX, badgeY, 22, 11);
          drawText(ctx, 'x2', badgeX + 11, badgeY + 5.5, 8.5, '#090A14', 'center', null);
        } else {
          var bellCt = st ? st.bellCount : 0;
          if (bellCt > 0) {
            drawText(ctx, '\u2605' + bellCt, cx + CARD_W - 14, cy + 12, 8.5, '#FFE600', 'center', '#090A14');
          }
        }

        // Player Avatar (32x32 centered)
        var avSize = 32;
        var avX = Math.round(midX - avSize / 2);
        var avY = cy + 21;
        ctx.fillStyle = isOver ? '#FFE600' : '#0D0E1B';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, avSize);
        }

        // Player name
        var dispName = pl.isLocal ? 'SEN' : truncateName(pl.name, 7);
        drawText(
          ctx,
          dispName,
          midX,
          cy + 64,
          9,
          pl.isLocal ? '#FFE600' : '#F4F6FF',
          'center',
          '#090A14'
        );

        // Live score
        var scVal = st ? st.score : (Number(pl.score) || 0);
        var scColor = st && st.scoreFlash > 0
          ? st.scoreFlashColor
          : (isOver ? '#FFE600' : pColor);
        drawText(ctx, String(scVal), midX, cy + 79, 14, scColor, 'center', '#090A14');

        // Mini charge bar (0..20 or draining overcharge bar)
        var barW = 64;
        var bx = cx + 8;
        var by = cy + 90;
        var ratio = isOver
          ? clamp(st.overchargeTimer / OVERCHARGE_DURATION, 0, 1)
          : clamp((st ? st.charge : 0) / OVERCHARGE_TARGET, 0, 1);
        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(bx, by, barW, 6);
        ctx.fillStyle = isOver ? '#FFE600' : '#FF9933';
        ctx.fillRect(bx + 1, by + 1, Math.round((barW - 2) * ratio), 4);

        // Bottom role / difficulty / charge label
        var roleTag = isOver
          ? '\u26a1 x2 \u015eARJ'
          : pl.isBot
            ? (pl.difficulty === 'hard' ? 'ZOR' : (pl.difficulty === 'easy' ? 'KOLAY' : 'NORMAL'))
            : (pl.isLocal ? 'SEN' : 'OYN');
        var roleCol = isOver ? '#FFE600' : '#8E99C7';
        drawText(ctx, roleTag, midX, cy + 103, 7.5, roleCol, 'center', '#090A14');
      }
    }

    function render(ctx) {
      if (destroyed) return;
      ctx.imageSmoothingEnabled = false;
      if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
        window.PixelArt.enforceCrisp(ctx);
      }
      var localSt = ensureState(localId);
      var isOver = Boolean(localSt && localSt.overchargeTimer > 0);

      renderBackground(ctx, isOver);
      renderTopBand(ctx, localSt);
      renderBellColumns(ctx);
      renderBigButton(ctx, localSt);
      renderBottomCards(ctx);

      // Subtle screen edge flash on overcharge / bell celebration / overheat
      if (screenFlash > 0) {
        ctx.fillStyle = screenFlashColor === '#FF3366'
          ? 'rgba(255, 51, 102, ' + (screenFlash * 0.28).toFixed(3) + ')'
          : screenFlashColor === '#FF9933'
            ? 'rgba(255, 153, 51, ' + (screenFlash * 0.25).toFixed(3) + ')'
            : 'rgba(255, 230, 0, ' + (screenFlash * 0.22).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Render top shock rings that cross above button edge using stepped pixel circles
      for (var r = 0; r < shockRings.length; r++) {
        var ring = shockRings[r];
        if (ring.y >= BTN_Y - 12) continue;
        var alpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        pxStrokeCircle(ctx, Math.round(ring.x), Math.round(ring.y), Math.round(ring.r), ring.color, ring.thickness);
        ctx.restore();
      }
    }

    function destroy() {
      destroyed = true;
      detachKeyListeners();
      heldKeys = {};
      recentHitIntervals = [];
      overheatTimer = 0;
      shockRings = [];
      sparks = [];
      bgBolts = [];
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
