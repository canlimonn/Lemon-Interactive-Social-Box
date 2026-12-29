/* Lemon Interactive - Social Box
 * Mini Game 12: Saat Bombasi (Tahmin)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'saat-bombasi';
  var GAME_NUMBER = '12';
  var GAME_TITLE = 'Saat Bombas\u0131';
  var GAME_GENRE = 'Tahmin';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = 'Saya\u00e7 gizlenince s\u0131f\u0131ra en yak\u0131n anda DURDUR! Ge\u00e7 kalan patlar.';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Round pacing & scoring constants
  var BOMB_MIN_TIME = 4.4;
  var BOMB_MAX_TIME = 6.2;
  var VISIBLE_RATIO = 0.42;
  var REVEAL_DURATION = 1.0;
  var TICK_INTERVAL = 0.5;

  var SCORE_PERFECT = 40;
  var SCORE_CLOSE = 28;
  var SCORE_SAFE = 18;
  var SCORE_EARLY = 8;
  var SCORE_COLD_BLOODED = 15;
  var PENALTY_EXPLODE = -12;

  var THRESHOLD_PERFECT = 0.25;
  var THRESHOLD_CLOSE = 0.60;
  var THRESHOLD_SAFE = 1.20;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var SCREEN_X = 16;
  var SCREEN_Y = 84;
  var SCREEN_W = 328;
  var SCREEN_H = 248;

  var LCD_X = 34;
  var LCD_Y = 202;
  var LCD_W = 292;
  var LCD_H = 88;

  var BTN_X = 20;
  var BTN_Y = 342;
  var BTN_W = 320;
  var BTN_H = 160;
  var BTN_CX = BTN_X + BTN_W / 2;
  var BTN_CY = BTN_Y + BTN_H / 2;

  var CARDS_Y = 515;
  var CARD_START_X = 11;
  var CARD_W = 80;
  var CARD_H = 110;
  var CARD_GAP = 6;

  // Generous mobile touch zone (bomb screen + giant stop button)
  var HIT_MIN_X = 10;
  var HIT_MAX_X = 350;
  var HIT_MIN_Y = 82;
  var HIT_MAX_Y = 508;

  var PLAYER_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // 16x16 Pixel Art: 32-bit Time Bomb Body
  var SPRITE_BOMB = {
    palette: {
      K: '#0A0B16',
      D: '#1E2340',
      M: '#343D69',
      L: '#5664A3',
      H: '#C4D2FF',
      B: '#B87822',
      Y: '#FFE600',
      R: '#FF3366',
      O: '#FF9933'
    },
    rows: [
      '......KKKK......',
      '.....KBBBBK.....',
      '.....KBYBYK.....',
      '....KKKKKKKK....',
      '...KMMLLLLMMK...',
      '..KMHHLLMMMMDK..',
      '.KMHHLMMMMMMMDK.',
      '.KMLMMMRRMMMMDK.',
      '.KMMMMRRRRMMMDK.',
      '.KMMMMRYYRMMMDK.',
      '.KMMMMRRRRMMMDK.',
      '.KMDMMMRRMMMDDK.',
      '..KMDDDDDDDDDK..',
      '...KDDDDDDDDK...',
      '....KKKKKKKK....',
      '................'
    ]
  };

  // 14x10 Pixel Art: Wire Cutters (Open)
  var SPRITE_CUTTERS_OPEN = {
    palette: {
      K: '#0B0C18',
      S: '#DCE6FF',
      M: '#8B9CC9',
      D: '#495782',
      Y: '#FFE600',
      O: '#FF9933',
      R: '#FF3366'
    },
    rows: [
      '..KK......KK..',
      '.KSSK....KSSK.',
      '..KSMK..KMSK..',
      '...KSMKKMSK...',
      '....KKYYKK....',
      '....KKYYKK....',
      '...KRROORRK...',
      '..KRRK..KRRK..',
      '.KRRK....KRRK.',
      '..KK......KK..'
    ]
  };

  // 14x10 Pixel Art: Wire Cutters (Closed / Snipped)
  var SPRITE_CUTTERS_CLOSED = {
    palette: {
      K: '#0B0C18',
      S: '#FFFFFF',
      M: '#9BB0E3',
      Y: '#FFE600',
      O: '#FF9933',
      R: '#FF3366'
    },
    rows: [
      '.....KKKK.....',
      '....KSSSSK....',
      '....KSMMSK....',
      '....KSMMSK....',
      '....KKYYKK....',
      '....KKYYKK....',
      '...KRROORRK...',
      '...KRRKKRRK...',
      '...KRRKKRRK...',
      '....KK..KK....'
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

  // 7-segment bitmasks: top(1), top-right(2), bot-right(4), bot(8), bot-left(16), top-left(32), mid(64)
  var SEG_MAP = {
    '0': 63,
    '1': 6,
    '2': 91,
    '3': 79,
    '4': 102,
    '5': 109,
    '6': 125,
    '7': 7,
    '8': 127,
    '9': 111,
    '-': 64
  };

  // Safe wrappers around window.LemonBox helpers
  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 3, ry + 3, rw, rh);
    }
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx, ry, rw, rh);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + (size || 12) + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round((size || 12) * 0.25));
      ctx.strokeStyle = outlineColor;
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawSprite(ctx, sprite, x, y, scale) {
    var s = scale || 2;
    var rows = sprite.rows;
    var pal = sprite.palette;
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function makeSeededRng(seedVal) {
    var s = (Number(seedVal) || 1234567) >>> 0;
    if (s === 0) s = 0x6d2b79f5;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function formatSec(sec) {
    var v = Math.max(0, Number(sec) || 0);
    return v.toFixed(2);
  }

  function shortName(name, maxLen) {
    var str = String(name || 'OYUNCU').trim();
    if (str.length <= maxLen) return str;
    return str.slice(0, maxLen - 1) + '.';
  }

  function evaluateStopTier(rem) {
    if (rem <= THRESHOLD_PERFECT) {
      return { points: SCORE_PERFECT, label: 'KUSURSUZ!', color: '#FFE600', tier: 4 };
    }
    if (rem <= THRESHOLD_CLOSE) {
      return { points: SCORE_CLOSE, label: '\u00c7OK YAKIN!', color: '#00FF9D', tier: 3 };
    }
    if (rem <= THRESHOLD_SAFE) {
      return { points: SCORE_SAFE, label: 'G\u00dcVENL\u0130!', color: '#00F0FF', tier: 2 };
    }
    return { points: SCORE_EARLY, label: 'ERKEN!', color: '#B366FF', tier: 1 };
  }

  function drawSevenSegDigit(ctx, ch, x, y, w, h, thick, litColor, ghostColor) {
    var mask = SEG_MAP[ch] || 0;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var t = Math.max(3, Math.round(thick));
    var halfH = Math.floor(rh / 2);

    var segs = [
      { bit: 1, sx: rx + t, sy: ry, sw: rw - t * 2, sh: t },
      { bit: 2, sx: rx + rw - t, sy: ry + t, sw: t, sh: halfH - t - 1 },
      { bit: 4, sx: rx + rw - t, sy: ry + halfH + 1, sw: t, sh: rh - halfH - t - 1 },
      { bit: 8, sx: rx + t, sy: ry + rh - t, sw: rw - t * 2, sh: t },
      { bit: 16, sx: rx, sy: ry + halfH + 1, sw: t, sh: rh - halfH - t - 1 },
      { bit: 32, sx: rx, sy: ry + t, sw: t, sh: halfH - t - 1 },
      { bit: 64, sx: rx + t, sy: ry + halfH - Math.floor(t / 2), sw: rw - t * 2, sh: t }
    ];

    for (var i = 0; i < segs.length; i++) {
      var sg = segs[i];
      var isLit = (mask & sg.bit) !== 0;
      ctx.fillStyle = isLit ? litColor : ghostColor;
      ctx.fillRect(sg.sx, sg.sy, sg.sw, sg.sh);
    }
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId || (players[0] ? players[0].id : 'local');
    var isHost = api.isHost !== false;
    var duration = Number(api.duration) || GAME_DURATION;

    // Separate deterministic RNGs: roundRng for identical bomb timers, botRng for bots, fxRng for particles
    var baseSeed = Number(api.seed) || 482912;
    var roundRng = makeSeededRng(baseSeed ^ 0x13579bdf);
    var botRng = typeof api.rng === 'function' ? api.rng : makeSeededRng(baseSeed ^ 0x2468ace1);
    var fxRng = makeSeededRng(baseSeed ^ 0x9e3779b9);

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Round state
    var roundNumber = 0;
    var phase = 'counting'; // 'counting' | 'reveal'
    var roundTarget = 5.20;
    var roundRemaining = 5.20;
    var roundElapsed = 0;
    var hiddenTriggered = false;
    var shutterProgress = 0; // 0 = open, 1 = closed
    var revealTimer = 0;
    var nextTickElapsed = TICK_INTERVAL;
    var tickPulse = 0;

    // Round reveal summary
    var coldBloodedIds = [];
    var coldBloodedName = '';
    var anyExplodedThisRound = false;
    var allExplodedThisRound = false;
    var bestStopThisRound = null;
    var localBestRem = null;

    // Visual feedback state
    var buttonPress = 0;
    var cutAnim = 0;
    var explosionAnim = 0;
    var screenFlash = 0;
    var screenFlashColor = '#FFE600';
    var sparks = [];
    var shockRings = [];
    var bgStars = [];

    for (var s = 0; s < 26; s++) {
      bgStars.push({
        x: Math.floor(fxRng() * LOGICAL_W),
        y: Math.floor(fxRng() * LOGICAL_H),
        size: fxRng() > 0.65 ? 3 : 2,
        speed: 8 + fxRng() * 14,
        phase: fxRng() * Math.PI * 2
      });
    }

    // Per-player state dictionary
    var states = {};

    function getPlayerObj(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getPlayerColor(pl, idx) {
      if (pl && pl.color) return pl.color;
      return PLAYER_COLORS[idx % PLAYER_COLORS.length];
    }

    function createPlayerState(pl, idx) {
      return {
        id: pl.id,
        slotIndex: idx,
        score: Number(pl.score) || 0,
        lastSeenApiScore: Number(pl.score) || 0,
        scoreFlash: 0,
        scoreFlashColor: '#FFE600',
        stopped: false,
        exploded: false,
        stopRem: null,
        stopTier: null,
        wonColdBlooded: false,
        botWillExplode: false,
        botTargetRem: 0.5,
        cardPulse: 0
      };
    }

    function ensureState(pid) {
      if (states[pid]) return states[pid];
      var pl = getPlayerObj(pid);
      if (!pl) return null;
      var idx = players.indexOf(pl);
      states[pid] = createPlayerState(pl, idx >= 0 ? idx : 0);
      return states[pid];
    }

    function getCardCenterX(slotIdx) {
      var count = Math.min(4, Math.max(1, players.length));
      var totalW = count * CARD_W + (count - 1) * CARD_GAP;
      var startX = Math.round((LOGICAL_W - totalW) / 2);
      return startX + slotIdx * (CARD_W + CARD_GAP) + CARD_W / 2;
    }

    function getCardX(slotIdx) {
      var count = Math.min(4, Math.max(1, players.length));
      var totalW = count * CARD_W + (count - 1) * CARD_GAP;
      var startX = Math.round((LOGICAL_W - totalW) / 2);
      return startX + slotIdx * (CARD_W + CARD_GAP);
    }

    function spawnSparks(x, y, color, count, speedScale) {
      var spdMul = speedScale || 1;
      for (var i = 0; i < count; i++) {
        var ang = fxRng() * Math.PI * 2;
        var spd = (55 + fxRng() * 145) * spdMul;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: fxRng() > 0.45 ? 4 : 3,
          color: color,
          life: 0.25 + fxRng() * 0.30,
          maxLife: 0.55
        });
      }
    }

    function spawnShockRing(x, y, maxR, color, thickness) {
      shockRings.push({
        x: x,
        y: y,
        r: 12,
        maxR: maxR,
        color: color,
        thickness: thickness || 4,
        life: 0.32,
        maxLife: 0.32
      });
    }

    function planBotForRound(pl, st, targetTime) {
      var diff = String(pl.difficulty || 'normal').toLowerCase();
      var roll = botRng();

      if (diff === 'easy') {
        // Easy: 22% explosion, otherwise early or inaccurate stop
        if (roll < 0.22) {
          st.botWillExplode = true;
          st.botTargetRem = -0.1;
        } else {
          st.botWillExplode = false;
          var easyRoll = botRng();
          if (easyRoll < 0.52) {
            // Early stop (1.22s .. 2.45s)
            st.botTargetRem = clamp(1.22 + botRng() * 1.23, 1.21, targetTime * 0.78);
          } else {
            // Inaccurate mid/late stop (0.35s .. 1.22s)
            st.botTargetRem = clamp(0.35 + botRng() * 0.87, 0.32, targetTime * 0.55);
          }
        }
      } else if (diff === 'hard') {
        // Hard: 6% explosion, otherwise crisp 0.08s..0.52s
        if (roll < 0.06) {
          st.botWillExplode = true;
          st.botTargetRem = -0.1;
        } else {
          st.botWillExplode = false;
          st.botTargetRem = clamp(0.08 + botRng() * 0.44, 0.06, targetTime * 0.45);
        }
      } else {
        // Normal: 12% explosion, otherwise 0.25s..0.95s
        if (roll < 0.12) {
          st.botWillExplode = true;
          st.botTargetRem = -0.1;
        } else {
          st.botWillExplode = false;
          st.botTargetRem = clamp(0.25 + botRng() * 0.70, 0.24, targetTime * 0.55);
        }
      }
    }

    function generateBombDuration() {
      var raw = BOMB_MIN_TIME + roundRng() * (BOMB_MAX_TIME - BOMB_MIN_TIME);
      return Math.round(raw * 100) / 100;
    }

    function startNextRound(forcedTarget, forcedRoundNum) {
      roundNumber = typeof forcedRoundNum === 'number' ? forcedRoundNum : (roundNumber + 1);
      roundTarget = typeof forcedTarget === 'number' ? forcedTarget : generateBombDuration();
      roundRemaining = roundTarget;
      roundElapsed = 0;
      phase = 'counting';
      hiddenTriggered = false;
      shutterProgress = 0;
      revealTimer = 0;
      nextTickElapsed = TICK_INTERVAL;
      tickPulse = 1.0;

      coldBloodedIds = [];
      coldBloodedName = '';
      anyExplodedThisRound = false;
      allExplodedThisRound = false;
      bestStopThisRound = null;
      cutAnim = 0;
      explosionAnim = 0;

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;
        st.slotIndex = i;
        st.stopped = false;
        st.exploded = false;
        st.stopRem = null;
        st.stopTier = null;
        st.wonColdBlooded = false;
        st.cardPulse = 0;
        if (isHost && pl.isBot) {
          planBotForRound(pl, st, roundTarget);
        }
      }

      if (api.sfx && typeof api.sfx.tick === 'function') {
        api.sfx.tick();
      }

      if (isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'round_start',
          round: roundNumber,
          target: roundTarget
        });
      }
    }

    function applyScoreDelta(playerId, delta, flashColor) {
      var st = ensureState(playerId);
      if (!st) return;
      st.score += delta;
      st.scoreFlash = 0.55;
      st.scoreFlashColor = flashColor || (delta >= 0 ? '#00FF9D' : '#FF3366');
      if (isHost && typeof api.addScore === 'function') {
        api.addScore(playerId, delta);
      }
    }

    function applyPlayerStop(playerId, remVal, awardScore) {
      if (destroyed || !started || phase !== 'counting') return false;
      var st = ensureState(playerId);
      if (!st || st.stopped || st.exploded) return false;

      var clampedRem = clamp(Number(remVal), 0.01, roundTarget);
      var tier = evaluateStopTier(clampedRem);

      st.stopped = true;
      st.exploded = false;
      st.stopRem = clampedRem;
      st.stopTier = tier;
      st.cardPulse = 1.0;

      if (awardScore) {
        applyScoreDelta(playerId, tier.points, tier.color);
      } else {
        st.scoreFlash = 0.45;
        st.scoreFlashColor = tier.color;
      }

      var isLocal = playerId === localId;
      var cardX = getCardCenterX(clamp(st.slotIndex, 0, 3));

      if (isLocal) {
        if (localBestRem === null || clampedRem < localBestRem) {
          localBestRem = clampedRem;
        }
        buttonPress = 1.0;
        cutAnim = 1.0;
        screenFlash = Math.max(screenFlash, 0.24);
        screenFlashColor = tier.color;

        spawnShockRing(BTN_CX, BTN_CY - 20, 108, tier.color, 5);
        spawnSparks(110, 152, tier.color, 14, 1.1);
        spawnSparks(BTN_CX, BTN_Y + 46, '#FFE600', 10, 0.9);

        if (typeof api.burst === 'function') {
          api.burst(BTN_CX, BTN_Y + 52, tier.color, 18);
          api.burst(110, 152, '#FFE600', 10);
        }
        if (typeof api.popup === 'function') {
          api.popup(BTN_CX, BTN_Y - 6, '+' + tier.points + ' ' + tier.label, tier.color);
        }
        if (typeof api.shake === 'function') {
          api.shake(tier.tier >= 3 ? 3.5 : 2.0);
        }
        if (api.sfx) {
          if (tier.tier === 4 && typeof api.sfx.combo === 'function') {
            api.sfx.combo(3);
          } else if (typeof api.sfx.good === 'function') {
            api.sfx.good();
          } else if (typeof api.sfx.tap === 'function') {
            api.sfx.tap();
          }
        }
      } else {
        // Subtle spark over other player's card
        spawnSparks(cardX, CARDS_Y + 12, '#00FF9D', 5, 0.65);
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
      }

      if (isHost && !isLocal && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'player_stop',
          targetId: playerId,
          rem: Math.round(clampedRem * 1000) / 1000,
          round: roundNumber
        });
      }

      return true;
    }

    function checkAllPlayersStopped() {
      if (players.length === 0) return false;
      for (var i = 0; i < players.length; i++) {
        var st = ensureState(players[i].id);
        if (st && !st.stopped && !st.exploded) {
          return false;
        }
      }
      return true;
    }

    function enterRevealPhase(hitZero, syncedResults) {
      if (phase === 'reveal') return;
      phase = 'reveal';
      revealTimer = REVEAL_DURATION;
      anyExplodedThisRound = false;
      coldBloodedIds = [];
      coldBloodedName = '';
      bestStopThisRound = null;

      // Apply synced results from Host when Guest receives round_reveal
      if (!isHost && syncedResults && typeof syncedResults === 'object') {
        for (var i = 0; i < players.length; i++) {
          var plSync = players[i];
          var stSync = ensureState(plSync.id);
          var res = syncedResults[plSync.id];
          if (!stSync || !res) continue;
          stSync.stopped = !!res.stopped;
          stSync.exploded = !!res.exploded;
          stSync.stopRem = typeof res.rem === 'number' ? res.rem : stSync.stopRem;
          stSync.wonColdBlooded = !!res.cb;
          if (stSync.stopped && !stSync.exploded && stSync.stopRem !== null) {
            stSync.stopTier = evaluateStopTier(stSync.stopRem);
          }
        }
      }

      var localExploded = false;
      var minRem = Infinity;
      var survivorCount = 0;

      // Step 1: Process explosions for anyone who failed to stop before 0.00
      for (var j = 0; j < players.length; j++) {
        var pl = players[j];
        var st = ensureState(pl.id);
        if (!st) continue;

        if (!st.stopped && !st.exploded) {
          st.exploded = true;
          st.stopRem = 0;
          st.cardPulse = 1.0;
          if (isHost) {
            applyScoreDelta(pl.id, PENALTY_EXPLODE, '#FF3366');
          } else {
            st.scoreFlash = 0.65;
            st.scoreFlashColor = '#FF3366';
          }
        }

        if (st.exploded) {
          anyExplodedThisRound = true;
          if (pl.id === localId) {
            localExploded = true;
          }
        } else if (st.stopped && typeof st.stopRem === 'number') {
          survivorCount += 1;
          if (st.stopRem < minRem) {
            minRem = st.stopRem;
          }
        }
      }

      allExplodedThisRound = survivorCount === 0;
      bestStopThisRound = survivorCount > 0 ? minRem : null;

      // Step 2: Award +15 Cold-Blooded bonus to closest survivor(s)
      var localWonColdBlooded = false;
      if (survivorCount > 0) {
        for (var k = 0; k < players.length; k++) {
          var plW = players[k];
          var stW = ensureState(plW.id);
          if (!stW || !stW.stopped || stW.exploded) continue;
          if (Math.abs(stW.stopRem - minRem) <= 0.0015 || stW.wonColdBlooded) {
            stW.wonColdBlooded = true;
            coldBloodedIds.push(plW.id);
            if (!coldBloodedName) {
              coldBloodedName = shortName(plW.name, 9);
            }
            if (isHost) {
              applyScoreDelta(plW.id, SCORE_COLD_BLOODED, '#FFE600');
            }
            if (plW.id === localId) {
              localWonColdBlooded = true;
            }
            var winCardX = getCardCenterX(clamp(stW.slotIndex, 0, 3));
            spawnSparks(winCardX, CARDS_Y + 8, '#FFE600', 10, 0.9);
          }
        }
      }

      // Step 3: Trigger dramatic audio & visual FX
      if (anyExplodedThisRound || hitZero) {
        if (anyExplodedThisRound) {
          explosionAnim = 1.0;
          screenFlash = 0.55;
          screenFlashColor = '#FF3366';
          spawnShockRing(180, 152, 138, '#FF3366', 6);
          spawnShockRing(180, 152, 95, '#FFE600', 4);
          spawnSparks(180, 152, '#FF3366', 24, 1.45);
          spawnSparks(180, 152, '#FFE600', 18, 1.25);
          spawnSparks(180, 152, '#FF9933', 14, 1.1);

          if (typeof api.burst === 'function') {
            api.burst(180, 152, '#FF3366', 26);
            api.burst(180, 152, '#FFE600', 18);
          }
          if (typeof api.shake === 'function') {
            api.shake(9);
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
          if (localExploded && typeof api.popup === 'function') {
            api.popup(180, 224, '\ud83d\udca5 PATLADI! -12', '#FF3366');
          }
        }
      }

      if (localWonColdBlooded) {
        screenFlash = Math.max(screenFlash, 0.30);
        screenFlashColor = '#FFE600';
        if (typeof api.burst === 'function') {
          api.burst(180, 246, '#FFE600', 20);
        }
        if (typeof api.popup === 'function') {
          api.popup(180, 186, '+15 SO\u011eUKKANLI!', '#FFE600');
        }
        if (!localExploded && api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(2);
        }
      }

      // Broadcast reveal snapshot from Host so Guests stay synchronized
      if (isHost && typeof api.sendAction === 'function') {
        var payload = {};
        for (var m = 0; m < players.length; m++) {
          var pm = players[m];
          var stm = ensureState(pm.id);
          if (!stm) continue;
          payload[pm.id] = {
            stopped: stm.stopped,
            exploded: stm.exploded,
            rem: stm.stopRem !== null ? Math.round(stm.stopRem * 1000) / 1000 : 0,
            cb: stm.wonColdBlooded
          };
        }
        api.sendAction({
          type: 'round_reveal',
          round: roundNumber,
          hitZero: !!hitZero,
          results: payload
        });
      }
    }

    function handleLocalStop() {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (phase !== 'counting') return;
      var localSt = ensureState(localId);
      if (!localSt || localSt.stopped || localSt.exploded) return;

      var rem = clamp(roundRemaining, 0.01, roundTarget);
      var roundedRem = Math.round(rem * 1000) / 1000;

      if (isHost) {
        applyPlayerStop(localId, roundedRem, true);
        if (checkAllPlayersStopped()) {
          enterRevealPhase(false, null);
        }
      } else {
        if (typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'stop',
            rem: roundedRem,
            round: roundNumber
          });
        }
        applyPlayerStop(localId, roundedRem, false);
        if (checkAllPlayersStopped()) {
          enterRevealPhase(false, null);
        }
      }
    }

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      roundNumber = 0;
      localBestRem = null;
      sparks = [];
      shockRings = [];

      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }

      startNextRound();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient drifting background pixels
      for (var b = 0; b < bgStars.length; b++) {
        var stBg = bgStars[b];
        stBg.y -= stBg.speed * safeDt;
        if (stBg.y < -4) {
          stBg.y = LOGICAL_H + 4;
          stBg.x = Math.floor(fxRng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay UI animation timers
      if (buttonPress > 0) buttonPress = Math.max(0, buttonPress - safeDt * 7.5);
      if (cutAnim > 0) cutAnim = Math.max(0, cutAnim - safeDt * 3.2);
      if (explosionAnim > 0) explosionAnim = Math.max(0, explosionAnim - safeDt * 1.35);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 1.8);
      if (tickPulse > 0) tickPulse = Math.max(0, tickPulse - safeDt * 3.4);

      // Update expanding shock rings
      for (var r = shockRings.length - 1; r >= 0; r--) {
        var ring = shockRings[r];
        ring.life -= safeDt;
        var prog = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.r = 12 + (ring.maxR - 12) * prog;
        if (ring.life <= 0) shockRings.splice(r, 1);
      }

      // Update pixel sparks
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var pt = sparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 290 * safeDt;
        if (pt.life <= 0) sparks.splice(sp, 1);
      }

      // Sync player scores & decay per-card visual timers
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;
        st.slotIndex = i;

        var apiScore = Number(pl.score);
        if (!isNaN(apiScore)) {
          if (!isHost && apiScore !== st.lastSeenApiScore) {
            var diff = apiScore - st.lastSeenApiScore;
            st.scoreFlash = 0.45;
            st.scoreFlashColor = diff > 0 ? '#00FF9D' : '#FF3366';
          }
          st.score = apiScore;
          st.lastSeenApiScore = apiScore;
        }

        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);
        if (st.cardPulse > 0) st.cardPulse = Math.max(0, st.cardPulse - safeDt * 2.5);
      }

      if (currentTimeLeft <= 0) return;

      // Active bomb round state machine
      if (phase === 'counting') {
        roundElapsed += safeDt;
        roundRemaining = Math.max(0, roundTarget - roundElapsed);

        var progress = roundTarget > 0 ? (roundElapsed / roundTarget) : 1;

        // Visible phase rhythmic ticks (first 42%)
        if (progress < VISIBLE_RATIO) {
          shutterProgress = Math.max(0, shutterProgress - safeDt * 7.0);
          if (roundElapsed >= nextTickElapsed) {
            nextTickElapsed += TICK_INTERVAL;
            tickPulse = 1.0;
            if (api.sfx && typeof api.sfx.tick === 'function') {
              api.sfx.tick();
            }
          }
        } else {
          // Shutter slams closed for remaining 58%
          if (!hiddenTriggered) {
            hiddenTriggered = true;
            if (api.sfx && typeof api.sfx.tap === 'function') {
              api.sfx.tap();
            }
            if (typeof api.shake === 'function') {
              api.shake(1.8);
            }
            spawnSparks(LCD_X + 12, LCD_Y + LCD_H / 2, '#FFE600', 4, 0.5);
            spawnSparks(LCD_X + LCD_W - 12, LCD_Y + LCD_H / 2, '#FFE600', 4, 0.5);
          }
          shutterProgress = Math.min(1, shutterProgress + safeDt * 6.5);
        }

        // Fuse sparks while counting down
        if (fxRng() < safeDt * 28) {
          var fusePos = getFuseTipPosition(clamp(progress, 0, 1));
          sparks.push({
            x: fusePos.x,
            y: fusePos.y,
            vx: (fxRng() - 0.5) * 90,
            vy: -30 - fxRng() * 65,
            size: fxRng() > 0.5 ? 3 : 2,
            color: fxRng() > 0.45 ? '#FFE600' : '#FF9933',
            life: 0.16 + fxRng() * 0.18,
            maxLife: 0.34
          });
        }

        // Host runs Bot AI decisions
        if (isHost) {
          for (var bi = 0; bi < players.length; bi++) {
            var bPl = players[bi];
            if (!bPl.isBot) continue;
            var bSt = ensureState(bPl.id);
            if (!bSt || bSt.stopped || bSt.exploded) continue;
            if (!bSt.botWillExplode && roundRemaining <= bSt.botTargetRem && roundRemaining > 0) {
              applyPlayerStop(bPl.id, roundRemaining, true);
            }
          }
        }

        // Transition immediately if all players stopped or countdown reached 0.00
        if (checkAllPlayersStopped()) {
          enterRevealPhase(false, null);
        } else if (roundRemaining <= 0) {
          roundRemaining = 0;
          enterRevealPhase(true, null);
        }
      } else if (phase === 'reveal') {
        shutterProgress = Math.max(0, shutterProgress - safeDt * 6.5);
        revealTimer -= safeDt;
        if (revealTimer <= 0 && currentTimeLeft > 0.05) {
          startNextRound();
        }
      }
    }

    function getFuseTipPosition(progress) {
      // Smooth segmented fuse path from (268, 114) down-left into bomb cap (180, 122)
      var pts = [
        { x: 268, y: 112 },
        { x: 250, y: 106 },
        { x: 228, y: 118 },
        { x: 204, y: 108 },
        { x: 184, y: 120 }
      ];
      var totalSegs = pts.length - 1;
      var scaled = clamp(progress, 0, 1) * totalSegs;
      var idx = Math.min(totalSegs - 1, Math.floor(scaled));
      var frac = scaled - idx;
      return {
        x: pts[idx].x + (pts[idx + 1].x - pts[idx].x) * frac,
        y: pts[idx].y + (pts[idx + 1].y - pts[idx].y) * frac,
        pts: pts,
        segIndex: idx,
        frac: frac
      };
    }

    function getRankLeaderId() {
      var bestId = null;
      var bestScore = -999999;
      for (var i = 0; i < players.length; i++) {
        var st = ensureState(players[i].id);
        var sc = st ? st.score : (Number(players[i].score) || 0);
        if (sc > bestScore) {
          bestScore = sc;
          bestId = players[i].id;
        }
      }
      return bestScore > 0 ? bestId : null;
    }

    function renderBackground(ctx) {
      // Deep indigo night base
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle 32-bit pixel grid
      ctx.fillStyle = '#171932';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Drifting ambient neon dust
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.16 + 0.16 * Math.sin(animTime * 2.6 + st.phase);
        ctx.fillStyle = i % 3 === 0
          ? 'rgba(255, 230, 0, ' + alpha.toFixed(2) + ')'
          : (i % 3 === 1
            ? 'rgba(0, 240, 255, ' + alpha.toFixed(2) + ')'
            : 'rgba(179, 102, 255, ' + alpha.toFixed(2) + ')');
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }
    }

    function renderTopBand(ctx) {
      var borderCol = phase === 'reveal'
        ? (anyExplodedThisRound ? '#FF3366' : '#00FF9D')
        : (hiddenTriggered ? '#FF3366' : '#FFE600');

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', borderCol, '#090A14');

      // Subtle center divider line
      ctx.fillStyle = '#2B315A';
      ctx.fillRect(TOP_X + 8, TOP_Y + 34, TOP_W - 16, 2);

      // Row 1: BOMBA #N (left) & EN İYİ: -- (right)
      drawText(ctx, 'BOMBA #' + Math.max(1, roundNumber), TOP_X + 12, TOP_Y + 20, 12, '#FFE600', 'left', '#0A0B16');

      var bestText = localBestRem !== null
        ? ('EN \u0130Y\u0130: ' + formatSec(localBestRem) + 's')
        : 'EN \u0130Y\u0130: --';
      drawText(ctx, bestText, TOP_X + TOP_W - 12, TOP_Y + 20, 10, '#00FF9D', 'right', '#0A0B16');

      // Row 2: HEDEF: X.XXs (left) & live phase tag (right)
      drawText(ctx, 'HEDEF: ' + formatSec(roundTarget) + 's', TOP_X + 12, TOP_Y + 50, 10, '#00F0FF', 'left', '#0A0B16');

      var phaseLabel = 'SAYA\u00c7 A\u00c7IK';
      var phaseCol = '#00FF9D';
      if (phase === 'reveal') {
        phaseLabel = anyExplodedThisRound ? '\ud83d\udca5 PATLAMA!' : 'TUR A\u00c7ILI\u015eI';
        phaseCol = anyExplodedThisRound ? '#FF3366' : '#FFE600';
      } else if (hiddenTriggered) {
        var blink = Math.floor(animTime * 6) % 2 === 0;
        phaseLabel = 'SAYA\u00c7 G\u0130ZL\u0130!';
        phaseCol = blink ? '#FF3366' : '#FFE600';
      }
      drawText(ctx, phaseLabel, TOP_X + TOP_W - 12, TOP_Y + 50, 9, phaseCol, 'right', '#0A0B16');
    }

    function renderHazardBar(ctx, x, y, w, h) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.fillStyle = '#181A2E';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFE600';
      for (var sx = x - h; sx < x + w + h; sx += 16) {
        ctx.beginPath();
        ctx.moveTo(sx, y + h);
        ctx.lineTo(sx + 8, y + h);
        ctx.lineTo(sx + 8 + h, y);
        ctx.lineTo(sx + h, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function renderWires(ctx, localStopped) {
      var wireColors = ['#FF3366', '#FFE600', '#00F0FF', '#00FF9D'];
      var baseX = SCREEN_X + 16;
      var termW = 24;
      var termY = 122;
      var termH = 60;

      // Left wire terminal box
      drawBox(ctx, baseX, termY, termW, termH, '#14172B', '#48548A');

      for (var i = 0; i < 4; i++) {
        var wy = termY + 10 + i * 13;
        var col = wireColors[i];

        // Terminal pin
        ctx.fillStyle = col;
        ctx.fillRect(baseX + termW - 6, wy - 2, 6, 6);

        if (localStopped) {
          // Severed wire left stub
          ctx.fillStyle = col;
          ctx.fillRect(baseX + termW, wy, 34, 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(baseX + termW + 33, wy, 3, 4);

          // Severed wire right stub entering bomb
          ctx.fillStyle = col;
          ctx.fillRect(122, wy, 28, 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(120, wy, 3, 4);

          // Subtle electric arc sparks across gap
          if (Math.floor(animTime * 12 + i) % 3 === 0) {
            ctx.fillStyle = '#00F0FF';
            ctx.fillRect(98 + (i % 2) * 8, wy - 2, 4, 4);
          }
        } else {
          // Intact connected neon cable from terminal to bomb
          ctx.fillStyle = '#0A0B16';
          ctx.fillRect(baseX + termW, wy - 1, 96, 6);
          ctx.fillStyle = col;
          ctx.fillRect(baseX + termW, wy, 96, 4);
          // Traveling energy pulse along cable
          var pulseX = baseX + termW + Math.floor(((animTime * 70 + i * 24) % 88));
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(pulseX, wy, 6, 4);
        }
      }
    }

    function renderFuseAndBomb(ctx, progress, localStopped) {
      var bombScale = 4;
      var bombW = 16 * bombScale;
      var bombH = 16 * bombScale;
      var jitterX = 0;
      var jitterY = 0;

      if (phase === 'counting' && hiddenTriggered && !localStopped) {
        var shakeAmp = 1.6;
        jitterX = Math.round(Math.sin(animTime * 42) * shakeAmp);
        jitterY = Math.round(Math.cos(animTime * 36) * shakeAmp);
      } else if (tickPulse > 0.2 && phase === 'counting') {
        jitterY = -1;
      }

      var bombX = 180 - bombW / 2 + jitterX;
      var bombY = 122 + jitterY;

      // Draw unburned braided pixel fuse from tip to bomb cap
      if (phase === 'counting' || !anyExplodedThisRound) {
        var tip = getFuseTipPosition(clamp(progress, 0, 1));
        var pts = tip.pts;
        ctx.save();
        ctx.lineCap = 'square';
        // Outer dark outline
        ctx.strokeStyle = '#0A0B16';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        for (var p = tip.segIndex + 1; p < pts.length; p++) {
          ctx.lineTo(pts[p].x, pts[p].y);
        }
        ctx.stroke();

        // Inner tan/gold braided cord
        ctx.strokeStyle = '#D9B166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        for (var p2 = tip.segIndex + 1; p2 < pts.length; p2++) {
          ctx.lineTo(pts[p2].x, pts[p2].y);
        }
        ctx.stroke();
        ctx.restore();

        // Animated pixel flame at burning fuse tip during countdown
        if (phase === 'counting') {
          var fx = Math.round(tip.x);
          var fy = Math.round(tip.y);
          var flk = Math.floor(animTime * 18) % 3;
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(fx - 7, fy - 7 - flk, 14, 14);
          ctx.fillStyle = '#FF9933';
          ctx.fillRect(fx - 5, fy - 5 - (flk % 2), 10, 10);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(fx - 3, fy - 3, 6, 6);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(fx - 1, fy - 1, 3, 3);
        }
      }

      // Draw 32-bit bomb sprite
      drawSprite(ctx, SPRITE_BOMB, bombX, bombY, bombScale);

      // Right-side status LEDs panel
      var ledPanelX = SCREEN_X + SCREEN_W - 50;
      var ledPanelY = 122;
      drawBox(ctx, ledPanelX, ledPanelY, 34, 60, '#14172B', '#48548A');

      // LED 1: Tempo Beat LED
      var led1Lit = phase === 'counting' && !hiddenTriggered && tickPulse > 0.35;
      ctx.fillStyle = led1Lit ? '#00FF9D' : '#1E3A34';
      ctx.fillRect(ledPanelX + 11, ledPanelY + 10, 12, 10);
      ctx.strokeStyle = '#0A0B16';
      ctx.lineWidth = 2;
      ctx.strokeRect(ledPanelX + 11, ledPanelY + 10, 12, 10);

      // LED 2: Hidden Alert LED
      var led2Lit = phase === 'counting' && hiddenTriggered && (Math.floor(animTime * 8) % 2 === 0);
      ctx.fillStyle = led2Lit ? '#FFE600' : '#3E3818';
      ctx.fillRect(ledPanelX + 11, ledPanelY + 26, 12, 10);
      ctx.strokeRect(ledPanelX + 11, ledPanelY + 26, 12, 10);

      // LED 3: Danger / Armed LED
      var led3Lit = anyExplodedThisRound || (phase === 'counting' && hiddenTriggered);
      ctx.fillStyle = led3Lit ? '#FF3366' : '#3F1B2B';
      ctx.fillRect(ledPanelX + 11, ledPanelY + 42, 12, 10);
      ctx.strokeRect(ledPanelX + 11, ledPanelY + 42, 12, 10);

      // Layered pixel explosion overlay if bomb detonated
      if (explosionAnim > 0) {
        var eProg = 1 - explosionAnim;
        var rad = Math.round(24 + eProg * 58);
        ctx.save();
        ctx.globalAlpha = clamp(explosionAnim * 1.15, 0, 1);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(180 - rad, 152 - Math.round(rad * 0.72), rad * 2, Math.round(rad * 1.44));
        var r2 = Math.round(rad * 0.72);
        ctx.fillStyle = '#FF9933';
        ctx.fillRect(180 - r2, 152 - Math.round(r2 * 0.72), r2 * 2, Math.round(r2 * 1.44));
        var r3 = Math.round(rad * 0.45);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(180 - r3, 152 - Math.round(r3 * 0.72), r3 * 2, Math.round(r3 * 1.44));
        var r4 = Math.round(rad * 0.22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(180 - r4, 152 - Math.round(r4 * 0.72), r4 * 2, Math.round(r4 * 1.44));
        ctx.restore();
      }
    }

    function renderLcdAndShutter(ctx) {
      // Recessed dark LCD housing
      drawBox(ctx, LCD_X, LCD_Y, LCD_W, LCD_H, '#090C18', '#526096');

      // Subtle CRT/LCD scanlines
      ctx.fillStyle = 'rgba(0, 240, 255, 0.04)';
      for (var sy = LCD_Y + 4; sy < LCD_Y + LCD_H - 4; sy += 4) {
        ctx.fillRect(LCD_X + 4, sy, LCD_W - 8, 1);
      }

      // Determine displayed number on open LCD
      var displayVal = roundRemaining;
      var digitColor = '#00FF9D';
      var ghostColor = '#14242E';

      if (phase === 'reveal') {
        if (allExplodedThisRound) {
          displayVal = 0;
          digitColor = '#FF3366';
          ghostColor = '#2B1320';
        } else if (bestStopThisRound !== null) {
          displayVal = bestStopThisRound;
          digitColor = '#FFE600';
          ghostColor = '#2B2714';
        }
      } else if (roundElapsed / roundTarget > VISIBLE_RATIO * 0.72) {
        digitColor = '#FFE600';
        ghostColor = '#292718';
      }

      var formatted = formatSec(displayVal);
      if (formatted.length < 4) formatted = '0' + formatted;
      var parts = formatted.split('.');
      var intStr = parts[0];
      var decStr = parts[1] || '00';
      var d0 = intStr.length > 1 ? intStr.charAt(0) : '0';
      var d1 = intStr.length > 1 ? intStr.charAt(1) : intStr.charAt(0);
      var d2 = decStr.charAt(0) || '0';
      var d3 = decStr.charAt(1) || '0';

      // Draw crisp pixel 7-segment digits inside LCD
      var digW = 34;
      var digH = 56;
      var digT = 7;
      var digY = LCD_Y + 16;

      if (intStr.length > 1) {
        drawSevenSegDigit(ctx, d0, LCD_X + 26, digY, digW, digH, digT, digitColor, ghostColor);
        drawSevenSegDigit(ctx, d1, LCD_X + 70, digY, digW, digH, digT, digitColor, ghostColor);
      } else {
        drawSevenSegDigit(ctx, '0', LCD_X + 26, digY, digW, digH, digT, ghostColor, ghostColor);
        drawSevenSegDigit(ctx, d1, LCD_X + 70, digY, digW, digH, digT, digitColor, ghostColor);
      }

      // Decimal point pixel block
      ctx.fillStyle = digitColor;
      ctx.fillRect(LCD_X + 114, digY + digH - 10, 8, 8);

      drawSevenSegDigit(ctx, d2, LCD_X + 132, digY, digW, digH, digT, digitColor, ghostColor);
      drawSevenSegDigit(ctx, d3, LCD_X + 176, digY, digW, digH, digT, digitColor, ghostColor);

      // Unit badge on right of LCD
      drawText(ctx, 'SN', LCD_X + 246, LCD_Y + 34, 11, digitColor, 'center', '#0A0B16');
      if (phase === 'reveal') {
        var tag = allExplodedThisRound ? 'G\u00dcM!' : 'EN YAKIN';
        drawText(ctx, tag, LCD_X + 246, LCD_Y + 60, 8, allExplodedThisRound ? '#FF3366' : '#00F0FF', 'center', '#0A0B16');
      } else {
        var pulseCol = tickPulse > 0.35 ? '#FFE600' : '#4E5C8E';
        ctx.fillStyle = pulseCol;
        ctx.fillRect(LCD_X + 232, LCD_Y + 54, 28, 10);
        drawText(ctx, 'T\u0130K', LCD_X + 246, LCD_Y + 59, 7, '#0A0B16', 'center');
      }

      // Metallic Pixel Shutter Overlay (closes during remaining 58%)
      if (shutterProgress > 0.01) {
        var shH = Math.round((LCD_H - 4) * clamp(shutterProgress, 0, 1));
        var shX = LCD_X + 2;
        var shY = LCD_Y + 2;
        var shW = LCD_W - 4;

        ctx.save();
        ctx.beginPath();
        ctx.rect(shX, shY, shW, shH);
        ctx.clip();

        // Metallic steel base
        ctx.fillStyle = '#2A3152';
        ctx.fillRect(shX, shY, shW, shH);

        // Horizontal ribbed shutter slats
        for (var slY = shY; slY < shY + shH; slY += 12) {
          ctx.fillStyle = '#3A4470';
          ctx.fillRect(shX, slY, shW, 4);
          ctx.fillStyle = '#181C33';
          ctx.fillRect(shX, slY + 9, shW, 3);
        }

        // Corner rivets
        ctx.fillStyle = '#7A8BC2';
        ctx.fillRect(shX + 6, shY + 6, 4, 4);
        ctx.fillRect(shX + shW - 10, shY + 6, 4, 4);
        if (shH > 26) {
          ctx.fillRect(shX + 6, shY + shH - 12, 4, 4);
          ctx.fillRect(shX + shW - 10, shY + shH - 12, 4, 4);
        }

        // Bottom hazard lip on shutter edge
        if (shH >= 8) {
          renderHazardBar(ctx, shX, shY + shH - 8, shW, 8);
        }

        // Flashing "??.?? GİZLİ!" text once shutter is mostly closed
        if (shutterProgress > 0.55) {
          var blinkOn = Math.floor(animTime * 6.5) % 2 === 0;
          var mainCol = blinkOn ? '#FFE600' : '#FF3366';
          var subCol = blinkOn ? '#FF3366' : '#FFE600';

          // Center dark plaque for crisp readability
          drawBox(ctx, shX + 34, shY + 12, shW - 68, 56, '#121324', mainCol);
          drawText(ctx, '??.??', LCD_X + LCD_W / 2, shY + 32, 18, mainCol, 'center', '#0A0B16');
          drawText(ctx, 'G\u0130ZL\u0130!', LCD_X + LCD_W / 2, shY + 56, 11, subCol, 'center', '#0A0B16');
        }

        ctx.restore();
      }
    }

    function renderBombScreen(ctx, localSt) {
      var borderCol = phase === 'reveal'
        ? (anyExplodedThisRound ? '#FF3366' : '#00FF9D')
        : (hiddenTriggered ? '#FF3366' : '#00F0FF');

      drawBox(ctx, SCREEN_X, SCREEN_Y, SCREEN_W, SCREEN_H, '#1B1E38', borderCol, '#090A14');

      // Top decorative hazard trim
      renderHazardBar(ctx, SCREEN_X + 4, SCREEN_Y + 4, SCREEN_W - 8, 8);

      // Rivets in corners of bomb casing
      ctx.fillStyle = '#5664A3';
      ctx.fillRect(SCREEN_X + 6, SCREEN_Y + 16, 4, 4);
      ctx.fillRect(SCREEN_X + SCREEN_W - 10, SCREEN_Y + 16, 4, 4);

      var progress = roundTarget > 0 ? clamp(roundElapsed / roundTarget, 0, 1) : 1;
      var localStopped = !!(localSt && localSt.stopped && !localSt.exploded);

      renderWires(ctx, localStopped);
      renderFuseAndBomb(ctx, progress, localStopped);
      renderLcdAndShutter(ctx);

      // Bottom status strip inside bomb screen (y: 296..324)
      var stripX = SCREEN_X + 10;
      var stripY = 297;
      var stripW = SCREEN_W - 20;
      var stripH = 27;
      drawBox(ctx, stripX, stripY, stripW, stripH, '#121324', '#333C6B');

      if (phase === 'counting') {
        if (!hiddenTriggered) {
          // Show visible-phase remaining meter (only up to 42% shutter drop!)
          var visFrac = clamp(1 - (progress / VISIBLE_RATIO), 0, 1);
          var barX = stripX + 6;
          var barY = stripY + 19;
          var barW = stripW - 12;
          ctx.fillStyle = '#1E2444';
          ctx.fillRect(barX, barY, barW, 4);
          ctx.fillStyle = '#00F0FF';
          ctx.fillRect(barX, barY, Math.round(barW * visFrac), 4);
          drawText(ctx, 'R\u0130TM\u0130 TUT! KEPENK KAPANACAK', 180, stripY + 10, 8, '#00F0FF', 'center', '#0A0B16');
        } else if (localStopped && localSt.stopTier) {
          var tInfo = localSt.stopTier;
          drawText(
            ctx,
            'KEST\u0130N! +' + tInfo.points + ' ' + tInfo.label + ' (BEKLEN\u0130YOR)',
            180,
            stripY + 14,
            8,
            tInfo.color,
            'center',
            '#0A0B16'
          );
        } else {
          var pulseC = Math.floor(animTime * 6) % 2 === 0 ? '#FFE600' : '#FFFFFF';
          drawText(ctx, '\u0130\u00c7\u0130NDEN SAY \u2014 SIFIRA YAKIN DURDUR!', 180, stripY + 14, 8, pulseC, 'center', '#0A0B16');
        }
      } else {
        // Reveal summary banner
        if (coldBloodedIds.length > 0) {
          drawText(
            ctx,
            '\u2605 SO\u011eUKKANLI: ' + coldBloodedName + ' (+15)',
            180,
            stripY + 14,
            8,
            '#FFE600',
            'center',
            '#0A0B16'
          );
        } else {
          drawText(ctx, '\ud83d\udca5 K\u0130MSE KURTULAMADI! (-12)', 180, stripY + 14, 8, '#FF3366', 'center', '#0A0B16');
        }
      }
    }

    function renderGiantButton(ctx, localSt) {
      var isStopped = !!(localSt && localSt.stopped && !localSt.exploded);
      var isExploded = !!(localSt && localSt.exploded);
      var pressOffset = Math.round(buttonPress * 6);
      var bx = BTN_X;
      var by = BTN_Y + pressOffset;
      var bh = BTN_H - pressOffset;

      // Outer shadow base
      drawBox(ctx, BTN_X, BTN_Y + 6, BTN_W, BTN_H - 6, '#090A14', '#090A14');

      var fillCol = '#2C1838';
      var borderCol = '#FFE600';
      var innerFill = '#3D1734';

      if (phase === 'reveal') {
        if (isExploded) {
          fillCol = '#3A1120';
          borderCol = '#FF3366';
          innerFill = '#541428';
        } else if (localSt && localSt.wonColdBlooded) {
          fillCol = '#383010';
          borderCol = '#FFE600';
          innerFill = '#524412';
        } else {
          fillCol = '#10352D';
          borderCol = '#00FF9D';
          innerFill = '#154A3D';
        }
      } else if (isStopped) {
        fillCol = '#10352D';
        borderCol = '#00FF9D';
        innerFill = '#154A3D';
      } else if (hiddenTriggered) {
        var fastPulse = Math.floor(animTime * 8) % 2 === 0;
        fillCol = fastPulse ? '#4D122C' : '#3C1025';
        borderCol = fastPulse ? '#FFE600' : '#FF3366';
        innerFill = fastPulse ? '#69173A' : '#52132F';
      } else {
        fillCol = '#21274A';
        borderCol = '#FFE600';
        innerFill = '#2D3566';
      }

      drawBox(ctx, bx, by, BTN_W, bh, fillCol, borderCol);
      drawBox(ctx, bx + 10, by + 10, BTN_W - 20, Math.max(20, bh - 20), innerFill, 'rgba(255,255,255,0.14)');

      // Side neon accent strips
      ctx.fillStyle = borderCol;
      ctx.fillRect(bx + 16, by + 18, 6, Math.max(10, bh - 36));
      ctx.fillRect(bx + BTN_W - 22, by + 18, 6, Math.max(10, bh - 36));

      if (phase === 'counting' && !isStopped) {
        // Active giant wire-cutter trigger
        var sprite = cutAnim > 0.1 ? SPRITE_CUTTERS_CLOSED : SPRITE_CUTTERS_OPEN;
        var spScale = 3;
        var spX = BTN_CX - (14 * spScale) / 2;
        var spY = by + 18;

        // Horizontal wire passing under cutter blades
        ctx.fillStyle = hiddenTriggered ? '#FF3366' : '#00F0FF';
        ctx.fillRect(BTN_CX - 64, spY + 11, 128, 4);
        drawSprite(ctx, sprite, spX, spY, spScale);

        drawText(ctx, 'KABLOYU KES', BTN_CX, by + 76, 16, '#FFFFFF', 'center', '#0A0B16');
        drawText(ctx, 'DURDUR!', BTN_CX, by + 106, 18, '#FFE600', 'center', '#0A0B16');

        var hintStr = hiddenTriggered
          ? 'TAM ZAMANINDA DOKUN / SPACE!'
          : 'DOKUN VEYA SPACE / ENTER';
        var hintCol = hiddenTriggered ? '#00F0FF' : '#C8D3F5';
        drawText(ctx, hintStr, BTN_CX, by + 136, 8, hintCol, 'center', '#0A0B16');
      } else if (phase === 'counting' && isStopped) {
        // Local player already cut wire, waiting for others/timer
        drawSprite(ctx, SPRITE_CUTTERS_CLOSED, BTN_CX - 21, by + 18, 3);
        var tier = localSt.stopTier || evaluateStopTier(localSt.stopRem || 1.0);
        drawText(ctx, 'KABLO KES\u0130LD\u0130 \u2713', BTN_CX, by + 72, 13, '#00FF9D', 'center', '#0A0B16');
        drawText(ctx, '+' + tier.points + ' ' + tier.label, BTN_CX, by + 102, 14, tier.color, 'center', '#0A0B16');
        drawText(ctx, 'D\u0130\u011eER OYUNCULAR BEKLEN\u0130YOR...', BTN_CX, by + 132, 8, '#A9E8D3', 'center', '#0A0B16');
      } else {
        // Reveal phase summary inside button area
        if (isExploded) {
          drawText(ctx, '\ud83d\udca5 PATLADI! -12', BTN_CX, by + 56, 15, '#FF3366', 'center', '#0A0B16');
          drawText(ctx, 'SIFIRI GE\u00c7T\u0130N!', BTN_CX, by + 88, 12, '#FFE600', 'center', '#0A0B16');
        } else {
          var remDisp = localSt && typeof localSt.stopRem === 'number'
            ? (formatSec(localSt.stopRem) + 's KALA!')
            : 'KURTULDUN!';
          drawText(ctx, 'KURTULDUN! ' + remDisp, BTN_CX, by + 54, 13, '#00FF9D', 'center', '#0A0B16');
          if (localSt && localSt.wonColdBlooded) {
            drawText(ctx, '\u2605 +15 SO\u011eUKKANLI!', BTN_CX, by + 88, 13, '#FFE600', 'center', '#0A0B16');
          } else if (localSt && localSt.stopTier) {
            drawText(ctx, '+' + localSt.stopTier.points + ' ' + localSt.stopTier.label, BTN_CX, by + 88, 12, localSt.stopTier.color, 'center', '#0A0B16');
          }
        }

        // Next bomb countdown bar
        var nextFrac = clamp(revealTimer / REVEAL_DURATION, 0, 1);
        var nbX = bx + 36;
        var nbY = by + 128;
        var nbW = BTN_W - 72;
        ctx.fillStyle = '#0F1224';
        ctx.fillRect(nbX, nbY, nbW, 8);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(nbX, nbY, Math.round(nbW * (1 - nextFrac)), 8);
        drawText(ctx, 'SONRAK\u0130 BOMBA HAZIRLANIYOR...', BTN_CX, by + 114, 8, '#C8D3F5', 'center', '#0A0B16');
      }
    }

    function renderPlayerCards(ctx) {
      var leaderId = getRankLeaderId();
      var count = Math.min(4, players.length);

      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;

        var cx = getCardX(i);
        var cy = CARDS_Y;
        var midX = cx + CARD_W / 2;
        var isLocal = pl.id === localId;
        var isLeader = pl.id === leaderId;
        var pColor = getPlayerColor(pl, i);

        var borderCol = isLocal ? '#FFE600' : '#3A4373';
        var bgCol = isLocal ? '#23274D' : '#191C36';

        if (phase === 'reveal') {
          if (st.exploded) {
            borderCol = '#FF3366';
            bgCol = '#311528';
          } else if (st.wonColdBlooded) {
            borderCol = '#FFE600';
            bgCol = '#2E2A1A';
          } else if (st.stopped) {
            borderCol = '#00FF9D';
          }
        } else if (st.stopped) {
          borderCol = '#00FF9D';
        }

        drawBox(ctx, cx, cy, CARD_W, CARD_H, bgCol, borderCol, '#090A14');

        // Top color accent bar
        ctx.fillStyle = pColor;
        ctx.fillRect(cx + 3, cy + 3, CARD_W - 6, 3);

        // Mini pixel crown for #1 score leader
        if (isLeader) {
          drawSprite(ctx, SPRITE_CROWN, midX - 7, cy - 6, 2);
        }

        // Player Avatar
        var avSize = 28;
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, Math.round(midX - avSize / 2), cy + 10, avSize);
        } else {
          drawBox(ctx, Math.round(midX - avSize / 2), cy + 10, avSize, avSize, pColor, '#0A0B16');
        }

        // Player Name
        var labelName = shortName(pl.name, 8);
        drawText(ctx, labelName, midX, cy + 48, 8, isLocal ? '#FFE600' : '#E6ECFF', 'center', '#0A0B16');

        // Status Pill
        var pillX = cx + 4;
        var pillY = cy + 58;
        var pillW = CARD_W - 8;
        var pillH = 22;

        var statusText = 'BEKL\u0130YOR';
        var statusCol = '#8D9CD0';
        var pillBg = '#121428';
        var pillBorder = '#2C3359';

        if (phase === 'counting') {
          if (st.stopped) {
            statusText = 'DURDU \u2713';
            statusCol = '#00FF9D';
            pillBg = '#0E2D28';
            pillBorder = '#00FF9D';
          }
        } else {
          if (st.exploded) {
            statusText = '\ud83d\udca5 G\u00dcM';
            statusCol = '#FF3366';
            pillBg = '#3B1122';
            pillBorder = '#FF3366';
          } else if (typeof st.stopRem === 'number') {
            statusText = formatSec(st.stopRem) + 's';
            if (st.wonColdBlooded) {
              statusText = '\u2605' + statusText;
              statusCol = '#FFE600';
              pillBg = '#362D10';
              pillBorder = '#FFE600';
            } else {
              statusCol = '#00FF9D';
              pillBg = '#0E2D28';
              pillBorder = '#00FF9D';
            }
          }
        }

        drawBox(ctx, pillX, pillY, pillW, pillH, pillBg, pillBorder);
        drawText(ctx, statusText, midX, pillY + 11, 7, statusCol, 'center', '#0A0B16');

        // Live Score
        var scoreColor = st.scoreFlash > 0 ? st.scoreFlashColor : '#FFFFFF';
        drawText(ctx, String(st.score), midX, cy + 95, 12, scoreColor, 'center', '#0A0B16');
      }
    }

    function renderParticlesAndOverlays(ctx) {
      // Shockwave rings
      for (var r = 0; r < shockRings.length; r++) {
        var ring = shockRings[r];
        var alpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.thickness;
        ctx.strokeRect(
          Math.round(ring.x - ring.r),
          Math.round(ring.y - ring.r),
          Math.round(ring.r * 2),
          Math.round(ring.r * 2)
        );
        ctx.restore();
      }

      // Pixel sparks
      for (var s = 0; s < sparks.length; s++) {
        var pt = sparks[s];
        var a = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.restore();
      }

      // Screen impact / explosion flash
      if (screenFlash > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(screenFlash * 0.28, 0, 0.28);
        ctx.fillStyle = screenFlashColor;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
      }
    }

    function render(ctx) {
      if (destroyed) return;
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      var localSt = ensureState(localId);

      renderBackground(ctx);
      renderTopBand(ctx);
      renderBombScreen(ctx, localSt);
      renderGiantButton(ctx, localSt);
      renderPlayerCards(ctx);
      renderParticlesAndOverlays(ctx);

      ctx.restore();
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      if (x >= HIT_MIN_X && x <= HIT_MAX_X && y >= HIT_MIN_Y && y <= HIT_MAX_Y) {
        handleLocalStop();
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        handleLocalStop();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action || typeof action !== 'object') return;

      if (action.type === 'stop') {
        if (typeof action.round === 'number' && action.round !== roundNumber) return;
        var remVal = typeof action.rem === 'number' ? action.rem : roundRemaining;
        if (isHost) {
          if (phase === 'counting' && remVal > 0) {
            applyPlayerStop(playerId, remVal, true);
            if (checkAllPlayersStopped()) {
              enterRevealPhase(false, null);
            }
          }
        } else if (playerId !== localId) {
          applyPlayerStop(playerId, remVal, false);
        }
      } else if (action.type === 'player_stop') {
        if (!isHost && action.targetId && action.targetId !== localId) {
          if (typeof action.round === 'number' && action.round !== roundNumber) return;
          applyPlayerStop(action.targetId, action.rem, false);
        }
      } else if (action.type === 'round_reveal') {
        if (!isHost && action.round === roundNumber) {
          enterRevealPhase(!!action.hitZero, action.results || null);
        }
      } else if (action.type === 'round_start') {
        if (!isHost && typeof action.round === 'number' && action.round > roundNumber) {
          startNextRound(action.target, action.round);
        }
      }
    }

    function destroy() {
      destroyed = true;
      sparks = [];
      shockRings = [];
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
