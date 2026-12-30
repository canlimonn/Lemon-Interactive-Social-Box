/* Lemon Interactive - Social Box
 * Mini Game 01: Limon Sinyali (Refleks)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'limon-sinyali';
  var GAME_NUMBER = '01';
  var GAME_TITLE = 'Limon Sinyali';
  var GAME_GENRE = 'Refleks';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = 'Limonlara h\u0131zl\u0131 dokun, bombadan ka\u00e7\u0131n!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // 3x3 Arcade Pixel Pad Grid Geometry (strictly inside x:[10..350], y:[8..630])
  var GRID_COLS = 3;
  var GRID_ROWS = 3;
  var PAD_COUNT = 9;
  var PAD_W = 98;
  var PAD_H = 108;
  var PAD_GAP = 12;
  var GRID_X = 21; // 21 + 3*98 + 2*12 = 339
  var GRID_Y = 111; // 111 + 3*108 + 2*12 = 459

  // Pixel Sprites (12x12 grids for crisp 32-bit arcade rendering)
  var SPRITE_LEMON_GOLD = {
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
      '.....KKGGK..',
      '....KGGDGK..',
      '..KKKYYYYKK.',
      '.KYYHHHHYYSK',
      'KYHWYYYYYYYK',
      'KYYYYYYYYYYK',
      'KYYKYYYYKYYK',
      'KYYKYYYYKYYK',
      'KYYYYKKYYYYK',
      '.KYYSSSSSSK.',
      '..KKSSSSKK..',
      '....KKKK....'
    ]
  };

  var SPRITE_LEMON_NEON = {
    palette: {
      K: '#0B0C18',
      C: '#00F0FF',
      H: '#FFFFFF',
      M: '#00FF9D',
      B: '#0088AA',
      Y: '#FFE600',
      P: '#B366FF'
    },
    rows: [
      '..Y..KKMMK..',
      '.Y..KMMCMK..',
      '..KKKCCCCKK.',
      '.KCCHHHHCCBK',
      'KCHWCCCCCCCK',
      'KCCYCCCCYCCK',
      'KCYKCCCCKYCK',
      'KCCCYYYYCCCK',
      'KCCCPPPPCCCK',
      '.KCCBBBBBBK.',
      '..KKBBBBKK..',
      '..Y.KKKK..Y.'
    ]
  };

  var SPRITE_BOMB = {
    palette: {
      K: '#0B0C18',
      R: '#FF3366',
      D: '#991133',
      M: '#3D2645',
      H: '#FF99B3',
      W: '#FFFFFF',
      Y: '#FFE600',
      O: '#FF6B35'
    },
    rows: [
      '.......YO...',
      '......KKY...',
      '.....KKO....',
      '...KKRRRRKK.',
      '..KRHRMMMRDK',
      '.KRHRMMMMMRK',
      '.KRMWRMMWRMK',
      '.KRMKRRKMRDK',
      '.KRRMRRMRRDK',
      '..KRRDDDDRK.',
      '...KKDDDDK..',
      '.....KKKK...'
    ]
  };

  var BOT_DIFF_CONFIG = {
    easy: { minMs: 520, maxMs: 920, errRate: 0.28 },
    normal: { minMs: 310, maxMs: 560, errRate: 0.16 },
    hard: { minMs: 190, maxMs: 360, errRate: 0.08 }
  };

  var KEY_TO_PAD = {
    '1': 0, '2': 1, '3': 2,
    '4': 3, '5': 4, '6': 5,
    '7': 6, '8': 7, '9': 8,
    q: 0, w: 1, e: 2,
    a: 3, s: 4, d: 5,
    z: 6, x: 7, c: 8
  };

  function getBoxHelper() {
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
        ctx.fillRect(rx + 2, ry + 4, rw, rh);
      }
      ctx.fillStyle = border || '#3E4782';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = fill || '#1B1E38';
      ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    };
  }

  function getTextHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      return window.LemonBox.drawPixelText;
    }
    return function (ctx, text, x, y, size, color, align, outlineColor) {
      var px = Math.round(size || 14);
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

  function drawSprite12(ctx, sprite, cx, cy, size, pulse) {
    var s = size * (pulse || 1);
    var cell = s / 12;
    var ox = cx - s / 2;
    var oy = cy - s / 2;
    var rows = sprite.rows;
    var pal = sprite.palette;
    for (var r = 0; r < 12; r++) {
      var row = rows[r];
      for (var c = 0; c < 12; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !ch) continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.floor(ox + c * cell),
          Math.floor(oy + r * cell),
          Math.ceil(cell + 0.15),
          Math.ceil(cell + 0.15)
        );
      }
    }
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : v > maxV ? maxV : v;
  }

  function createInstance(api) {
    var drawBox = getBoxHelper();
    var drawText = getTextHelper();
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;

    // Precompute pad rectangles
    var pads = [];
    for (var i = 0; i < PAD_COUNT; i++) {
      var col = i % GRID_COLS;
      var row = Math.floor(i / GRID_COLS);
      var px = GRID_X + col * (PAD_W + PAD_GAP);
      var py = GRID_Y + row * (PAD_H + PAD_GAP);
      pads.push({
        index: i,
        col: col,
        row: row,
        x: px,
        y: py,
        w: PAD_W,
        h: PAD_H,
        cx: px + PAD_W / 2,
        cy: py + PAD_H / 2,
        // Signal state
        type: null, // null | 'gold' | 'neon' | 'bomb'
        spawnedAt: 0,
        lifeLeft: 0,
        maxLife: 1,
        hitBy: {},
        botPlans: {},
        localCleared: false,
        baitTimer: 0,
        // Visual flash states
        pressAnim: 0,
        feedbackText: '',
        feedbackColor: '#FFE600',
        feedbackTimer: 0,
        // Recent bot/remote corner signal dots (max 4 entries)
        glows: []
      });
    }

    // Per-player stats (combo, last reaction ms, last pad hit for mini race bar)
    var pStats = {};
    for (var pi = 0; pi < players.length; pi++) {
      var pl = players[pi];
      pStats[pl.id] = {
        streak: 0,
        lastMs: 0,
        lastPad: -1,
        lastPadColor: pl.color || '#FFE600',
        lastHitTimer: 0,
        scoreFlash: 0,
        lastDelta: 0
      };
    }

    function ensureStat(pid, fallbackColor) {
      if (!pStats[pid]) {
        pStats[pid] = {
          streak: 0,
          lastMs: 0,
          lastPad: -1,
          lastPadColor: fallbackColor || '#FFE600',
          lastHitTimer: 0,
          scoreFlash: 0,
          lastDelta: 0
        };
      }
      return pStats[pid];
    }

    function findPlayer(pid) {
      for (var k = 0; k < players.length; k++) {
        if (players[k].id === pid) return players[k];
      }
      return null;
    }

    function getComboInfo(streak) {
      if (streak >= 6) return { mult: 3, bonus: 5, color: '#00F0FF', label: 'x3' };
      if (streak >= 3) return { mult: 2, bonus: 2, color: '#00FF9D', label: 'x2' };
      return { mult: 1, bonus: 0, color: '#FFE600', label: 'x1' };
    }

    // Match runtime state
    var elapsed = 0;
    var currentTimeLeft = duration;
    var animTime = 0;
    var spawnTimer = 0.25;
    var redFlash = 0;
    var cyanFlash = 0;
    var yellowFlash = 0;
    var missFlashPad = -1;
    var missFlashTimer = 0;
    var lastLocalMs = null;
    var hintText = 'HAZIR!';
    var hintColor = '#FFE600';
    var hintLockTimer = 0;
    var started = false;
    var destroyed = false;

    function getPhaseParams(timeLeft) {
      var used = clamp(duration - timeLeft, 0, duration);
      if (timeLeft <= 14) {
        // Final 14 seconds: FINAL TURU HIZI
        return {
          phase: 3,
          label: 'F\u0130NAL TURU HIZI!',
          color: '#FF3366',
          minActive: 3,
          maxActive: 5,
          spawnMin: 0.18,
          spawnMax: 0.32,
          goldLife: 0.74,
          neonLife: 0.58,
          bombLife: 1.05,
          bombChance: 0.48,
          neonChance: 0.24
        };
      }
      if (used >= 12) {
        // Mid phase (12s..26s)
        return {
          phase: 2,
          label: 'HIZLI TEMPO',
          color: '#00F0FF',
          minActive: 2,
          maxActive: 4,
          spawnMin: 0.28,
          spawnMax: 0.46,
          goldLife: 0.94,
          neonLife: 0.72,
          bombLife: 1.25,
          bombChance: 0.42,
          neonChance: 0.20
        };
      }
      // Warmup (0..12s)
      return {
        phase: 1,
        label: 'ISINMA TURU',
        color: '#00FF9D',
        minActive: 2,
        maxActive: 3,
        spawnMin: 0.44,
        spawnMax: 0.66,
        goldLife: 1.25,
        neonLife: 0.90,
        bombLife: 1.45,
        bombChance: 0.34,
        neonChance: 0.16
      };
    }

    function countActivePads() {
      var n = 0;
      for (var i = 0; i < PAD_COUNT; i++) {
        if (pads[i].type !== null && !pads[i].localCleared) n++;
      }
      return n;
    }

    function planBotActions(pad) {
      if (!isHost) return;
      pad.botPlans = {};
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var diff = BOT_DIFF_CONFIG[pl.difficulty] || BOT_DIFF_CONFIG.normal;
        var delayMs = diff.minMs + rng() * (diff.maxMs - diff.minMs);
        var delaySec = delayMs / 1000;
        var roll = rng();

        if (pad.type === 'bomb') {
          // Bots try to avoid bombs; error rate determines accidental tap
          var hitsBomb = roll < diff.errRate * 0.9;
          pad.botPlans[pl.id] = {
            willAct: hitsBomb,
            timer: delaySec + 0.06,
            done: false
          };
        } else {
          // Good lemon: misses with error rate, or if pad expires before bot reaction time
          var willMiss = roll < diff.errRate;
          pad.botPlans[pl.id] = {
            willAct: !willMiss,
            timer: Math.max(0.18, delaySec),
            done: false
          };
        }
      }
    }

    function spawnSignal(timeLeft, forcedType) {
      var free = [];
      for (var i = 0; i < PAD_COUNT; i++) {
        if (pads[i].type === null && pads[i].baitTimer <= 0) free.push(i);
      }
      if (free.length === 0) return false;

      var params = getPhaseParams(timeLeft);
      var pick = free[Math.floor(rng() * free.length)];
      var pad = pads[pick];

      var type = forcedType || 'gold';
      if (!forcedType) {
        var r = rng();
        if (r < params.bombChance) {
          type = 'bomb';
        } else if (r < params.bombChance + params.neonChance) {
          type = 'neon';
        } else {
          type = 'gold';
        }
      }

      // Avoid filling the entire active board with only bombs
      if (type === 'bomb') {
        var lemonActive = 0;
        for (var j = 0; j < PAD_COUNT; j++) {
          if ((pads[j].type === 'gold' || pads[j].type === 'neon') && !pads[j].localCleared) lemonActive++;
        }
        if (lemonActive === 0 && countActivePads() >= 1) {
          type = 'gold';
        }
      }

      var maxLife = params.goldLife;
      if (type === 'neon') maxLife = params.neonLife;
      else if (type === 'bomb') maxLife = params.bombLife;

      pad.type = type;
      pad.spawnedAt = elapsed;
      pad.lifeLeft = maxLife;
      pad.maxLife = maxLife;
      pad.hitBy = {};
      pad.botPlans = {};
      pad.localCleared = false;
      pad.baitTimer = 0;
      pad.pressAnim = 0.25;
      pad.feedbackText = '';
      pad.feedbackTimer = 0;
      pad.glows = [];

      planBotActions(pad);
      return true;
    }

    function spawnBaitBomb(pad, timeLeft) {
      var params = getPhaseParams(timeLeft);
      pad.type = 'bomb';
      pad.spawnedAt = elapsed;
      pad.lifeLeft = params.bombLife;
      pad.maxLife = params.bombLife;
      pad.hitBy = {};
      pad.botPlans = {};
      pad.localCleared = false;
      pad.baitTimer = 0;
      pad.pressAnim = 0.3;
      pad.feedbackText = '';
      pad.feedbackTimer = 0;
      pad.glows = [];

      planBotActions(pad);
      return true;
    }

    function maybeScheduleBaitBomb(pad, timeLeft) {
      var params = getPhaseParams(timeLeft);
      if (params.phase >= 2 && pad.baitTimer <= 0 && rng() < 0.35) {
        pad.baitTimer = 0.08;
      }
    }

    function pushPadGlow(pad, color, playerId, isBombHit) {
      pad.glows.push({
        color: color || '#00F0FF',
        playerId: playerId,
        isBomb: Boolean(isBombHit),
        life: 0.55,
        maxLife: 0.55
      });
      if (pad.glows.length > 4) {
        pad.glows.shift();
      }
    }

    function updateHintFromBoard() {
      if (hintLockTimer > 0) return;
      var hasNeon = false;
      var hasGold = false;
      var hasBomb = false;
      for (var i = 0; i < PAD_COUNT; i++) {
        var p = pads[i];
        if (!p.type || p.localCleared) continue;
        if (p.type === 'neon') hasNeon = true;
        else if (p.type === 'gold') hasGold = true;
        else if (p.type === 'bomb') hasBomb = true;
      }
      if (hasNeon) {
        hintText = 'S\u00dcPER!';
        hintColor = '#00F0FF';
      } else if (hasGold) {
        hintText = 'DOKUN!';
        hintColor = '#FFE600';
      } else if (hasBomb) {
        hintText = 'BOMBA!';
        hintColor = '#FF3366';
      } else {
        hintText = 'BEKLE...';
        hintColor = '#9AA6D1';
      }
    }

    function clearPadVisual(pad) {
      pad.type = null;
      pad.lifeLeft = 0;
      pad.maxLife = 1;
      pad.hitBy = {};
      pad.botPlans = {};
      pad.localCleared = false;
    }

    function resolveTap(padIndex, playerId, isLocalAction, isBotAction, clientMs) {
      if (padIndex < 0 || padIndex >= PAD_COUNT) return;
      var pad = pads[padIndex];
      var pl = findPlayer(playerId);
      var pColor = (pl && pl.color) || '#FFE600';
      var st = ensureStat(playerId, pColor);

      // Tapping an empty pad or a pad already cleared by the local player
      if (!pad.type || (pad.localCleared && isLocalAction)) {
        if (isLocalAction) {
          st.streak = 0;
          st.lastDelta = -4;
          st.scoreFlash = 0.42;
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, -4);
          }
          pad.pressAnim = 0.30;
          pad.feedbackText = '-4 BO\u015e!';
          pad.feedbackColor = '#FF3366';
          pad.feedbackTimer = 0.28;
          missFlashPad = padIndex;
          missFlashTimer = 0.24;
          redFlash = Math.max(redFlash, 0.22);
          if (api.popup) api.popup(pad.cx, pad.cy, '-4 BO\u015e!', '#FF3366');
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.shake) api.shake(3);
        } else if (isHost && !isBotAction) {
          st.streak = 0;
          st.lastDelta = -4;
          st.scoreFlash = 0.42;
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, -4);
          }
        }
        return;
      }

      // Already hit by this player during this spawn
      if (pad.hitBy[playerId]) return;
      pad.hitBy[playerId] = true;

      var reactMs = typeof clientMs === 'number' && clientMs > 0
        ? Math.round(clientMs)
        : Math.max(85, Math.round((elapsed - pad.spawnedAt) * 1000));

      st.lastMs = reactMs;
      st.lastPad = padIndex;
      st.lastPadColor = pColor;
      st.lastHitTimer = 0.72;

      var isBomb = pad.type === 'bomb';
      var isNeon = pad.type === 'neon';
      var delta = 0;

      if (isBomb) {
        delta = -15;
        st.streak = 0;
        st.lastDelta = delta;
        st.scoreFlash = 0.55;

        if (isHost || isLocalAction) {
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, delta);
          }
        }
        pushPadGlow(pad, '#FF3366', playerId, true);

        if (isLocalAction) {
          lastLocalMs = reactMs;
          redFlash = 0.42;
          pad.pressAnim = 0.45;
          pad.localCleared = true;
          pad.feedbackText = '-15 BOMBA';
          pad.feedbackColor = '#FF3366';
          pad.feedbackTimer = 0.42;
          hintText = 'BOMBA!';
          hintColor = '#FF3366';
          hintLockTimer = 0.52;
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.shake) api.shake(12);
          if (api.burst) api.burst(pad.cx, pad.cy, '#FF3366', 18);
          if (api.popup) api.popup(pad.cx, pad.cy - 14, '-15!', '#FF3366');
        } else if (isBotAction) {
          if (api.burst) api.burst(pad.x + pad.w - 14, pad.y + 14, '#FF3366', 6);
        }
      } else {
        // Gold or Neon Lemon
        var cInfo = getComboInfo(st.streak);
        var basePts = isNeon ? 25 : 10;
        delta = basePts + cInfo.bonus;
        st.streak += 1;
        var nextCombo = getComboInfo(st.streak);
        st.lastDelta = delta;
        st.scoreFlash = 0.52;

        if (isHost || isLocalAction) {
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, delta);
          }
        }
        pushPadGlow(pad, pColor, playerId, false);

        if (isLocalAction) {
          lastLocalMs = reactMs;
          pad.pressAnim = 0.36;
          pad.localCleared = true;
          pad.feedbackText = '+' + delta + ' ' + reactMs + 'ms';
          pad.feedbackColor = isNeon ? '#00F0FF' : '#FFE600';
          pad.feedbackTimer = 0.36;
          maybeScheduleBaitBomb(pad, currentTimeLeft);
          if (isNeon) {
            cyanFlash = 0.24;
            hintText = 'S\u00dcPER!';
            hintColor = '#00F0FF';
            hintLockTimer = 0.4;
          } else {
            yellowFlash = 0.14;
            if (nextCombo.mult > cInfo.mult) {
              hintText = 'KOMBO ' + nextCombo.label + '!';
              hintColor = nextCombo.color;
              hintLockTimer = 0.45;
            }
          }
          if (api.sfx) {
            if (isNeon || nextCombo.mult > cInfo.mult) {
              if (api.sfx.combo) api.sfx.combo(st.streak);
            } else if (api.sfx.good) {
              api.sfx.good();
            }
          }
          if (api.shake && isNeon) api.shake(4);
          if (api.burst) {
            api.burst(pad.cx, pad.cy, isNeon ? '#00F0FF' : '#FFE600', isNeon ? 18 : 12);
          }
          if (api.popup) {
            api.popup(
              pad.cx,
              pad.cy - 12,
              '+' + delta + (isNeon ? '!' : ''),
              isNeon ? '#00F0FF' : '#FFE600'
            );
            api.popup(pad.cx, pad.cy + 14, reactMs + 'ms', '#F4F6FF');
          }
        } else if (isBotAction) {
          // Subtle colored spark near pad edge when bot scores
          var slotIdx = pl && Number.isInteger(pl.slot) ? pl.slot : 1;
          var cornerX = slotIdx % 2 === 0 ? pad.x + 14 : pad.x + pad.w - 14;
          var cornerY = slotIdx < 2 ? pad.y + 14 : pad.y + pad.h - 14;
          if (api.burst) api.burst(cornerX, cornerY, pColor, 5);
        }
      }
    }

    function hitTestPad(x, y) {
      // Generous 5px padding around each pad for easy thumb hits
      var padSlop = 5;
      for (var i = 0; i < PAD_COUNT; i++) {
        var p = pads[i];
        if (
          x >= p.x - padSlop &&
          x <= p.x + p.w + padSlop &&
          y >= p.y - padSlop &&
          y <= p.y + p.h + padSlop
        ) {
          return i;
        }
      }
      return -1;
    }

    // Instance methods
    function start() {
      started = true;
      elapsed = 0;
      spawnTimer = 0.1;
      // Launch immediate opening signal so play starts snappy
      spawnSignal(duration, 'gold');
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      animTime += dt;
      if (!started) return;

      elapsed += dt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }
      if (redFlash > 0) redFlash = Math.max(0, redFlash - dt * 1.4);
      if (cyanFlash > 0) cyanFlash = Math.max(0, cyanFlash - dt * 1.8);
      if (yellowFlash > 0) yellowFlash = Math.max(0, yellowFlash - dt * 2.0);
      if (missFlashTimer > 0) missFlashTimer = Math.max(0, missFlashTimer - dt);
      if (hintLockTimer > 0) hintLockTimer = Math.max(0, hintLockTimer - dt);

      // Update per-player flash timers
      for (var sKey in pStats) {
        if (Object.prototype.hasOwnProperty.call(pStats, sKey)) {
          var st = pStats[sKey];
          if (st.lastHitTimer > 0) st.lastHitTimer = Math.max(0, st.lastHitTimer - dt);
          if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - dt);
        }
      }

      // Update active pads & bot AI timers
      for (var i = 0; i < PAD_COUNT; i++) {
        var pad = pads[i];
        if (pad.pressAnim > 0) pad.pressAnim = Math.max(0, pad.pressAnim - dt * 2.2);
        if (pad.feedbackTimer > 0) pad.feedbackTimer = Math.max(0, pad.feedbackTimer - dt);

        // Fade corner glows
        for (var g = pad.glows.length - 1; g >= 0; g--) {
          pad.glows[g].life -= dt;
          if (pad.glows[g].life <= 0) pad.glows.splice(g, 1);
        }

        // Bait-Bomb Trap delayed flash after 0.08s
        if (pad.baitTimer > 0) {
          pad.baitTimer -= dt;
          if (pad.baitTimer <= 0) {
            spawnBaitBomb(pad, currentTimeLeft);
            continue;
          }
        }

        if (!pad.type) continue;

        // Tick bots on Host (single-player is always Host)
        if (isHost) {
          for (var bKey in pad.botPlans) {
            if (!Object.prototype.hasOwnProperty.call(pad.botPlans, bKey)) continue;
            var plan = pad.botPlans[bKey];
            if (plan.done || !plan.willAct) continue;
            plan.timer -= dt;
            if (plan.timer <= 0) {
              plan.done = true;
              resolveTap(i, bKey, false, true);
            }
          }
        }

        pad.lifeLeft -= dt;
        if (pad.lifeLeft <= 0) {
          var wasLemon = pad.type === 'gold' || pad.type === 'neon';
          var wasUntappedByLocal = !pad.hitBy[localId] && !pad.localCleared;
          // If local player missed a good lemon (didn't tap it), break local combo gently
          if (wasLemon && wasUntappedByLocal) {
            var localStat = ensureStat(localId, '#FFE600');
            if (localStat.streak > 0) {
              localStat.streak = 0;
            }
          }
          clearPadVisual(pad);
          if (wasLemon && wasUntappedByLocal) {
            maybeScheduleBaitBomb(pad, currentTimeLeft);
          }
        }
      }

      // Spawner logic scaled by remaining time
      var params = getPhaseParams(currentTimeLeft);
      var activeCount = countActivePads();
      spawnTimer -= dt;

      if (activeCount < params.minActive) {
        spawnSignal(currentTimeLeft);
        spawnTimer = params.spawnMin + rng() * (params.spawnMax - params.spawnMin) * 0.65;
      } else if (spawnTimer <= 0) {
        if (activeCount < params.maxActive) {
          spawnSignal(currentTimeLeft);
        }
        spawnTimer = params.spawnMin + rng() * (params.spawnMax - params.spawnMin);
      }

      updateHintFromBoard();
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started) return;
      var pid = playerId || localId;
      var padIdx = hitTestPad(x, y);
      if (padIdx === -1) return;

      var isLocal = pid === localId;
      var pad = pads[padIdx];
      var reactMs = pad.type ? Math.max(85, Math.round((elapsed - pad.spawnedAt) * 1000)) : 0;

      resolveTap(padIdx, pid, isLocal, false, reactMs);

      // In online guest mode, forward action to host for authoritative sync
      if (!isHost && isLocal && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'TAP',
          padIndex: padIdx,
          clientMs: reactMs
        });
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;
      if (action.type === 'TAP' && typeof action.padIndex === 'number') {
        resolveTap(action.padIndex, playerId, false, false, action.clientMs);
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started) return;
      var k = String(key || '').toLowerCase();
      if (Object.prototype.hasOwnProperty.call(KEY_TO_PAD, k)) {
        var idx = KEY_TO_PAD[k];
        var pad = pads[idx];
        onPointerDown(pad.cx, pad.cy, localId);
      }
    }

    // Rendering helpers
    function renderBackground(ctx, timeLeft) {
      var params = getPhaseParams(timeLeft);
      // Deep indigo arcade backdrop
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Crisp pixel scanline grid pattern
      ctx.fillStyle = '#181B33';
      for (var gx = 0; gx < LOGICAL_W; gx += 24) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 24) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Subtle Final Round neon edge pulse
      if (params.phase === 3) {
        var pulse = 0.08 + 0.07 * Math.sin(animTime * 14);
        ctx.fillStyle = 'rgba(255, 51, 102, ' + pulse.toFixed(3) + ')';
        ctx.fillRect(0, 0, 6, LOGICAL_H);
        ctx.fillRect(LOGICAL_W - 6, 0, 6, LOGICAL_H);
      }

      // Ambient corner pixel stars
      ctx.fillStyle = '#2A305C';
      ctx.fillRect(16, 82, 4, 4);
      ctx.fillRect(340, 82, 4, 4);
      ctx.fillRect(16, 488, 4, 4);
      ctx.fillRect(340, 488, 4, 4);
    }

    function renderTopBand(ctx, timeLeft) {
      var localStat = ensureStat(localId, '#FFE600');
      var cInfo = getComboInfo(localStat.streak);
      var params = getPhaseParams(timeLeft);

      // Left Card: Combo Multiplier (x:12..116, y:10..68)
      var comboBorder = localStat.streak >= 3 ? cInfo.color : '#3E4782';
      drawBox(ctx, 12, 10, 104, 58, '#1B1E38', comboBorder, '#0A0B14');
      drawText(ctx, 'KOMBO', 64, 23, 10, '#9AA6D1', 'center', '#0A0B14');
      drawText(ctx, cInfo.label, 64, 44, 22, cInfo.color, 'center', '#0A0B14');
      // 3-step combo pip bar toward next tier
      var pipsTotal = localStat.streak >= 6 ? 3 : (localStat.streak % 3);
      var pipsFilled = localStat.streak >= 6 ? 3 : pipsTotal;
      for (var cp = 0; cp < 3; cp++) {
        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(36 + cp * 20, 56, 16, 6);
        ctx.fillStyle = cp < pipsFilled ? cInfo.color : '#2B3159';
        ctx.fillRect(37 + cp * 20, 57, 14, 4);
      }

      // Center Card: Live Signal Hint (x:124..236, y:10..68)
      var pulseBorder = Math.sin(animTime * 10) > 0 ? hintColor : '#3E4782';
      if (hintText === 'BOMBA!' || hintText === 'S\u00dcPER!') {
        pulseBorder = hintColor;
      }
      drawBox(ctx, 124, 10, 112, 58, '#161932', pulseBorder, '#0A0B14');
      drawText(ctx, 'S\u0130NYAL', 180, 23, 10, '#9AA6D1', 'center', '#0A0B14');
      var hSize = hintText.length > 7 ? 13 : 16;
      drawText(ctx, hintText, 180, 44, hSize, hintColor, 'center', '#0A0B14');
      // Mini status dot
      ctx.fillStyle = hintColor;
      ctx.fillRect(172, 57, 16, 4);

      // Right Card: Reaction Time ms (x:244..348, y:10..68)
      var msColor = '#9AA6D1';
      var msLabel = '---ms';
      if (lastLocalMs !== null) {
        msLabel = lastLocalMs + 'ms';
        if (lastLocalMs <= 360) msColor = '#00FF9D';
        else if (lastLocalMs <= 620) msColor = '#FFE600';
        else msColor = '#FF6B35';
      }
      drawBox(ctx, 244, 10, 104, 58, '#1B1E38', lastLocalMs !== null ? msColor : '#3E4782', '#0A0B14');
      drawText(ctx, 'TEPK\u0130', 296, 23, 10, '#9AA6D1', 'center', '#0A0B14');
      drawText(ctx, msLabel, 296, 45, 16, msColor, 'center', '#0A0B14');

      // Tempo Phase Strip (x:12..348, y:74..90)
      drawBox(ctx, 12, 74, 336, 17, '#15182F', '#2E3666', null);
      var pct = clamp(1 - (timeLeft / duration), 0, 1);
      ctx.fillStyle = params.color;
      ctx.fillRect(15, 77, Math.round(330 * pct), 11);
      drawText(ctx, params.label, 180, 82.5, 9, '#FFFFFF', 'center', '#090A14');
    }

    function renderGrid(ctx) {
      // Outer arcade bezel (x:12..348, y:97..489)
      drawBox(ctx, 12, 97, 336, 392, '#171A33', '#495499', '#090A14');

      // Corner screw pixels on arcade frame
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(17, 102, 4, 4);
      ctx.fillRect(339, 102, 4, 4);
      ctx.fillRect(17, 480, 4, 4);
      ctx.fillRect(339, 480, 4, 4);

      for (var i = 0; i < PAD_COUNT; i++) {
        renderPad(ctx, pads[i]);
      }

      // Legend bar inside bottom of arcade bezel (y:464..483)
      ctx.fillStyle = '#0F1226';
      ctx.fillRect(21, 464, 318, 18);
      // Altin dot
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(30, 469, 8, 8);
      drawText(ctx, '+10', 55, 473, 10, '#FFE600', 'center', '#090A14');
      // Neon dot
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(128, 469, 8, 8);
      drawText(ctx, 'NEON +25', 173, 473, 10, '#00F0FF', 'center', '#090A14');
      // Bomb dot
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(248, 469, 8, 8);
      drawText(ctx, 'BOMBA -15', 296, 473, 10, '#FF3366', 'center', '#090A14');
    }

    function renderPad(ctx, pad) {
      var px = pad.x;
      var py = pad.y;
      var pw = pad.w;
      var ph = pad.h;
      var pressOffset = pad.pressAnim > 0 ? Math.round(pad.pressAnim * 5) : 0;

      // Determine fill & border
      var fill = '#202446';
      var border = '#39427A';
      var shadow = '#0D0E1B';

      if (pad.type && !pad.localCleared) {
        var lifeRatio = clamp(pad.lifeLeft / pad.maxLife, 0, 1);
        var blinkFast = lifeRatio < 0.3 && Math.floor(animTime * 18) % 2 === 0;
        if (pad.type === 'gold') {
          fill = blinkFast ? '#4A3E0A' : '#332C0D';
          border = blinkFast ? '#FFF7A6' : '#FFE600';
        } else if (pad.type === 'neon') {
          fill = blinkFast ? '#0D4A59' : '#0B2F40';
          border = Math.floor(animTime * 16) % 2 === 0 ? '#00F0FF' : '#00FF9D';
        } else if (pad.type === 'bomb') {
          fill = blinkFast ? '#591125' : '#3B1020';
          border = blinkFast ? '#FF809F' : '#FF3366';
        }
      } else if (missFlashPad === pad.index && missFlashTimer > 0) {
        fill = '#4A1226';
        border = '#FF3366';
      } else if (pad.feedbackTimer > 0) {
        fill = '#1D2742';
        border = pad.feedbackColor;
      }

      // Draw pixel pad body
      drawBox(ctx, px, py + pressOffset, pw, ph - pressOffset, fill, border, shadow);

      // Subtle inner arcade socket lines when idle
      if (!pad.type || pad.localCleared) {
        ctx.fillStyle = '#2B315A';
        ctx.fillRect(px + 10, py + 10 + pressOffset, 8, 2);
        ctx.fillRect(px + 10, py + 10 + pressOffset, 2, 8);
        ctx.fillRect(px + pw - 18, py + 10 + pressOffset, 8, 2);
        ctx.fillRect(px + pw - 12, py + 10 + pressOffset, 2, 8);
        ctx.fillRect(px + 10, py + ph - 12, 8, 2);
        ctx.fillRect(px + 10, py + ph - 18, 2, 8);
        ctx.fillRect(px + pw - 18, py + ph - 12, 8, 2);
        ctx.fillRect(px + pw - 12, py + ph - 18, 2, 8);
      }

      // Active Signal Sprite & Lifetime Bar
      if (pad.type && !pad.localCleared) {
        var r = clamp(pad.lifeLeft / pad.maxLife, 0, 1);
        var pop = 1 + 0.06 * Math.sin(animTime * (pad.type === 'neon' ? 18 : 9) + pad.index);
        var sprite = SPRITE_LEMON_GOLD;
        var tag = '+10';
        var tagCol = '#FFE600';

        if (pad.type === 'neon') {
          sprite = SPRITE_LEMON_NEON;
          tag = '+25';
          tagCol = '#00F0FF';
        } else if (pad.type === 'bomb') {
          sprite = SPRITE_BOMB;
          tag = '-15';
          tagCol = '#FF3366';
        }

        // Glow square behind sprite
        ctx.fillStyle = pad.type === 'bomb'
          ? 'rgba(255,51,102,0.18)'
          : pad.type === 'neon'
            ? 'rgba(0,240,255,0.22)'
            : 'rgba(255,230,0,0.16)';
        ctx.fillRect(px + 14, py + 12 + pressOffset, pw - 28, 66);

        drawSprite12(ctx, sprite, pad.cx, py + 44 + pressOffset, 56, pop);

        // Point badge below sprite
        drawText(ctx, tag, pad.cx, py + 82 + pressOffset, 12, tagCol, 'center', '#090A14');

        // Countdown pixel bar along bottom edge of pad
        var barW = pw - 16;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(px + 8, py + ph - 12, barW, 6);
        ctx.fillStyle = tagCol;
        ctx.fillRect(px + 9, py + ph - 11, Math.round((barW - 2) * r), 4);
      } else if (pad.feedbackTimer > 0 && pad.feedbackText) {
        drawText(ctx, pad.feedbackText, pad.cx, pad.cy, 12, pad.feedbackColor, 'center', '#090A14');
      }

      // Draw bot / remote player corner glow indicators on this pad
      for (var g = 0; g < pad.glows.length; g++) {
        var gl = pad.glows[g];
        var alpha = clamp(gl.life / gl.maxLife, 0, 1);
        var pl = findPlayer(gl.playerId);
        var slot = pl && Number.isInteger(pl.slot) ? pl.slot : g;
        var gx = slot % 2 === 0 ? px + 7 : px + pw - 21;
        var gy = slot < 2 ? py + 7 : py + ph - 21;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Edge ring highlight
        ctx.fillStyle = gl.color;
        ctx.fillRect(gx, gy, 14, 14);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(gx + 3, gy + 3, 8, 8);
        // Quick colored corner frame tick
        ctx.fillRect(px + 3, py + 3, pw - 6, 3);
        ctx.restore();
      }
    }

    function renderMiniGridIndicator(ctx, x, y, activePadIdx, color, flashAlpha) {
      // 3x3 mini pixel indicator (14x14) showing which pad the player just hit
      ctx.fillStyle = '#0D0E1B';
      ctx.fillRect(x, y, 14, 14);
      for (var r = 0; r < 3; r++) {
        for (var c = 0; c < 3; c++) {
          var idx = r * 3 + c;
          var isHit = idx === activePadIdx && flashAlpha > 0.05;
          ctx.fillStyle = isHit ? color : '#2A315A';
          ctx.fillRect(x + 1 + c * 4, y + 1 + r * 4, 3, 3);
        }
      }
    }

    function renderBottomRaceBar(ctx) {
      // Outer area: y=498..628, x=12..348
      drawText(ctx, 'CANLI YARI\u015e', 16, 506, 10, '#FFE600', 'left', '#090A14');

      // Sort copy for live rank calculation
      var ranked = players.slice().sort(function (a, b) {
        return (b.score || 0) - (a.score || 0);
      });
      var rankMap = {};
      var maxScore = 20;
      for (var ri = 0; ri < ranked.length; ri++) {
        rankMap[ranked[ri].id] = ri + 1;
        if ((ranked[ri].score || 0) > maxScore) maxScore = ranked[ri].score;
      }

      if (ranked.length > 0) {
        var ldr = ranked[0];
        drawText(
          ctx,
          'L\u0130DER: ' + String(ldr.name || '').slice(0, 6),
          344,
          506,
          9,
          ldr.color || '#00FF9D',
          'right',
          '#090A14'
        );
      }

      // 4 equal cards: width 78, gap 8 -> 4*78 + 3*8 = 336 (x:12..348)
      var cardW = 78;
      var cardH = 110;
      var cardY = 516;
      var gap = 8;

      for (var i = 0; i < 4; i++) {
        var cx = 12 + i * (cardW + gap);
        var pl = players[i];
        if (!pl) {
          drawBox(ctx, cx, cardY, cardW, cardH, '#14172B', '#282F57', '#090A14');
          drawText(ctx, 'BO\u015e', cx + cardW / 2, cardY + cardH / 2, 10, '#4E5888', 'center');
          continue;
        }

        var st = ensureStat(pl.id, pl.color);
        var cInfo = getComboInfo(st.streak);
        var rank = rankMap[pl.id] || (i + 1);
        var isFlashing = st.lastHitTimer > 0.1;
        var cardBorder = pl.isLocal
          ? '#FFE600'
          : isFlashing
            ? (pl.color || '#00F0FF')
            : '#3A4478';
        var cardFill = isFlashing && pl.isBot ? '#232852' : '#1B1E38';

        drawBox(ctx, cx, cardY, cardW, cardH, cardFill, cardBorder, '#090A14');

        // Top row: rank pill + mini 3x3 bot/player tap pad signal
        var rankColor = rank === 1 ? '#FFE600' : rank === 2 ? '#00F0FF' : '#9AA6D1';
        drawText(ctx, '#' + rank, cx + 16, cardY + 12, 10, rankColor, 'center', '#090A14');
        renderMiniGridIndicator(
          ctx,
          cx + cardW - 20,
          cardY + 5,
          st.lastPad,
          pl.color || '#00F0FF',
          st.lastHitTimer / 0.72
        );

        // Avatar (28x28)
        var avX = Math.round(cx + (cardW - 28) / 2);
        var avY = cardY + 24;
        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(avX - 2, avY - 2, 32, 32);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, 28);
        }

        // Bot tap pulse dot overlay next to avatar
        if (isFlashing) {
          ctx.fillStyle = st.lastDelta < 0 ? '#FF3366' : (pl.color || '#00FF9D');
          ctx.fillRect(avX + 24, avY - 2, 8, 8);
        }

        // Name
        var labelName = String(pl.name || '').slice(0, 6);
        drawText(ctx, labelName, cx + cardW / 2, cardY + 63, 10, pl.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Score
        var scText = String(pl.score || 0);
        var scCol = st.scoreFlash > 0 ? (st.lastDelta < 0 ? '#FF3366' : '#00FF9D') : (pl.color || '#FFFFFF');
        drawText(ctx, scText, cx + cardW / 2, cardY + 77, 13, scCol, 'center', '#090A14');

        // Mini score progress bar + combo tag
        var barW = 62;
        var bx = cx + 8;
        var by = cardY + 87;
        var pct = clamp((pl.score || 0) / maxScore, 0, 1);
        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(bx, by, barW, 6);
        ctx.fillStyle = pl.color || '#FFE600';
        ctx.fillRect(bx + 1, by + 1, Math.round((barW - 2) * pct), 4);

        // Micro role / combo label at bottom of card
        var bottomTag = st.streak >= 3
          ? 'K ' + cInfo.label
          : pl.isBot
            ? (pl.difficulty === 'hard' ? 'ZOR' : pl.difficulty === 'easy' ? 'KOLAY' : 'NORM')
            : (pl.isLocal ? 'SEN' : 'OYN');
        var bottomCol = st.streak >= 3 ? cInfo.color : '#8E99C7';
        drawText(ctx, bottomTag, cx + cardW / 2, cardY + 101, 8, bottomCol, 'center', '#090A14');
      }
    }

    function render(ctx) {
      if (destroyed) return;
      var timeLeft = currentTimeLeft;

      renderBackground(ctx, timeLeft);
      renderTopBand(ctx, timeLeft);
      renderGrid(ctx);
      renderBottomRaceBar(ctx);

      // Screen edge flashes for tactile feedback
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.45).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (cyanFlash > 0) {
        ctx.fillStyle = 'rgba(0, 240, 255, ' + (cyanFlash * 0.22).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (yellowFlash > 0) {
        ctx.fillStyle = 'rgba(255, 230, 0, ' + (yellowFlash * 0.14).toFixed(3) + ')';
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
