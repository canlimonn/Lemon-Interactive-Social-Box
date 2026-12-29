/* Lemon Interactive - Social Box
 * Mini Game 07: Flaş Tepki (Refleks)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'flas-tepki';
  var GAME_NUMBER = '07';
  var GAME_TITLE = 'Fla\u015f Tepki';
  var GAME_GENRE = 'Refleks';
  var GAME_DURATION = 35;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = 'Ye\u015fil yan\u0131nca ilk dokunan kazan\u0131r! Erken basan kilitlenir.';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout constants (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var REACTOR_X = 16;
  var REACTOR_Y = 86;
  var REACTOR_W = 328;
  var REACTOR_H = 244;

  var BTN_X = 24;
  var BTN_Y = 342;
  var BTN_W = 312;
  var BTN_H = 156;

  var CARDS_Y = 512;
  var CARDS_H = 114;
  var CARD_W = 80;
  var CARD_GAP = 6;
  var CARDS_X = 11; // 11 + 4*80 + 3*6 = 349 (inside 10..350)

  // Timing & scoring rules
  var RED_MIN_SEC = 1.3;
  var RED_MAX_SEC = 2.8;
  var GREEN_MAX_SEC = 1.6;
  var RESULT_SEC = 1.0;
  var LOCK_DURATION = 1.5;
  var EARLY_PENALTY = -10;
  var LIGHTNING_MS = 220;
  var LIGHTNING_BONUS = 5;
  var RANK_POINTS = [30, 18, 10, 4];

  // Bot difficulty parameters (per spec)
  var BOT_CONFIG = {
    easy: { earlyChance: 0.16, minMs: 360, maxMs: 580, tag: 'KOLAY' },
    normal: { earlyChance: 0.09, minMs: 250, maxMs: 410, tag: 'NORM' },
    hard: { earlyChance: 0.03, minMs: 185, maxMs: 300, tag: 'ZOR' }
  };

  // Crisp 10x10 pixel icons
  var ICON_LOCK = {
    palette: { K: '#090A14', O: '#FF9933', Y: '#FFE600', R: '#FF3366', S: '#B85A14' },
    rows: [
      '...OOOO...',
      '..OO..OO..',
      '..O....O..',
      '.KKKKKKKK.',
      '.KYYYYYYK.',
      '.KYKKKKYK.',
      '.KYKRRKYK.',
      '.KSSKKSSK.',
      '.KSSSSSSK.',
      '.KKKKKKKK.'
    ]
  };

  var ICON_BOLT = {
    palette: { K: '#090A14', Y: '#FFE600', W: '#FFFFFF', G: '#00FF9D' },
    rows: [
      '....KKKKK.',
      '...KYYYYK.',
      '..KYYWYYK.',
      '.KYYWYKK..',
      'KYYYYKKKK.',
      'KKKKWYYYK.',
      '...KYYWK..',
      '..KYYYK...',
      '.KYYK.....',
      '.KKK......'
    ]
  };

  var ICON_WAIT = {
    palette: { K: '#090A14', R: '#FF3366', P: '#FF8FA8', D: '#8C1535' },
    rows: [
      '..KKKKKK..',
      '.KRRRRRRK.',
      'KRRPPPRRRK',
      'KRPPRRRRRK',
      'KRRRRRRRRK',
      'KRRRRRRRRK',
      'KRRDDDDDDK',
      'KRDDDDDDDK',
      '.KDDDDDDK.',
      '..KKKKKK..'
    ]
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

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
    if (border) {
      ctx.fillStyle = border;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = fill || '#1B1E38';
      ctx.fillRect(ix + 2, iy + 2, Math.max(0, iw - 4), Math.max(0, ih - 4));
    } else {
      ctx.fillStyle = fill || '#1B1E38';
      ctx.fillRect(ix, iy, iw, ih);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round(size * 0.28));
      ctx.strokeStyle = outlineColor;
      ctx.lineJoin = 'round';
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawPixelSprite(ctx, sprite, cx, cy, pixelSize) {
    var rows = sprite.rows;
    var pal = sprite.palette;
    var h = rows.length;
    var w = rows[0].length;
    var startX = Math.round(cx - (w * pixelSize) / 2);
    var startY = Math.round(cy - (h * pixelSize) / 2);
    for (var r = 0; r < h; r++) {
      var row = rows[r];
      for (var c = 0; c < w; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(startX + c * pixelSize, startY + r * pixelSize, pixelSize, pixelSize);
      }
    }
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = api.isHost !== false;
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var started = false;
    var destroyed = false;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Round state machine: 'red' | 'green' | 'result'
    var roundNum = 0;
    var phase = 'red';
    var phaseTimer = 0;
    var waitDuration = 2.0;
    var greenElapsed = 0;
    var resultTimer = 0;
    var allPressedDelay = 0;

    // Visual feedback timers
    var btnPressAnim = 0;
    var screenFlashColor = null;
    var screenFlashAlpha = 0;
    var greenRingAnim = 0;
    var lastLocalRoundDelta = 0;
    var lastLocalRoundMs = null;
    var lastLocalRoundRank = 0;
    var lastLocalLightning = false;

    // Per-round press order list: [{ playerId, rank, ms, pts, lightning }]
    var greenOrder = [];
    // Per-round early-press list (for result summary display)
    var earlyList = {};

    // Per-player persistent & round stats
    var pStats = {};
    // Bot AI plans per round
    var botPlans = {};

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function ensureStat(pid) {
      if (!pStats[pid]) {
        pStats[pid] = {
          bestMs: null,
          lockTimer: 0,
          pressedThisGreen: false,
          roundRank: 0,
          roundMs: null,
          roundDelta: 0,
          roundEarly: false,
          roundLightning: false,
          flashTimer: 0,
          flashColor: '#00FF9D',
          wins: 0
        };
      }
      return pStats[pid];
    }

    function initStats() {
      for (var i = 0; i < players.length; i++) {
        ensureStat(players[i].id);
      }
    }

    function getDifficultyParams(diff) {
      if (diff === 'easy') return BOT_CONFIG.easy;
      if (diff === 'hard') return BOT_CONFIG.hard;
      return BOT_CONFIG.normal;
    }

    function planBotsForRound(waitSec) {
      botPlans = {};
      if (!isHost) return;
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var cfg = getDifficultyParams(pl.difficulty);
        var willEarly = rng() < cfg.earlyChance;
        var earlyAt = willEarly ? 0.35 + rng() * Math.max(0.2, waitSec - 0.52) : -1;
        var greenMs = cfg.minMs + rng() * (cfg.maxMs - cfg.minMs);
        botPlans[pl.id] = {
          willEarly: willEarly,
          earlyAt: earlyAt,
          earlyDone: false,
          greenDelay: greenMs / 1000,
          greenDone: false
        };
      }
    }

    function resetRoundPlayerFields() {
      greenOrder = [];
      earlyList = {};
      lastLocalRoundDelta = 0;
      lastLocalRoundMs = null;
      lastLocalRoundRank = 0;
      lastLocalLightning = false;
      for (var i = 0; i < players.length; i++) {
        var st = ensureStat(players[i].id);
        st.lockTimer = 0;
        st.pressedThisGreen = false;
        st.roundRank = 0;
        st.roundMs = null;
        st.roundDelta = 0;
        st.roundEarly = false;
        st.roundLightning = false;
      }
    }

    function beginRound(forcedRound, forcedWait) {
      if (typeof forcedRound === 'number') {
        roundNum = forcedRound;
      } else {
        roundNum += 1;
      }
      phase = 'red';
      phaseTimer = 0;
      greenElapsed = 0;
      resultTimer = 0;
      allPressedDelay = 0;
      greenRingAnim = 0;
      if (typeof forcedWait === 'number' && forcedWait >= 0.8 && forcedWait <= 4.0) {
        waitDuration = forcedWait;
      } else {
        waitDuration = RED_MIN_SEC + rng() * (RED_MAX_SEC - RED_MIN_SEC);
      }
      resetRoundPlayerFields();
      planBotsForRound(waitDuration);

      if (isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'round_start',
          round: roundNum,
          waitDuration: waitDuration
        });
      }
    }

    function triggerGreen(fromRemote) {
      if (phase === 'green' || phase === 'result') return;
      phase = 'green';
      phaseTimer = 0;
      greenElapsed = 0;
      allPressedDelay = 0;
      greenRingAnim = 1.0;

      // Subtle green flash across viewport
      screenFlashColor = '#00FF9D';
      screenFlashAlpha = 0.28;

      if (api.sfx && api.sfx.start) {
        api.sfx.start();
      } else if (api.sfx && api.sfx.tick) {
        api.sfx.tick();
      }

      if (isHost && !fromRemote && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'go',
          round: roundNum
        });
      }
    }

    function enterResult(fromRemote) {
      if (phase === 'result') return;
      phase = 'result';
      resultTimer = 0;
      phaseTimer = 0;

      if (isHost && !fromRemote && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'round_end',
          round: roundNum
        });
      }
    }

    function scorePlayer(pid, delta, isLocalAction) {
      if (typeof api.addScore === 'function' && (isHost || isLocalAction)) {
        api.addScore(pid, delta);
      }
    }

    function applyPress(pid, isLocalAction, isBotAction, clientMs) {
      if (!started || destroyed) return;
      var pl = findPlayer(pid);
      if (!pl) return;
      var st = ensureStat(pid);

      if (isLocalAction) {
        btnPressAnim = 1.0;
      }

      // Result screen ignores presses
      if (phase === 'result') {
        if (isLocalAction && api.sfx && api.sfx.tap) {
          api.sfx.tap();
        }
        return;
      }

      // Locked player cannot press until lock expires
      if (st.lockTimer > 0) {
        if (isLocalAction) {
          if (api.sfx && api.sfx.tap) api.sfx.tap();
          if (api.shake) api.shake(3);
        }
        return;
      }

      // Red phase: early false start penalty (-10 & 1.5s lock)
      if (phase === 'red') {
        st.lockTimer = LOCK_DURATION;
        st.roundEarly = true;
        st.roundDelta += EARLY_PENALTY;
        st.flashTimer = 0.65;
        st.flashColor = '#FF3366';
        earlyList[pid] = true;

        scorePlayer(pid, EARLY_PENALTY, isLocalAction);

        if (isLocalAction) {
          lastLocalRoundDelta = st.roundDelta;
          screenFlashColor = '#FF3366';
          screenFlashAlpha = 0.38;
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.shake) api.shake(10);
          if (api.burst) api.burst(LOGICAL_W / 2, REACTOR_Y + REACTOR_H / 2, '#FF3366', 18);
          if (api.popup) api.popup(LOGICAL_W / 2, BTN_Y + 34, '-10 K\u0130L\u0130TL\u0130!', '#FF3366');
        } else if (isBotAction) {
          if (api.burst) api.burst(getCardCenterX(pid), CARDS_Y + 36, '#FF3366', 7);
        }
        return;
      }

      // Green phase: valid reaction!
      if (phase === 'green') {
        if (st.pressedThisGreen) return;
        st.pressedThisGreen = true;

        var msVal = typeof clientMs === 'number' && clientMs > 0
          ? Math.round(clientMs)
          : Math.max(120, Math.round(greenElapsed * 1000));
        // Clamp out impossible values for clean display
        msVal = clamp(msVal, 80, Math.round(GREEN_MAX_SEC * 1000));

        var rank = greenOrder.length + 1;
        var basePts = rank <= RANK_POINTS.length ? RANK_POINTS[rank - 1] : 4;
        var lightning = rank === 1 && msVal < LIGHTNING_MS;
        var pts = basePts + (lightning ? LIGHTNING_BONUS : 0);

        st.roundRank = rank;
        st.roundMs = msVal;
        st.roundDelta += pts;
        st.roundLightning = lightning;
        st.flashTimer = 0.8;
        st.flashColor = rank === 1 ? (lightning ? '#FFE600' : '#00FF9D') : '#00F0FF';
        if (rank === 1) st.wins += 1;
        if (st.bestMs === null || msVal < st.bestMs) {
          st.bestMs = msVal;
        }

        greenOrder.push({
          playerId: pid,
          name: pl.name || 'OYN',
          color: pl.color || '#00F0FF',
          rank: rank,
          ms: msVal,
          pts: pts,
          lightning: lightning
        });

        scorePlayer(pid, pts, isLocalAction);

        if (isLocalAction) {
          lastLocalRoundRank = rank;
          lastLocalRoundMs = msVal;
          lastLocalRoundDelta = st.roundDelta;
          lastLocalLightning = lightning;

          screenFlashColor = lightning ? '#FFE600' : rank === 1 ? '#00FF9D' : '#00F0FF';
          screenFlashAlpha = lightning ? 0.34 : 0.2;

          if (api.sfx) {
            if (lightning && api.sfx.combo) {
              api.sfx.combo(3);
            } else if (rank === 1 && api.sfx.combo) {
              api.sfx.combo(2);
            } else if (api.sfx.good) {
              api.sfx.good();
            }
          }
          if (api.shake) api.shake(lightning ? 8 : rank === 1 ? 5 : 2);
          if (api.burst) {
            api.burst(
              LOGICAL_W / 2,
              BTN_Y + BTN_H / 2,
              lightning ? '#FFE600' : rank === 1 ? '#00FF9D' : '#00F0FF',
              lightning ? 24 : 16
            );
          }
          if (api.popup) {
            var popLabel = lightning
              ? '+' + pts + ' \u015e\u0130M\u015eEK!'
              : rank + '. +' + pts;
            api.popup(LOGICAL_W / 2, BTN_Y + 26, popLabel, lightning ? '#FFE600' : '#00FF9D');
            api.popup(LOGICAL_W / 2, BTN_Y + 52, msVal + 'ms', '#FFFFFF');
          }
        } else if (isBotAction) {
          if (api.burst) {
            api.burst(getCardCenterX(pid), CARDS_Y + 34, pl.color || '#00F0FF', rank === 1 ? 10 : 6);
          }
        }
      }
    }

    function getCardCenterX(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) {
          return CARDS_X + i * (CARD_W + CARD_GAP) + CARD_W / 2;
        }
      }
      return LOGICAL_W / 2;
    }

    function handleLocalPress() {
      if (!started || destroyed) return;
      var reactMs = phase === 'green' ? Math.max(80, Math.round(greenElapsed * 1000)) : 0;
      applyPress(localId, true, false, reactMs);
      if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'press',
          round: roundNum,
          reactMs: reactMs
        });
      }
    }

    function start() {
      initStats();
      started = true;
      destroyed = false;
      animTime = 0;
      currentTimeLeft = duration;
      beginRound(1);
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.1, Math.max(0, dt || 0));
      animTime += safeDt;

      if (!started) return;

      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, currentTimeLeft - safeDt);
      }

      if (btnPressAnim > 0) btnPressAnim = Math.max(0, btnPressAnim - safeDt * 5.2);
      if (screenFlashAlpha > 0) screenFlashAlpha = Math.max(0, screenFlashAlpha - safeDt * 1.45);
      if (greenRingAnim > 0) greenRingAnim = Math.max(0, greenRingAnim - safeDt * 1.9);

      // Update per-player lock & flash timers
      for (var i = 0; i < players.length; i++) {
        var st = ensureStat(players[i].id);
        if (st.lockTimer > 0) {
          st.lockTimer = Math.max(0, st.lockTimer - safeDt);
        }
        if (st.flashTimer > 0) {
          st.flashTimer = Math.max(0, st.flashTimer - safeDt);
        }
      }

      // Phase state machine
      if (phase === 'red') {
        phaseTimer += safeDt;

        // Bot early false-start checks on host
        if (isHost) {
          for (var b = 0; b < players.length; b++) {
            var bPl = players[b];
            if (!bPl.isBot) continue;
            var plan = botPlans[bPl.id];
            if (plan && plan.willEarly && !plan.earlyDone && phaseTimer >= plan.earlyAt) {
              plan.earlyDone = true;
              applyPress(bPl.id, false, true, 0);
            }
          }
          if (phaseTimer >= waitDuration) {
            triggerGreen(false);
          }
        } else if (phaseTimer >= waitDuration + 0.15) {
          // Local safety fallback if host sync packet missed
          triggerGreen(true);
        }
      } else if (phase === 'green') {
        greenElapsed += safeDt;
        phaseTimer += safeDt;

        // Bot reaction execution on host (strictly waits for real 1.5s lock!)
        if (isHost) {
          for (var gb = 0; gb < players.length; gb++) {
            var gPl = players[gb];
            if (!gPl.isBot) continue;
            var gPlan = botPlans[gPl.id];
            var gStat = ensureStat(gPl.id);
            if (!gPlan || gPlan.greenDone || gStat.pressedThisGreen) continue;

            if (gStat.lockTimer > 0) {
              // Bot genuinely waits out the lock, then presses shortly after unlock if green is still open
              gPlan.greenDelay = Math.max(gPlan.greenDelay, greenElapsed + 0.06 + rng() * 0.10);
              continue;
            }
            if (greenElapsed >= gPlan.greenDelay) {
              gPlan.greenDone = true;
              var botMs = Math.max(120, Math.round(greenElapsed * 1000));
              applyPress(gPl.id, false, true, botMs);
            }
          }
        }

        // Check if all players have pressed during green
        var totalPlayers = Math.max(1, players.length);
        var everyonePressed = greenOrder.length >= totalPlayers;
        if (everyonePressed) {
          allPressedDelay += safeDt;
          if (allPressedDelay >= 0.18) {
            if (isHost) enterResult(false);
            else enterResult(true);
          }
        } else if (greenElapsed >= GREEN_MAX_SEC) {
          if (isHost) enterResult(false);
          else enterResult(true);
        }
      } else if (phase === 'result') {
        resultTimer += safeDt;
        if (resultTimer >= RESULT_SEC) {
          if (currentTimeLeft > 0.25) {
            if (isHost) {
              beginRound();
            } else if (resultTimer >= RESULT_SEC + 0.15) {
              // Fallback if host packet delayed
              beginRound();
            }
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started) return;
      var pid = playerId || localId;
      if (pid !== localId) {
        applyPress(pid, false, false);
        return;
      }

      // Generous mobile hit area across reactor, trigger button, and margins above player cards
      var inPlayArea = x >= 10 && x <= 350 && y >= 82 && y <= 508;
      if (inPlayArea) {
        handleLocalPress();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;
      if (action.type === 'press') {
        var rMs = typeof action.reactMs === 'number' && action.reactMs > 0 ? action.reactMs : undefined;
        applyPress(playerId, false, false, rMs);
      } else if (action.type === 'round_start' && !isHost) {
        beginRound(action.round, action.waitDuration);
      } else if (action.type === 'go' && !isHost) {
        triggerGreen(true);
      } else if (action.type === 'round_end' && !isHost) {
        enterResult(true);
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started) return;
      var k = String(key || '').toLowerCase();
      if (k === ' ' || k === 'space' || k === 'spacebar' || k === 'enter') {
        handleLocalPress();
      }
    }

    function getSortedOverallRanks() {
      var list = players.slice();
      list.sort(function (a, b) {
        var sa = typeof a.score === 'number' ? a.score : 0;
        var sb = typeof b.score === 'number' ? b.score : 0;
        if (sb !== sa) return sb - sa;
        return (a.slot || 0) - (b.slot || 0);
      });
      var rankMap = {};
      for (var i = 0; i < list.length; i++) {
        rankMap[list[i].id] = i + 1;
      }
      return rankMap;
    }

    // ---- RENDERING ----
    function renderBackground(ctx) {
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle arcade pixel grid
      ctx.fillStyle = '#181C36';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Dynamic side pulse rails matching reactor state
      var railColor = '#282F5E';
      if (phase === 'red') {
        railColor = Math.sin(animTime * 8) > 0 ? '#FF3366' : '#6E1832';
      } else if (phase === 'green') {
        railColor = Math.floor(animTime * 20) % 2 === 0 ? '#00FF9D' : '#00F0FF';
      } else if (phase === 'result') {
        railColor = '#FFE600';
      }
      ctx.fillStyle = railColor;
      ctx.fillRect(3, 12, 3, LOGICAL_H - 24);
      ctx.fillRect(LOGICAL_W - 6, 12, 3, LOGICAL_H - 24);
    }

    function renderTopBand(ctx) {
      var localStat = ensureStat(localId);

      // Left box: TUR number (x:12..164, y:10..50)
      var turBorder = phase === 'green' ? '#00FF9D' : phase === 'red' ? '#FF3366' : '#FFE600';
      drawBox(ctx, TOP_X, TOP_Y, 152, 40, '#1B1E38', turBorder, '#090A14');
      drawText(ctx, 'TUR ' + Math.max(1, roundNum), TOP_X + 76, TOP_Y + 20, 15, '#FFFFFF', 'center', '#090A14');

      // Right box: EN İYİ reaction time (x:172..348, y:10..50)
      var bestLabel = localStat.bestMs !== null ? localStat.bestMs + 'ms' : '--ms';
      var bestColor = localStat.bestMs === null
        ? '#9AA6D1'
        : localStat.bestMs < LIGHTNING_MS
          ? '#FFE600'
          : localStat.bestMs < 320
            ? '#00FF9D'
            : '#00F0FF';
      drawBox(ctx, 172, TOP_Y, 176, 40, '#1B1E38', localStat.bestMs !== null ? bestColor : '#3E4782', '#090A14');
      drawText(ctx, 'EN \u0130Y\u0130: ' + bestLabel, 260, TOP_Y + 20, 12, bestColor, 'center', '#090A14');

      // Bottom reward strip (x:12..348, y:54..74)
      drawBox(ctx, TOP_X, TOP_Y + 44, TOP_W, 20, '#14172E', '#2F386B', null);
      drawText(
        ctx,
        '1.+30   2.+18   3.+10',
        TOP_X + TOP_W / 2,
        TOP_Y + 54,
        10,
        '#FFE600',
        'center',
        '#090A14'
      );
    }

    function renderReactorFrame(ctx, borderCol, innerBg) {
      drawBox(ctx, REACTOR_X, REACTOR_Y, REACTOR_W, REACTOR_H, innerBg, borderCol, '#080912');

      // Inner bevel corner pixels (arcade monitor bolts)
      ctx.fillStyle = borderCol;
      ctx.fillRect(REACTOR_X + 6, REACTOR_Y + 6, 6, 6);
      ctx.fillRect(REACTOR_X + REACTOR_W - 12, REACTOR_Y + 6, 6, 6);
      ctx.fillRect(REACTOR_X + 6, REACTOR_Y + REACTOR_H - 12, 6, 6);
      ctx.fillRect(REACTOR_X + REACTOR_W - 12, REACTOR_Y + REACTOR_H - 12, 6, 6);

      // CRT scanlines inside reactor screen
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (var sy = REACTOR_Y + 14; sy < REACTOR_Y + REACTOR_H - 12; sy += 6) {
        ctx.fillRect(REACTOR_X + 8, sy, REACTOR_W - 16, 2);
      }
    }

    function renderReactorLamp(ctx, cx, cy, outerColor, coreColor, glowAlpha) {
      // Expanding shockwave ring during green flash
      if (phase === 'green' && greenRingAnim > 0) {
        var rSize = 52 + (1 - greenRingAnim) * 86;
        ctx.save();
        ctx.strokeStyle = '#00FF9D';
        ctx.globalAlpha = greenRingAnim * 0.7;
        ctx.lineWidth = 4;
        ctx.strokeRect(
          Math.round(cx - rSize),
          Math.round(cy - rSize * 0.78),
          Math.round(rSize * 2),
          Math.round(rSize * 1.56)
        );
        ctx.restore();
      }

      // Outer stepped pixel octagon lamp housing
      ctx.save();
      ctx.globalAlpha = glowAlpha;
      ctx.fillStyle = outerColor;
      ctx.fillRect(cx - 56, cy - 38, 112, 76);
      ctx.fillRect(cx - 46, cy - 48, 92, 96);
      ctx.fillRect(cx - 34, cy - 54, 68, 108);
      ctx.restore();

      // Solid dark rim
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(cx - 48, cy - 32, 96, 64);
      ctx.fillRect(cx - 38, cy - 42, 76, 84);

      // Inner bright lamp core
      ctx.fillStyle = outerColor;
      ctx.fillRect(cx - 42, cy - 28, 84, 56);
      ctx.fillRect(cx - 34, cy - 36, 68, 72);

      // Specular pixel highlight
      ctx.fillStyle = coreColor;
      ctx.fillRect(cx - 30, cy - 24, 60, 48);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - 24, cy - 28, 22, 6);
      ctx.fillRect(cx - 28, cy - 20, 6, 12);
    }

    function renderSideEqualizers(ctx, color, speed) {
      for (var i = 0; i < 6; i++) {
        var lit = (Math.sin(animTime * speed + i * 1.1) + 1) * 0.5;
        var y = REACTOR_Y + 46 + i * 24;
        // Left meter
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(REACTOR_X + 14, y, 16, 14);
        ctx.fillStyle = lit > 0.45 ? color : '#252B4D';
        ctx.fillRect(REACTOR_X + 16, y + 2, 12, 10);
        // Right meter
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(REACTOR_X + REACTOR_W - 30, y, 16, 14);
        ctx.fillStyle = lit > 0.45 ? color : '#252B4D';
        ctx.fillRect(REACTOR_X + REACTOR_W - 28, y + 2, 12, 10);
      }
    }

    function renderReactor(ctx) {
      var localStat = ensureStat(localId);
      var cx = REACTOR_X + REACTOR_W / 2;
      var lampCy = REACTOR_Y + 106;

      if (phase === 'result') {
        renderReactorResult(ctx);
        return;
      }

      if (phase === 'red') {
        var pulse = 0.5 + 0.5 * Math.sin(animTime * 9.5);
        var borderCol = pulse > 0.4 ? '#FF3366' : '#A61C41';
        var bg = localStat.lockTimer > 0 ? '#24101B' : '#1E1122';
        renderReactorFrame(ctx, localStat.lockTimer > 0 ? '#FF9933' : borderCol, bg);
        renderSideEqualizers(ctx, localStat.lockTimer > 0 ? '#FF9933' : '#FF3366', 7);

        if (localStat.lockTimer > 0) {
          // Locked overlay inside reactor
          renderReactorLamp(ctx, cx, lampCy, '#FF9933', '#3D1E10', 0.25 + 0.15 * pulse);
          drawPixelSprite(ctx, ICON_LOCK, cx, lampCy, 5);
          drawText(ctx, 'K\u0130L\u0130TL\u0130!', cx, REACTOR_Y + 186, 22, '#FF9933', 'center', '#090A14');
          drawText(
            ctx,
            'CEZA -10  |  ' + localStat.lockTimer.toFixed(1) + ' sn',
            cx,
            REACTOR_Y + 214,
            12,
            '#FFE600',
            'center',
            '#090A14'
          );
          // Lock countdown bar
          var lRatio = clamp(localStat.lockTimer / LOCK_DURATION, 0, 1);
          ctx.fillStyle = '#090A14';
          ctx.fillRect(REACTOR_X + 42, REACTOR_Y + 228, REACTOR_W - 84, 8);
          ctx.fillStyle = '#FF9933';
          ctx.fillRect(REACTOR_X + 44, REACTOR_Y + 230, Math.round((REACTOR_W - 88) * lRatio), 4);
        } else {
          renderReactorLamp(ctx, cx, lampCy, '#FF3366', '#FF5C82', 0.22 + 0.22 * pulse);
          drawPixelSprite(ctx, ICON_WAIT, cx, lampCy, 4);
          drawText(ctx, 'BEKLE...', cx, REACTOR_Y + 186, 24, '#FF3366', 'center', '#090A14');
          drawText(ctx, 'ERKEN BASMA: -10 & K\u0130L\u0130T', cx, REACTOR_Y + 216, 10, '#F5B5C5', 'center', '#090A14');
        }
        return;
      }

      // phase === 'green'
      var gStrobe = Math.floor(animTime * 18) % 2 === 0;
      var gBorder = gStrobe ? '#00FF9D' : '#FFFFFF';
      var gBg = localStat.pressedThisGreen ? '#0E2433' : '#083324';
      renderReactorFrame(ctx, localStat.pressedThisGreen ? '#00F0FF' : gBorder, gBg);
      renderSideEqualizers(ctx, '#00FF9D', 24);

      if (localStat.lockTimer > 0) {
        // Still serving early-press lock while green is lit
        renderReactorLamp(ctx, cx, lampCy, '#FF9933', '#4A220F', 0.35);
        drawPixelSprite(ctx, ICON_LOCK, cx, lampCy, 5);
        drawText(ctx, 'K\u0130L\u0130TL\u0130!', cx, REACTOR_Y + 182, 22, '#FF9933', 'center', '#090A14');
        drawText(
          ctx,
          'A\u00c7ILMA: ' + localStat.lockTimer.toFixed(1) + ' sn',
          cx,
          REACTOR_Y + 212,
          12,
          '#00FF9D',
          'center',
          '#090A14'
        );
      } else if (localStat.pressedThisGreen) {
        // Local player already hit green this round!
        var pCol = lastLocalLightning ? '#FFE600' : lastLocalRoundRank === 1 ? '#00FF9D' : '#00F0FF';
        renderReactorLamp(ctx, cx, lampCy, pCol, '#FFFFFF', 0.32);
        drawPixelSprite(ctx, ICON_BOLT, cx, lampCy, 5);
        drawText(
          ctx,
          lastLocalRoundRank + '. SIRA!  ' + (lastLocalRoundMs || 0) + 'ms',
          cx,
          REACTOR_Y + 184,
          18,
          pCol,
          'center',
          '#090A14'
        );
        var bonusText = lastLocalLightning
          ? '+\u015e\u0130M\u015eEK BONUS +5!'
          : 'D\u0130\u011eERLER\u0130 BEKLEN\u0130YOR...';
        drawText(ctx, bonusText, cx, REACTOR_Y + 214, 11, lastLocalLightning ? '#FFE600' : '#B8C4F0', 'center', '#090A14');
      } else {
        // GO! Bright neon green reactor
        renderReactorLamp(ctx, cx, lampCy, '#00FF9D', '#C9FFEA', 0.45);
        drawPixelSprite(ctx, ICON_BOLT, cx, lampCy, 5);
        drawText(ctx, '\u015e\u0130MD\u0130 DOKUN!', cx, REACTOR_Y + 184, 21, '#00FF9D', 'center', '#090A14');
        var liveMs = Math.round(greenElapsed * 1000);
        drawText(ctx, liveMs + ' ms', cx, REACTOR_Y + 214, 13, '#FFE600', 'center', '#090A14');
      }

      // Green window remaining bar at bottom of reactor
      var gRatio = clamp(1 - greenElapsed / GREEN_MAX_SEC, 0, 1);
      ctx.fillStyle = '#071412';
      ctx.fillRect(REACTOR_X + 26, REACTOR_Y + 228, REACTOR_W - 52, 8);
      ctx.fillStyle = localStat.pressedThisGreen ? '#00F0FF' : '#00FF9D';
      ctx.fillRect(REACTOR_X + 28, REACTOR_Y + 230, Math.round((REACTOR_W - 56) * gRatio), 4);
    }

    function renderReactorResult(ctx) {
      var cx = REACTOR_X + REACTOR_W / 2;
      renderReactorFrame(ctx, '#FFE600', '#161A33');

      drawText(ctx, 'TUR ' + roundNum + ' SONUCU', cx, REACTOR_Y + 24, 14, '#FFE600', 'center', '#090A14');

      // Build ordered display list: green pressers first, then remaining players
      var rows = [];
      var seen = {};
      for (var i = 0; i < greenOrder.length; i++) {
        var g = greenOrder[i];
        seen[g.playerId] = true;
        rows.push({
          pid: g.playerId,
          name: g.name,
          color: g.color,
          rankLabel: g.rank + '.',
          msLabel: g.ms + 'ms',
          ptsLabel: '+' + g.pts + (g.lightning ? '*' : ''),
          ptsColor: g.lightning ? '#FFE600' : g.rank === 1 ? '#00FF9D' : '#00F0FF'
        });
      }
      for (var j = 0; j < players.length; j++) {
        var pl = players[j];
        if (seen[pl.id]) continue;
        var st = ensureStat(pl.id);
        rows.push({
          pid: pl.id,
          name: pl.name || 'OYN',
          color: pl.color || '#9AA6D1',
          rankLabel: '-',
          msLabel: st.roundEarly ? 'ERKEN' : 'YOK',
          ptsLabel: st.roundEarly ? String(st.roundDelta) : '+0',
          ptsColor: st.roundEarly ? '#FF3366' : '#8E99C7'
        });
      }

      for (var r = 0; r < rows.length && r < 4; r++) {
        var item = rows[r];
        var ry = REACTOR_Y + 46 + r * 40;
        var isLocalRow = item.pid === localId;
        var rowFill = isLocalRow ? '#252B52' : '#1B1F3B';
        var rowBorder = r === 0 && item.rankLabel === '1.' ? '#00FF9D' : isLocalRow ? '#FFE600' : '#31396B';
        drawBox(ctx, REACTOR_X + 14, ry, REACTOR_W - 28, 34, rowFill, rowBorder, null);

        // Color badge & rank
        ctx.fillStyle = item.color;
        ctx.fillRect(REACTOR_X + 22, ry + 11, 10, 12);
        drawText(ctx, item.rankLabel, REACTOR_X + 46, ry + 17, 11, '#FFFFFF', 'center', '#090A14');

        // Name
        var shortName = String(item.name || '').slice(0, 8);
        drawText(ctx, shortName, REACTOR_X + 66, ry + 17, 11, isLocalRow ? '#FFE600' : '#F4F6FF', 'left', '#090A14');

        // Reaction ms
        drawText(ctx, item.msLabel, REACTOR_X + 216, ry + 17, 10, '#C9D2F5', 'center', '#090A14');

        // Delta points
        drawText(ctx, item.ptsLabel, REACTOR_X + REACTOR_W - 24, ry + 17, 12, item.ptsColor, 'right', '#090A14');
      }

      // Auto-advance bar (1.0s)
      var pct = clamp(1 - resultTimer / RESULT_SEC, 0, 1);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(REACTOR_X + 26, REACTOR_Y + 218, REACTOR_W - 52, 10);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(REACTOR_X + 28, REACTOR_Y + 220, Math.round((REACTOR_W - 56) * pct), 6);
      drawText(ctx, 'YEN\u0130 TUR...', cx, REACTOR_Y + 210, 9, '#9AA6D1', 'center', '#090A14');
    }

    function renderTriggerButton(ctx) {
      var localStat = ensureStat(localId);
      var pressOffset = Math.round(btnPressAnim * 8);
      var bx = BTN_X;
      var by = BTN_Y + pressOffset;
      var bw = BTN_W;
      var bh = BTN_H - pressOffset;

      var fill = '#4A1224';
      var border = '#FF3366';
      var lip = '#1F0710';
      var mainText = 'BEKLE';
      var subText = 'SPACE / ENTER';
      var textCol = '#FF99B3';

      if (phase === 'result') {
        fill = '#202448';
        border = '#FFE600';
        lip = '#0D0F21';
        mainText = 'TAMAM!';
        subText = lastLocalRoundMs !== null
          ? lastLocalRoundRank + '. SIRA  ' + lastLocalRoundMs + 'ms'
          : lastLocalRoundDelta < 0
            ? 'ERKEN -10'
            : 'SONRAK\u0130 TUR';
        textCol = '#FFE600';
      } else if (localStat.lockTimer > 0) {
        fill = '#3D1B10';
        border = '#FF9933';
        lip = '#1C0A05';
        mainText = 'K\u0130L\u0130TL\u0130';
        subText = localStat.lockTimer.toFixed(1) + ' sn BEKLE';
        textCol = '#FF9933';
      } else if (phase === 'green') {
        if (localStat.pressedThisGreen) {
          fill = '#123A4A';
          border = '#00F0FF';
          lip = '#071B24';
          mainText = 'TAMAM!';
          subText = (lastLocalRoundMs || 0) + 'ms  (' + lastLocalRoundRank + '. SIRA)';
          textCol = '#00F0FF';
        } else {
          var flash = Math.floor(animTime * 16) % 2 === 0;
          fill = flash ? '#00B870' : '#00D985';
          border = '#FFFFFF';
          lip = '#005C38';
          mainText = 'DOKUN!';
          subText = 'HEMEN BAS!';
          textCol = '#07241A';
        }
      }

      // 3D Arcade button drop pedestal
      ctx.fillStyle = '#080912';
      ctx.fillRect(BTN_X, BTN_Y + BTN_H - 4, BTN_W, 10);
      ctx.fillStyle = lip;
      ctx.fillRect(BTN_X, BTN_Y + 8, BTN_W, BTN_H - 8);

      // Main push cap
      drawBox(ctx, bx, by, bw, bh - 6, fill, border, null);

      // Glossy top pixel bar highlight
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx + 10, by + 8, bw - 20, 12);

      // Corner hazard stripes when locked
      if (localStat.lockTimer > 0 && phase !== 'result') {
        ctx.fillStyle = '#FF9933';
        for (var sx = bx + 14; sx < bx + bw - 24; sx += 28) {
          ctx.fillRect(sx, by + bh - 24, 14, 6);
        }
        var lockPct = clamp(localStat.lockTimer / LOCK_DURATION, 0, 1);
        ctx.fillStyle = '#120806';
        ctx.fillRect(bx + 26, by + 114, bw - 52, 12);
        ctx.fillStyle = '#FF9933';
        ctx.fillRect(bx + 28, by + 116, Math.round((bw - 56) * lockPct), 8);
      }

      // Pulsing arcade arrows on green GO
      if (phase === 'green' && !localStat.pressedThisGreen && localStat.lockTimer <= 0) {
        var shift = Math.floor(animTime * 10) % 2 === 0 ? 0 : 6;
        drawText(ctx, '>>', bx + 38 + shift, by + 64, 20, '#FFFFFF', 'center', '#07241A');
        drawText(ctx, '<<', bx + bw - 38 - shift, by + 64, 20, '#FFFFFF', 'center', '#07241A');
      }

      var outline = phase === 'green' && !localStat.pressedThisGreen && localStat.lockTimer <= 0
        ? '#FFFFFF'
        : '#090A14';
      drawText(ctx, mainText, bx + bw / 2, by + 64, 34, textCol, 'center', outline);
      drawText(
        ctx,
        subText,
        bx + bw / 2,
        by + 100,
        12,
        phase === 'green' && !localStat.pressedThisGreen && localStat.lockTimer <= 0 ? '#07241A' : '#E6ECFF',
        'center',
        phase === 'green' && !localStat.pressedThisGreen && localStat.lockTimer <= 0 ? null : '#090A14'
      );
    }

    function renderPlayerCards(ctx) {
      var rankMap = getSortedOverallRanks();
      var count = Math.min(4, players.length);

      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensureStat(pl.id);
        var cx = CARDS_X + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;

        var isFlashing = st.flashTimer > 0;
        var cardBorder = st.lockTimer > 0
          ? '#FF9933'
          : st.pressedThisGreen
            ? (st.roundRank === 1 ? '#00FF9D' : '#00F0FF')
            : pl.isLocal
              ? '#FFE600'
              : isFlashing
                ? st.flashColor
                : '#394278';
        var cardFill = st.lockTimer > 0
          ? '#29151C'
          : st.pressedThisGreen && st.roundRank === 1
            ? '#122E2B'
            : '#1B1E38';

        drawBox(ctx, cx, cy, CARD_W, CARDS_H, cardFill, cardBorder, '#080912');

        // Top row: overall rank + role tag
        var oRank = rankMap[pl.id] || i + 1;
        var rCol = oRank === 1 ? '#FFE600' : oRank === 2 ? '#00F0FF' : '#9AA6D1';
        drawText(ctx, '#' + oRank, cx + 15, cy + 12, 9, rCol, 'center', '#090A14');

        var roleText = pl.isBot
          ? getDifficultyParams(pl.difficulty).tag.slice(0, 4)
          : pl.isLocal
            ? 'SEN'
            : 'OYN';
        drawText(ctx, roleText, cx + CARD_W - 18, cy + 12, 8, pl.isLocal ? '#FFE600' : '#8E99C7', 'center', '#090A14');

        // Avatar (28x28)
        var avX = cx + Math.round((CARD_W - 28) / 2);
        var avY = cy + 22;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, 32, 32);
        ctx.fillStyle = pl.color || '#00FF9D';
        ctx.fillRect(avX - 2, avY + 28, 32, 2);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, 28);
        }

        // Player name
        var shortName = String(pl.name || '').slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W / 2, cy + 62, 9, pl.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Total score
        var scoreVal = typeof pl.score === 'number' ? pl.score : 0;
        var scoreCol = isFlashing ? st.flashColor : (pl.color || '#FFFFFF');
        drawText(ctx, String(scoreVal), cx + CARD_W / 2, cy + 77, 13, scoreCol, 'center', '#090A14');

        // Round status pill (y:88..108, x:cx+5..cx+75)
        var pillFill = '#12152A';
        var pillBorder = '#2E3666';
        var pillText = 'BEKLE';
        var pillCol = '#8E99C7';

        if (st.lockTimer > 0) {
          pillFill = '#3D1510';
          pillBorder = '#FF9933';
          pillText = 'K\u0130L\u0130TL\u0130';
          pillCol = '#FF9933';
        } else if (st.pressedThisGreen) {
          pillFill = st.roundRank === 1 ? '#0E3B2B' : '#122E3D';
          pillBorder = st.roundLightning ? '#FFE600' : st.roundRank === 1 ? '#00FF9D' : '#00F0FF';
          pillText = st.roundRank + '. ' + st.roundMs + 'ms';
          pillCol = pillBorder;
        } else if (phase === 'green') {
          pillFill = '#0E3026';
          pillBorder = '#00FF9D';
          pillText = 'HAZIR!';
          pillCol = '#00FF9D';
        } else if (phase === 'result') {
          if (st.roundEarly) {
            pillFill = '#3B1220';
            pillBorder = '#FF3366';
            pillText = 'ERKEN';
            pillCol = '#FF3366';
          } else {
            pillFill = '#221C38';
            pillBorder = '#6B5E99';
            pillText = 'KA\u00c7TI';
            pillCol = '#FF8FA8';
          }
        }

        drawBox(ctx, cx + 5, cy + 88, CARD_W - 10, 20, pillFill, pillBorder, null);
        drawText(ctx, pillText, cx + CARD_W / 2, cy + 98, 8, pillCol, 'center', '#090A14');

        // Lock mini progress bar inside bottom of card
        if (st.lockTimer > 0) {
          var lPct = clamp(st.lockTimer / LOCK_DURATION, 0, 1);
          ctx.fillStyle = '#FF9933';
          ctx.fillRect(cx + 7, cy + 106, Math.round((CARD_W - 14) * lPct), 2);
        }
      }
    }

    function render(ctx) {
      if (destroyed) return;

      renderBackground(ctx);
      renderTopBand(ctx);
      renderReactor(ctx);
      renderTriggerButton(ctx);
      renderPlayerCards(ctx);

      if (screenFlashAlpha > 0 && screenFlashColor) {
        ctx.save();
        ctx.globalAlpha = screenFlashAlpha;
        ctx.fillStyle = screenFlashColor;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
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
