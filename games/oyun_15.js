/* Lemon Interactive - Social Box
 * Mini Game 15: Kod Soken (Hiz)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kod-soken';
  var GAME_NUMBER = '15';
  var GAME_TITLE = 'Kod S\u00f6ken';
  var GAME_GENRE = 'H\u0131z';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = '\u00dcstteki piksel ok \u015fifresini y\u00f6n tu\u015flar\u0131yla en h\u0131zl\u0131 tamamla!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Scoring & mechanic constants
  var STEP_POINTS = 4;
  var COMPLETE_BASE_POINTS = 15;
  var MAX_SPEED_BONUS = 15;
  var GOLDEN_BONUS = 15;
  var STREAK_BONUS = 10;
  var STREAK_THRESHOLD = 3;
  var WRONG_PENALTY = -6;
  var GOLDEN_INTERVAL = 4;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var PANEL_X = 14;
  var PANEL_Y = 84;
  var PANEL_W = 332;
  var PANEL_H = 184;

  var PAD_X = 14;
  var PAD_Y = 278;
  var PAD_W = 332;
  var PAD_H = 226;

  // Zero-dead-zone Voronoi bounds
  var VORONOI_MIN_X = 10;
  var VORONOI_MAX_X = 350;
  var VORONOI_MIN_Y = 276;
  var VORONOI_MAX_Y = 508;
  var VORONOI_MAX_DIST = 96;

  var SCORE_X = 10;
  var SCORE_Y = 514;
  var SCORE_W = 340;
  var SCORE_H = 112;

  var DIRECTIONS = ['up', 'down', 'left', 'right'];

  var DIR_META = {
    up: {
      dir: 'up',
      symbol: '\u25b2',
      keyHint: 'W',
      color: '#FFE600',
      light: '#FFF699',
      fill: '#3A330B',
      fillActive: '#5B4E0E',
      shadow: '#8F7D00',
      x: 116,
      y: 280,
      w: 128,
      h: 72,
      cx: 180,
      cy: 316
    },
    left: {
      dir: 'left',
      symbol: '\u25c0',
      keyHint: 'A',
      color: '#00F0FF',
      light: '#A3F9FF',
      fill: '#0A313D',
      fillActive: '#104E60',
      shadow: '#00818F',
      x: 16,
      y: 356,
      w: 152,
      h: 74,
      cx: 92,
      cy: 393
    },
    right: {
      dir: 'right',
      symbol: '\u25b6',
      keyHint: 'D',
      color: '#FF3366',
      light: '#FF9AB5',
      fill: '#3E0D1F',
      fillActive: '#611430',
      shadow: '#99183B',
      x: 192,
      y: 356,
      w: 152,
      h: 74,
      cx: 268,
      cy: 393
    },
    down: {
      dir: 'down',
      symbol: '\u25bc',
      keyHint: 'S',
      color: '#00FF9D',
      light: '#A3FFD9',
      fill: '#0B3A28',
      fillActive: '#115B3E',
      shadow: '#008F57',
      x: 116,
      y: 434,
      w: 128,
      h: 70,
      cx: 180,
      cy: 469
    }
  };

  var PAD_BUTTONS = [
    DIR_META.up,
    DIR_META.left,
    DIR_META.right,
    DIR_META.down
  ];

  // Bot difficulty parameters (human-fair balanced cadence)
  var BOT_CONFIG = {
    easy: {
      minStep: 0.52,
      maxStep: 0.74,
      errorRate: 0.14,
      newCodePauseMin: 0.65,
      newCodePauseMax: 0.95,
      startDelayMin: 0.60,
      startDelayMax: 0.95
    },
    normal: {
      minStep: 0.38,
      maxStep: 0.55,
      errorRate: 0.08,
      newCodePauseMin: 0.50,
      newCodePauseMax: 0.75,
      startDelayMin: 0.45,
      startDelayMax: 0.72
    },
    hard: {
      minStep: 0.30,
      maxStep: 0.44,
      errorRate: 0.04,
      newCodePauseMin: 0.42,
      newCodePauseMax: 0.62,
      startDelayMin: 0.35,
      startDelayMax: 0.58
    }
  };

  // Safe local drawing wrappers around window.LemonBox helpers
  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, rx, ry, rw, rh, fill, border, shadow);
      return;
    }
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 3, rw, rh);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(rx, ry, rw, rh);
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var str = String(text);
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, str, rx, ry, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round(size * 0.22));
      ctx.strokeStyle = outlineColor;
      ctx.lineJoin = 'round';
      ctx.strokeText(str, rx, ry);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(str, rx, ry);
    ctx.restore();
  }

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function hashSeed(a, b) {
    var h = (a ^ (b * 2654435761)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  function createSeededRng(seedVal) {
    var state = (seedVal >>> 0) || 151515;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      var t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getCodeLength(codeNumber) {
    if (codeNumber <= 3) return 3;
    if (codeNumber <= 7) return 4;
    return 5;
  }

  function getSpeedWindowForLength(len) {
    if (len <= 3) return 3.3;
    if (len === 4) return 4.1;
    return 4.9;
  }

  function isGoldenCode(codeNumber) {
    return codeNumber > 0 && (codeNumber % GOLDEN_INTERVAL === 0);
  }

  function generateCodeSequence(baseSeed, codeNumber) {
    var len = getCodeLength(codeNumber);
    var prng = createSeededRng(hashSeed(baseSeed, codeNumber * 7919 + 131));
    var seq = [];
    for (var i = 0; i < len; i++) {
      var idx = Math.floor(prng() * 4) % 4;
      var dir = DIRECTIONS[idx];
      // Prevent 3 identical arrows in a row for snappy readability
      if (i >= 2 && seq[i - 1] === dir && seq[i - 2] === dir) {
        idx = (idx + 1 + Math.floor(prng() * 3)) % 4;
        dir = DIRECTIONS[idx];
      }
      seq.push(dir);
    }
    return seq;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'OYUNCU');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1) + '.';
  }

  // Crisp pixel-art directional arrow renderer (no cross-platform Unicode drift)
  function drawPixelArrow(ctx, cx, cy, dir, unit, fillColor, highlightColor, shadowColor) {
    var u = Math.max(2, Math.round(unit));
    var ox = Math.round(cx);
    var oy = Math.round(cy);

    function drawShape(dx, dy, col) {
      ctx.fillStyle = col;
      if (dir === 'up') {
        // Triangular arrowhead + stem
        ctx.fillRect(ox + dx - u, oy + dy - u * 4, u * 2, u);
        ctx.fillRect(ox + dx - u * 2, oy + dy - u * 3, u * 4, u);
        ctx.fillRect(ox + dx - u * 3, oy + dy - u * 2, u * 6, u);
        ctx.fillRect(ox + dx - u * 4, oy + dy - u, u * 8, u);
        ctx.fillRect(ox + dx - u * 5, oy + dy, u * 10, u);
        ctx.fillRect(ox + dx - u * 2, oy + dy + u, u * 4, u * 3);
      } else if (dir === 'down') {
        ctx.fillRect(ox + dx - u * 2, oy + dy - u * 4, u * 4, u * 3);
        ctx.fillRect(ox + dx - u * 5, oy + dy - u, u * 10, u);
        ctx.fillRect(ox + dx - u * 4, oy + dy, u * 8, u);
        ctx.fillRect(ox + dx - u * 3, oy + dy + u, u * 6, u);
        ctx.fillRect(ox + dx - u * 2, oy + dy + u * 2, u * 4, u);
        ctx.fillRect(ox + dx - u, oy + dy + u * 3, u * 2, u);
      } else if (dir === 'left') {
        ctx.fillRect(ox + dx - u * 4, oy + dy - u, u, u * 2);
        ctx.fillRect(ox + dx - u * 3, oy + dy - u * 2, u, u * 4);
        ctx.fillRect(ox + dx - u * 2, oy + dy - u * 3, u, u * 6);
        ctx.fillRect(ox + dx - u, oy + dy - u * 4, u, u * 8);
        ctx.fillRect(ox + dx, oy + dy - u * 5, u, u * 10);
        ctx.fillRect(ox + dx + u, oy + dy - u * 2, u * 3, u * 4);
      } else {
        ctx.fillRect(ox + dx - u * 4, oy + dy - u * 2, u * 3, u * 4);
        ctx.fillRect(ox + dx - u, oy + dy - u * 5, u, u * 10);
        ctx.fillRect(ox + dx, oy + dy - u * 4, u, u * 8);
        ctx.fillRect(ox + dx + u, oy + dy - u * 3, u, u * 6);
        ctx.fillRect(ox + dx + u * 2, oy + dy - u * 2, u, u * 4);
        ctx.fillRect(ox + dx + u * 3, oy + dy - u, u, u * 2);
      }
    }

    if (shadowColor) {
      drawShape(0, Math.max(2, u), shadowColor);
    }
    drawShape(0, 0, fillColor);

    if (highlightColor) {
      ctx.fillStyle = highlightColor;
      if (dir === 'up') {
        ctx.fillRect(ox - u, oy - u * 4, u * 2, u);
        ctx.fillRect(ox - u * 2, oy - u * 3, u * 2, u);
      } else if (dir === 'down') {
        ctx.fillRect(ox - u * 2, oy - u * 4, u * 4, u);
      } else if (dir === 'left') {
        ctx.fillRect(ox - u * 3, oy - u * 2, u, u);
        ctx.fillRect(ox - u * 2, oy - u * 3, u, u);
        ctx.fillRect(ox + u, oy - u * 2, u * 3, u);
      } else {
        ctx.fillRect(ox - u * 4, oy - u * 2, u * 3, u);
        ctx.fillRect(ox - u, oy - u * 4, u, u * 2);
      }
    }
  }

  function drawPixelCheck(ctx, x, y, color) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry + 4, 2, 2);
    ctx.fillRect(rx + 2, ry + 6, 2, 2);
    ctx.fillRect(rx + 4, ry + 4, 2, 2);
    ctx.fillRect(rx + 6, ry + 2, 2, 2);
    ctx.fillRect(rx + 8, ry, 2, 2);
  }

  function createInstance(api) {
    var destroyed = false;
    var started = false;
    var elapsed = 0;
    var currentTimeLeft = api && typeof api.duration === 'number' ? api.duration : GAME_DURATION;
    var baseSeed = (api && typeof api.seed === 'number') ? (api.seed >>> 0) : 482915;
    var localRng = (api && typeof api.rng === 'function')
      ? api.rng
      : createSeededRng(baseSeed ^ 0x9E3779B9);

    var playerStates = {};
    var playerOrder = [];

    // Local visual feedback state
    var buttonPress = { up: 0, down: 0, left: 0, right: 0 };
    var buttonFlashColor = { up: null, down: null, left: null, right: null };
    var panelShakeTimer = 0;
    var errorBannerTimer = 0;
    var solveBannerTimer = 0;
    var solveBannerText = '';
    var solveBannerColor = '#00FF9D';
    var screenFlash = 0;
    var screenFlashColor = '#00F0FF';
    var codeTransitionFlash = 0;
    var slotPopAnim = [0, 0, 0, 0, 0];

    // Visual effects pools
    var sparks = [];
    var touchRipples = [];
    var bgStreams = [];

    function rng() {
      return localRng();
    }

    function initBgStreams() {
      bgStreams = [];
      for (var i = 0; i < 16; i++) {
        bgStreams.push({
          x: Math.floor(rng() * LOGICAL_W),
          y: 16 + Math.floor(rng() * (LOGICAL_H - 32)),
          w: 12 + Math.floor(rng() * 34),
          speed: 14 + rng() * 36,
          dir: rng() > 0.5 ? 1 : -1,
          color: i % 3 === 0 ? '#00F0FF' : (i % 3 === 1 ? '#B366FF' : '#00FF9D'),
          alpha: 0.05 + rng() * 0.06
        });
      }
    }

    function getBotProfile(difficulty) {
      if (difficulty === 'easy') return BOT_CONFIG.easy;
      if (difficulty === 'hard') return BOT_CONFIG.hard;
      return BOT_CONFIG.normal;
    }

    function initCodeForState(st, codeNumber) {
      st.codeNumber = codeNumber;
      st.sequence = generateCodeSequence(baseSeed, codeNumber);
      st.stepIndex = 0;
      st.codeElapsed = 0;
      st.codeSpeedWindow = getSpeedWindowForLength(st.sequence.length);
      st.isGolden = isGoldenCode(codeNumber);
      st.hadErrorInCurrentCode = false;
    }

    function ensureState(playerId) {
      if (!playerId) return null;
      if (playerStates[playerId]) return playerStates[playerId];

      var players = (api && Array.isArray(api.players)) ? api.players : [];
      var playerObj = null;
      var idx = 0;
      for (var i = 0; i < players.length; i++) {
        if (players[i] && players[i].id === playerId) {
          playerObj = players[i];
          idx = i;
          break;
        }
      }

      var isBot = !!(playerObj && playerObj.isBot);
      var diff = (playerObj && playerObj.difficulty) ? playerObj.difficulty : 'normal';
      var profile = getBotProfile(diff);

      var st = {
        id: playerId,
        slotIndex: idx,
        isBot: isBot,
        difficulty: diff,
        codeNumber: 1,
        solvedCount: 0,
        streak: 0,
        bestStreak: 0,
        sequence: [],
        stepIndex: 0,
        codeElapsed: 0,
        codeSpeedWindow: 3.3,
        isGolden: false,
        hadErrorInCurrentCode: false,
        botTimer: profile.startDelayMin + rng() * (profile.startDelayMax - profile.startDelayMin),
        cardFlash: 0,
        cardFlashColor: '#00FF9D',
        scorePop: 0,
        errorCount: 0
      };

      initCodeForState(st, 1);
      playerStates[playerId] = st;
      if (playerOrder.indexOf(playerId) === -1) {
        playerOrder.push(playerId);
      }
      return st;
    }

    function syncPlayersList() {
      var players = (api && Array.isArray(api.players)) ? api.players : [];
      playerOrder = [];
      for (var i = 0; i < players.length && i < 4; i++) {
        var p = players[i];
        if (!p || !p.id) continue;
        var st = ensureState(p.id);
        st.slotIndex = i;
        st.isBot = !!p.isBot;
        st.difficulty = p.difficulty || st.difficulty || 'normal';
        playerOrder.push(p.id);
      }
      if (api && api.localPlayerId && !playerStates[api.localPlayerId]) {
        ensureState(api.localPlayerId);
      }
    }

    function getSpeedBonus(st) {
      if (!st || st.codeSpeedWindow <= 0) return 0;
      var ratio = clamp(1 - (st.codeElapsed / st.codeSpeedWindow), 0, 1);
      return clamp(Math.round(ratio * MAX_SPEED_BONUS), 0, MAX_SPEED_BONUS);
    }

    function spawnSparks(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 55 + rng() * 145;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          size: rng() > 0.5 ? 4 : 3,
          color: color,
          life: 0.22 + rng() * 0.22,
          maxLife: 0.44
        });
      }
    }

    function spawnTouchRipple(x, y, targetX, targetY, color, snapped) {
      touchRipples.push({
        x: x,
        y: y,
        tx: targetX,
        ty: targetY,
        color: color,
        snapped: !!snapped,
        life: 0.22,
        maxLife: 0.22
      });
    }

    function getArrowBoxRect(seqLen, index) {
      var boxW, boxH, gap;
      if (seqLen <= 3) {
        boxW = 76;
        boxH = 76;
        gap = 14;
      } else if (seqLen === 4) {
        boxW = 66;
        boxH = 70;
        gap = 10;
      } else {
        boxW = 54;
        boxH = 64;
        gap = 7;
      }
      var totalW = seqLen * boxW + (seqLen - 1) * gap;
      var startX = PANEL_X + Math.floor((PANEL_W - totalW) / 2);
      var boxY = PANEL_Y + 46 + Math.floor((82 - boxH) / 2);
      return {
        x: startX + index * (boxW + gap),
        y: boxY,
        w: boxW,
        h: boxH,
        cx: startX + index * (boxW + gap) + boxW / 2,
        cy: boxY + boxH / 2
      };
    }

    function processDirectionInput(playerId, dir, isLocalActor, applyScoreToApi) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (DIRECTIONS.indexOf(dir) === -1) return;

      var st = ensureState(playerId);
      if (!st || !st.sequence || st.sequence.length === 0) return;

      var expectedDir = st.sequence[st.stepIndex];
      var meta = DIR_META[dir];

      if (isLocalActor) {
        buttonPress[dir] = 1.0;
        buttonFlashColor[dir] = (dir === expectedDir) ? meta.light : '#FF3366';
      }

      if (dir === expectedDir) {
        // Correct arrow!
        var completedStepIdx = st.stepIndex;
        var seqLen = st.sequence.length;
        var boxRect = getArrowBoxRect(seqLen, completedStepIdx);
        st.stepIndex += 1;

        if (st.stepIndex < seqLen) {
          // Intermediate step solved (+4)
          if (applyScoreToApi && typeof api.addScore === 'function') {
            api.addScore(playerId, STEP_POINTS);
          }
          st.cardFlash = 0.25;
          st.cardFlashColor = meta.color;
          st.scorePop = 0.55;

          if (isLocalActor) {
            slotPopAnim[completedStepIdx] = 1.0;
            spawnSparks(boxRect.cx, boxRect.cy, meta.color, 8);
            if (typeof api.burst === 'function') {
              api.burst(boxRect.cx, boxRect.cy, meta.color, 7);
            }
            if (typeof api.popup === 'function') {
              api.popup(boxRect.cx, boxRect.y - 4, '+' + STEP_POINTS, meta.color);
            }
            if (api.sfx && typeof api.sfx.tap === 'function') {
              api.sfx.tap();
            }
          }
        } else {
          // Entire cipher completed! Instant zero-wait progression
          var speedBonus = getSpeedBonus(st);
          var wasGolden = st.isGolden;
          var goldBonus = wasGolden ? GOLDEN_BONUS : 0;

          if (!st.hadErrorInCurrentCode) {
            st.streak += 1;
            if (st.streak > st.bestStreak) {
              st.bestStreak = st.streak;
            }
          } else {
            st.streak = 0;
          }

          var streakBonus = (!st.hadErrorInCurrentCode && st.streak >= STREAK_THRESHOLD)
            ? STREAK_BONUS
            : 0;

          var totalPoints = STEP_POINTS + COMPLETE_BASE_POINTS + speedBonus + goldBonus + streakBonus;

          if (applyScoreToApi && typeof api.addScore === 'function') {
            api.addScore(playerId, totalPoints);
          }

          st.solvedCount += 1;
          st.cardFlash = 0.65;
          st.cardFlashColor = wasGolden ? '#FFE600' : '#00FF9D';
          st.scorePop = 1.0;

          // Immediately open next code (ZERO wait!)
          initCodeForState(st, st.codeNumber + 1);

          if (isLocalActor) {
            codeTransitionFlash = 1.0;
            errorBannerTimer = 0;
            solveBannerTimer = 1.25;
            screenFlash = wasGolden ? 0.30 : 0.16;
            screenFlashColor = wasGolden ? '#FFE600' : '#00FF9D';

            var detailParts = [];
            if (wasGolden) detailParts.push('ALTIN +' + GOLDEN_BONUS);
            if (speedBonus > 0) detailParts.push('HIZ +' + speedBonus);
            if (streakBonus > 0) detailParts.push('SER\u0130 +' + STREAK_BONUS);

            solveBannerText = '\u2713 KIRILDI! +' + totalPoints +
              (detailParts.length > 0 ? ' (' + detailParts.slice(0, 2).join(' ') + ')' : '');
            solveBannerColor = wasGolden ? '#FFE600' : '#00FF9D';

            for (var k = 0; k < 5; k++) {
              slotPopAnim[k] = 0;
            }

            spawnSparks(PANEL_X + PANEL_W / 2, PANEL_Y + 86, wasGolden ? '#FFE600' : '#00FF9D', wasGolden ? 18 : 12);
            if (typeof api.burst === 'function') {
              api.burst(PANEL_X + PANEL_W / 2, PANEL_Y + 84, wasGolden ? '#FFE600' : '#00FF9D', wasGolden ? 20 : 12);
              if (wasGolden || streakBonus > 0) {
                api.burst(PANEL_X + PANEL_W / 2, PANEL_Y + 84, '#00F0FF', 10);
              }
            }
            if (typeof api.popup === 'function') {
              var popLabel = '+' + totalPoints + (wasGolden ? ' ALTIN!' : (streakBonus > 0 ? ' SER\u0130!' : '!'));
              api.popup(PANEL_X + PANEL_W / 2, PANEL_Y + 40, popLabel, wasGolden ? '#FFE600' : '#00FF9D');
            }
            if (typeof api.shake === 'function') {
              api.shake(wasGolden ? 3.2 : 1.6);
            }
            if (api.sfx) {
              if ((wasGolden || streakBonus > 0) && typeof api.sfx.combo === 'function') {
                api.sfx.combo(Math.max(2, st.streak || 2));
              } else if (typeof api.sfx.good === 'function') {
                api.sfx.good();
              }
            }
          }
        }
      } else {
        // Wrong arrow! (-6 points, shake, reset to step 0, break streak)
        st.stepIndex = 0;
        st.streak = 0;
        st.hadErrorInCurrentCode = true;
        st.errorCount += 1;
        st.cardFlash = 0.45;
        st.cardFlashColor = '#FF3366';

        if (applyScoreToApi && typeof api.addScore === 'function') {
          api.addScore(playerId, WRONG_PENALTY);
        }

        if (isLocalActor) {
          panelShakeTimer = 0.36;
          errorBannerTimer = 0.85;
          solveBannerTimer = 0;
          screenFlash = 0.22;
          screenFlashColor = '#FF3366';
          for (var s = 0; s < 5; s++) {
            slotPopAnim[s] = 0;
          }

          spawnSparks(PANEL_X + PANEL_W / 2, PANEL_Y + 90, '#FF3366', 10);
          if (typeof api.burst === 'function') {
            api.burst(PANEL_X + PANEL_W / 2, PANEL_Y + 90, '#FF3366', 10);
          }
          if (typeof api.popup === 'function') {
            api.popup(PANEL_X + PANEL_W / 2, PANEL_Y + 54, 'HATALI TU\u015e! -6', '#FF3366');
          }
          if (typeof api.shake === 'function') {
            api.shake(4.0);
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        }
      }
    }

    function dispatchLocalDirection(dir, tapX, tapY, snapped) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (DIRECTIONS.indexOf(dir) === -1) return;

      var localId = api && api.localPlayerId ? api.localPlayerId : (playerOrder[0] || 'p1');
      var meta = DIR_META[dir];
      if (typeof tapX === 'number' && typeof tapY === 'number') {
        spawnTouchRipple(tapX, tapY, meta.cx, meta.cy, meta.color, snapped);
      }

      var isHost = !api || api.isHost !== false;
      if (isHost) {
        processDirectionInput(localId, dir, true, true);
      } else {
        // Guest: instant responsive local visual/state prediction + send action to Host
        processDirectionInput(localId, dir, true, false);
        if (api && typeof api.sendAction === 'function') {
          api.sendAction({ type: 'dir', dir: dir });
        }
      }
    }

    // Zero-dead-zone touch hit test: direct rect first, then Voronoi within 96px
    function hitTestKeypad(x, y) {
      var i, btn;
      for (i = 0; i < PAD_BUTTONS.length; i++) {
        btn = PAD_BUTTONS[i];
        if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
          return { dir: btn.dir, snapped: false };
        }
      }

      if (
        x >= VORONOI_MIN_X &&
        x <= VORONOI_MAX_X &&
        y >= VORONOI_MIN_Y &&
        y <= VORONOI_MAX_Y
      ) {
        var bestBtn = null;
        var bestDist = Infinity;
        for (i = 0; i < PAD_BUTTONS.length; i++) {
          btn = PAD_BUTTONS[i];
          var dx = x - btn.cx;
          var dy = y - btn.cy;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < bestDist) {
            bestDist = dist;
            bestBtn = btn;
          }
        }
        if (bestBtn && bestDist <= VORONOI_MAX_DIST) {
          return { dir: bestBtn.dir, snapped: true };
        }
      }
      return null;
    }

    function updateBots(dt) {
      // Only Host simulates bots authoritatively
      if (api && api.isHost === false) return;

      var players = (api && Array.isArray(api.players)) ? api.players : [];
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!p || !p.isBot) continue;

        var st = ensureState(p.id);
        if (!st) continue;

        var profile = getBotProfile(p.difficulty || st.difficulty);
        st.botTimer -= dt;

        var guard = 0;
        while (st.botTimer <= 0 && guard < 3 && currentTimeLeft > 0) {
          guard += 1;
          var expectedDir = st.sequence[st.stepIndex];
          var chosenDir = expectedDir;

          if (rng() < profile.errorRate) {
            // Pick one of the 3 wrong directions
            var wrongIdx = Math.floor(rng() * 3);
            for (var d = 0; d < 4; d++) {
              if (DIRECTIONS[d] === expectedDir) continue;
              if (wrongIdx === 0) {
                chosenDir = DIRECTIONS[d];
                break;
              }
              wrongIdx -= 1;
            }
          }

          var prevCodeNum = st.codeNumber;
          processDirectionInput(p.id, chosenDir, false, true);

          var stepInterval = profile.minStep + rng() * (profile.maxStep - profile.minStep);
          if (st.codeNumber !== prevCodeNum) {
            // Brief natural perception pause when new code appears
            stepInterval += profile.newCodePauseMin + rng() * (profile.newCodePauseMax - profile.newCodePauseMin);
          } else if (chosenDir !== expectedDir) {
            // Brief recovery hesitation after making an error
            stepInterval += 0.14 + rng() * 0.12;
          }
          st.botTimer += stepInterval;
        }
      }
    }

    function start() {
      destroyed = false;
      started = true;
      elapsed = 0;
      currentTimeLeft = api && typeof api.duration === 'number' ? api.duration : GAME_DURATION;
      baseSeed = (api && typeof api.seed === 'number') ? (api.seed >>> 0) : 482915;

      playerStates = {};
      playerOrder = [];
      sparks = [];
      touchRipples = [];
      buttonPress = { up: 0, down: 0, left: 0, right: 0 };
      buttonFlashColor = { up: null, down: null, left: null, right: null };
      panelShakeTimer = 0;
      errorBannerTimer = 0;
      solveBannerTimer = 0;
      solveBannerText = '';
      screenFlash = 0;
      codeTransitionFlash = 0;
      slotPopAnim = [0, 0, 0, 0, 0];

      initBgStreams();
      syncPlayersList();

      if (api && api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }
    }

    function update(dt, timeLeft) {
      if (destroyed || !started) return;
      var safeDt = clamp(dt || 0, 0, 0.1);
      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = Math.max(0, timeLeft);
      } else {
        currentTimeLeft = Math.max(0, currentTimeLeft - safeDt);
      }

      syncPlayersList();

      // Advance per-player code speed timer and card animations
      for (var i = 0; i < playerOrder.length; i++) {
        var st = playerStates[playerOrder[i]];
        if (!st) continue;
        if (currentTimeLeft > 0) {
          st.codeElapsed += safeDt;
        }
        if (st.cardFlash > 0) {
          st.cardFlash = Math.max(0, st.cardFlash - safeDt * 2.2);
        }
        if (st.scorePop > 0) {
          st.scorePop = Math.max(0, st.scorePop - safeDt * 3.4);
        }
      }

      // Bot AI updates
      if (currentTimeLeft > 0) {
        updateBots(safeDt);
      }

      // Decay UI timers & button press animations
      for (var d = 0; d < DIRECTIONS.length; d++) {
        var key = DIRECTIONS[d];
        if (buttonPress[key] > 0) {
          buttonPress[key] = Math.max(0, buttonPress[key] - safeDt * 7.5);
        }
      }

      for (var s = 0; s < slotPopAnim.length; s++) {
        if (slotPopAnim[s] > 0) {
          slotPopAnim[s] = Math.max(0, slotPopAnim[s] - safeDt * 5.0);
        }
      }

      if (panelShakeTimer > 0) panelShakeTimer = Math.max(0, panelShakeTimer - safeDt);
      if (errorBannerTimer > 0) errorBannerTimer = Math.max(0, errorBannerTimer - safeDt);
      if (solveBannerTimer > 0) solveBannerTimer = Math.max(0, solveBannerTimer - safeDt);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 2.8);
      if (codeTransitionFlash > 0) codeTransitionFlash = Math.max(0, codeTransitionFlash - safeDt * 4.5);

      // Background streams
      for (var b = 0; b < bgStreams.length; b++) {
        var stream = bgStreams[b];
        stream.x += stream.dir * stream.speed * safeDt;
        if (stream.dir > 0 && stream.x > LOGICAL_W + 10) {
          stream.x = -stream.w - 10;
        } else if (stream.dir < 0 && stream.x + stream.w < -10) {
          stream.x = LOGICAL_W + 10;
        }
      }

      // Local sparks
      for (var p = sparks.length - 1; p >= 0; p--) {
        var sp = sparks[p];
        sp.life -= safeDt;
        if (sp.life <= 0) {
          sparks.splice(p, 1);
        } else {
          sp.x += sp.vx * safeDt;
          sp.y += sp.vy * safeDt;
          sp.vy += 240 * safeDt;
        }
      }

      // Touch ripples
      for (var r = touchRipples.length - 1; r >= 0; r--) {
        var rp = touchRipples[r];
        rp.life -= safeDt;
        if (rp.life <= 0) {
          touchRipples.splice(r, 1);
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      // Ignore pointer events meant for a different player if explicitly specified
      if (playerId && api && api.localPlayerId && playerId !== api.localPlayerId) {
        return;
      }
      var hit = hitTestKeypad(x, y);
      if (!hit) return;
      dispatchLocalDirection(hit.dir, x, y, hit.snapped);
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      var dir = null;
      if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        dir = 'up';
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        dir = 'down';
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        dir = 'left';
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        dir = 'right';
      }
      if (!dir) return;
      var meta = DIR_META[dir];
      dispatchLocalDirection(dir, meta.cx, meta.cy, false);
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!playerId || !action || action.type !== 'dir') return;
      if (DIRECTIONS.indexOf(action.dir) === -1) return;
      if (api && playerId === api.localPlayerId) return;

      var isHost = !api || api.isHost !== false;
      processDirectionInput(playerId, action.dir, false, isHost);
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx) {
      // Deep cyber indigo backdrop
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle 16px pixel grid
      ctx.fillStyle = '#181B33';
      var gx, gy;
      for (gx = 16; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (gy = 16; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Subtle drifting cyber data bars
      for (var i = 0; i < bgStreams.length; i++) {
        var st = bgStreams[i];
        ctx.save();
        ctx.globalAlpha = st.alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.w, 2);
        ctx.restore();
      }
    }

    function renderTopBand(ctx, localSt) {
      var isGolden = localSt ? localSt.isGolden : false;
      var borderCol = isGolden ? '#FFE600' : '#00F0FF';

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', borderCol, '#090A16');

      // Top highlight pixel strip
      ctx.fillStyle = isGolden ? 'rgba(255,230,0,0.16)' : 'rgba(0,240,255,0.12)';
      ctx.fillRect(TOP_X + 3, TOP_Y + 3, TOP_W - 6, 4);

      var codeNum = localSt ? localSt.codeNumber : 1;
      var solvedCount = localSt ? localSt.solvedCount : 0;
      var streak = localSt ? localSt.streak : 0;

      // Left: Current cipher badge & solved count
      var codeLabel = (isGolden ? '\u2605 ' : '') + '\u015e\u0130FRE #' + codeNum;
      drawText(ctx, codeLabel, TOP_X + 10, TOP_Y + 9, 12, isGolden ? '#FFE600' : '#00F0FF', 'left', '#0A0B18');

      var solvedLabel = '\u00c7\u00d6Z\u00dcLEN: ' + solvedCount;
      drawText(ctx, solvedLabel, TOP_X + 124, TOP_Y + 12, 8, '#A9B5E0', 'left', '#0A0B18');

      // Right: Flawless streak badge
      var streakActive = streak >= STREAK_THRESHOLD;
      var streakBoxW = streakActive ? 108 : 82;
      var streakBoxX = TOP_X + TOP_W - streakBoxW - 8;
      var streakBoxY = TOP_Y + 7;
      var streakFill = streakActive ? '#2E2A0B' : (streak > 0 ? '#122938' : '#14172C');
      var streakBorder = streakActive ? '#FFE600' : (streak > 0 ? '#00FF9D' : '#3B426B');
      drawBox(ctx, streakBoxX, streakBoxY, streakBoxW, 22, streakFill, streakBorder, '#090A16');

      var streakText = streakActive
        ? ('SER\u0130 x' + streak + ' +10')
        : ('SER\u0130 x' + streak);
      drawText(
        ctx,
        streakText,
        streakBoxX + streakBoxW / 2,
        streakBoxY + 6,
        9,
        streakActive ? '#FFE600' : (streak > 0 ? '#00FF9D' : '#7B86B8'),
        'center',
        '#0A0B18'
      );

      // Bottom row of top band: Decreasing Speed Bonus Bar (+15 -> +0)
      var speedBonus = localSt ? getSpeedBonus(localSt) : MAX_SPEED_BONUS;
      var speedRatio = localSt && localSt.codeSpeedWindow > 0
        ? clamp(1 - (localSt.codeElapsed / localSt.codeSpeedWindow), 0, 1)
        : 1;

      var barColor = '#00FF9D';
      if (speedBonus <= 4) {
        barColor = '#FF3366';
      } else if (speedBonus <= 9) {
        barColor = '#FFE600';
      }

      drawText(ctx, 'HIZ BONUSU', TOP_X + 10, TOP_Y + 41, 8, '#D2DCFF', 'left', '#0A0B18');

      var barX = TOP_X + 94;
      var barY = TOP_Y + 38;
      var barW = 192;
      var barH = 16;

      drawBox(ctx, barX, barY, barW, barH, '#0D1022', '#3A4370', null);

      var innerW = barW - 6;
      var fillW = Math.round(innerW * speedRatio);
      if (fillW > 0) {
        ctx.fillStyle = barColor;
        ctx.fillRect(barX + 3, barY + 3, fillW, barH - 6);
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(barX + 3, barY + 3, fillW, 3);
      }

      // 15 subtle pixel notch dividers
      ctx.fillStyle = 'rgba(12, 14, 30, 0.55)';
      for (var seg = 1; seg < 15; seg++) {
        var nx = barX + 3 + Math.round((innerW / 15) * seg);
        ctx.fillRect(nx, barY + 3, 1, barH - 6);
      }

      // Numeric speed bonus readout (+15 -> +0)
      drawText(
        ctx,
        '+' + speedBonus,
        TOP_X + TOP_W - 10,
        TOP_Y + 39,
        11,
        barColor,
        'right',
        '#0A0B18'
      );
    }

    function renderCipherPanel(ctx, localSt) {
      var shakeX = 0;
      if (panelShakeTimer > 0) {
        shakeX = Math.round(Math.sin(panelShakeTimer * 65) * 6 * (panelShakeTimer / 0.36));
      }

      var px = PANEL_X + shakeX;
      var py = PANEL_Y;
      var isGolden = localSt ? localSt.isGolden : false;
      var isError = errorBannerTimer > 0;

      var borderCol = isError ? '#FF3366' : (isGolden ? '#FFE600' : '#00F0FF');
      var bgCol = isError ? '#271224' : (isGolden ? '#221E14' : '#151830');

      drawBox(ctx, px, py, PANEL_W, PANEL_H, bgCol, borderCol, '#080A16');

      // Subtle cyber scanlines inside panel
      ctx.fillStyle = 'rgba(255,255,255,0.025)';
      for (var sy = py + 6; sy < py + PANEL_H - 6; sy += 6) {
        ctx.fillRect(px + 4, sy, PANEL_W - 8, 2);
      }

      // New-code flash overlay
      if (codeTransitionFlash > 0) {
        ctx.save();
        ctx.globalAlpha = codeTransitionFlash * 0.24;
        ctx.fillStyle = isGolden ? '#FFE600' : '#00F0FF';
        ctx.fillRect(px + 3, py + 3, PANEL_W - 6, PANEL_H - 6);
        ctx.restore();
      }

      // Panel header strip (y: py+8 .. py+30)
      var seq = localSt && localSt.sequence ? localSt.sequence : ['up', 'left', 'right'];
      var stepIdx = localSt ? localSt.stepIndex : 0;

      if (isGolden) {
        var goldPulse = 0.7 + 0.3 * Math.sin(elapsed * 10);
        ctx.save();
        ctx.globalAlpha = 0.16 * goldPulse;
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(px + 4, py + 4, PANEL_W - 8, 26);
        ctx.restore();
        drawText(ctx, '\u2605 ALTIN \u015e\u0130FRE (+15 EK) \u2605', px + 12, py + 11, 9, '#FFE600', 'left', '#0A0B18');
      } else {
        drawText(ctx, 'S\u0130BER \u015e\u0130FRE K\u0130L\u0130D\u0130', px + 12, py + 11, 9, '#9AA8DC', 'left', '#0A0B18');
      }

      // Step counter pill on right
      var stepBadgeText = 'ADIM ' + Math.min(stepIdx + 1, seq.length) + '/' + seq.length;
      drawBox(ctx, px + PANEL_W - 86, py + 7, 76, 20, '#0E1124', isGolden ? '#FFE600' : '#3E4A7D', null);
      drawText(ctx, stepBadgeText, px + PANEL_W - 48, py + 12, 8, '#FFFFFF', 'center', '#0A0B18');

      // Divider line
      ctx.fillStyle = isGolden ? 'rgba(255,230,0,0.28)' : 'rgba(0,240,255,0.22)';
      ctx.fillRect(px + 10, py + 32, PANEL_W - 20, 2);

      // Sequence arrow tiles (y: py+42 .. py+132)
      var pulse = Math.sin(elapsed * 11);
      var arrowUnit = seq.length <= 3 ? 5 : (seq.length === 4 ? 4 : 3.5);

      for (var i = 0; i < seq.length; i++) {
        var dir = seq[i];
        var meta = DIR_META[dir];
        var rect = getArrowBoxRect(seq.length, i);
        var bx = rect.x + shakeX;
        var by = rect.y;
        var bw = rect.w;
        var bh = rect.h;

        var isSolved = i < stepIdx;
        var isCurrent = i === stepIdx;

        // Connector dot between tiles
        if (i > 0) {
          var prevRect = getArrowBoxRect(seq.length, i - 1);
          var midX = Math.round((prevRect.x + prevRect.w + rect.x) / 2) + shakeX;
          var midY = Math.round(rect.cy);
          ctx.fillStyle = i <= stepIdx ? '#00FF9D' : '#3E4774';
          ctx.fillRect(midX - 2, midY - 2, 4, 4);
        }

        if (isCurrent) {
          // Animated pulsing scale & neon halo for active target arrow
          var grow = Math.round(2 + (pulse + 1) * 2.2);
          var gx = bx - grow;
          var gy = by - grow;
          var gw = bw + grow * 2;
          var gh = bh + grow * 2;

          // Target downward indicator above active box
          var indY = Math.round(py + 35 + Math.sin(elapsed * 12) * 2);
          ctx.fillStyle = meta.color;
          ctx.fillRect(Math.round(bx + bw / 2) - 5, indY, 10, 2);
          ctx.fillRect(Math.round(bx + bw / 2) - 3, indY + 2, 6, 2);
          ctx.fillRect(Math.round(bx + bw / 2) - 1, indY + 4, 2, 2);

          // Outer glow aura
          ctx.save();
          ctx.globalAlpha = 0.25 + 0.14 * pulse;
          ctx.fillStyle = meta.color;
          ctx.fillRect(gx - 3, gy - 3, gw + 6, gh + 6);
          ctx.restore();

          drawBox(ctx, gx, gy, gw, gh, meta.fillActive, '#FFFFFF', meta.shadow);

          // Crisp colored inner frame
          ctx.strokeStyle = meta.color;
          ctx.lineWidth = 2;
          ctx.strokeRect(gx + 3, gy + 3, gw - 6, gh - 6);

          // Corner targeting brackets
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(gx - 2, gy - 2, 8, 2);
          ctx.fillRect(gx - 2, gy - 2, 2, 8);
          ctx.fillRect(gx + gw - 6, gy - 2, 8, 2);
          ctx.fillRect(gx + gw, gy - 2, 2, 8);
          ctx.fillRect(gx - 2, gy + gh, 8, 2);
          ctx.fillRect(gx - 2, gy + gh - 6, 2, 8);
          ctx.fillRect(gx + gw - 6, gy + gh, 8, 2);
          ctx.fillRect(gx + gw, gy + gh - 6, 2, 8);

          drawPixelArrow(ctx, bx + bw / 2, by + bh / 2, dir, arrowUnit + 0.5, meta.color, '#FFFFFF', '#0A0B18');
        } else if (isSolved) {
          // Bright approved solved tile
          var popOffset = Math.round((slotPopAnim[i] || 0) * 4);
          var syBox = by - popOffset;
          drawBox(ctx, bx, syBox, bw, bh, '#0E3B2B', '#00FF9D', '#061A13');

          // Approved subtle sheen
          ctx.fillStyle = 'rgba(0,255,157,0.18)';
          ctx.fillRect(bx + 3, syBox + 3, bw - 6, Math.floor(bh * 0.45));

          drawPixelArrow(ctx, bx + bw / 2, syBox + bh / 2 + 2, dir, arrowUnit * 0.88, meta.light, '#FFFFFF', '#082018');

          // Bright checkmark badge in top-right corner
          drawBox(ctx, bx + bw - 16, syBox + 3, 13, 13, '#00FF9D', '#FFFFFF', null);
          drawPixelCheck(ctx, bx + bw - 14, syBox + 5, '#0A1A14');
        } else {
          // Upcoming color-coded arrow tile (readable for look-ahead)
          drawBox(ctx, bx, by, bw, bh, meta.fill, meta.color, '#090B17');
          ctx.save();
          ctx.globalAlpha = 0.82;
          drawPixelArrow(ctx, bx + bw / 2, by + bh / 2, dir, arrowUnit * 0.9, meta.color, meta.light, '#0A0B18');
          ctx.restore();
        }
      }

      // Panel footer status strip (y: py+140 .. py+174)
      var footX = px + 10;
      var footY = py + 142;
      var footW = PANEL_W - 20;
      var footH = 32;

      if (errorBannerTimer > 0) {
        drawBox(ctx, footX, footY, footW, footH, '#4A0F22', '#FF3366', '#15050B');
        drawText(ctx, 'HATALI TU\u015e! (-6)  BA\u015eA D\u00d6N\u00dcLD\u00dc', footX + footW / 2, footY + 10, 9, '#FFE6EC', 'center', '#1A040B');
      } else if (solveBannerTimer > 0) {
        var isGoldBanner = solveBannerColor === '#FFE600';
        drawBox(ctx, footX, footY, footW, footH, isGoldBanner ? '#3B320B' : '#0B3A29', solveBannerColor, '#081410');
        drawText(ctx, solveBannerText, footX + footW / 2, footY + 10, 9, solveBannerColor, 'center', '#080B14');
      } else {
        drawBox(ctx, footX, footY, footW, footH, '#101328', '#2B335C', null);
        var infoText;
        var infoCol = '#B7C4F2';
        if (isGolden) {
          infoText = 'OK +4  \u2022  ALTIN \u015e\u0130FRE +30 + HIZ!';
          infoCol = '#FFE600';
        } else if (localSt && localSt.streak >= STREAK_THRESHOLD - 1) {
          infoText = 'OK +4  \u2022  HATASIZ SER\u0130 +10 HAZIR!';
          infoCol = '#00FF9D';
        } else {
          infoText = 'OK +4  \u2022  TAMAMLA +15 + HIZ BONUSU';
        }
        drawText(ctx, infoText, footX + footW / 2, footY + 10, 8, infoCol, 'center', '#090B16');
      }
    }

    function renderKeypad(ctx) {
      // Cyber deck backdrop inside x:14..346, y:278..504
      drawBox(ctx, PAD_X, PAD_Y, PAD_W, PAD_H, '#14172E', '#2A335C', '#080914');

      // Subtle Voronoi active zone corner indicators
      ctx.fillStyle = 'rgba(0, 240, 255, 0.14)';
      // Top-left & top-right corner dots
      ctx.fillRect(PAD_X + 10, PAD_Y + 10, 12, 2);
      ctx.fillRect(PAD_X + 10, PAD_Y + 10, 2, 12);
      ctx.fillRect(PAD_X + PAD_W - 22, PAD_Y + 10, 12, 2);
      ctx.fillRect(PAD_X + PAD_W - 12, PAD_Y + 10, 2, 12);
      // Bottom-left & bottom-right corner dots
      ctx.fillRect(PAD_X + 10, PAD_Y + PAD_H - 12, 12, 2);
      ctx.fillRect(PAD_X + 10, PAD_Y + PAD_H - 22, 2, 12);
      ctx.fillRect(PAD_X + PAD_W - 22, PAD_Y + PAD_H - 12, 12, 2);
      ctx.fillRect(PAD_X + PAD_W - 12, PAD_Y + PAD_H - 22, 2, 12);

      // Decorative cyber circuit lines connecting center core to 4 keys
      var hubCx = 180;
      var hubCy = 393;
      ctx.fillStyle = '#252E54';
      ctx.fillRect(hubCx - 2, 352, 4, 82);
      ctx.fillRect(166, hubCy - 2, 28, 4);

      // Center cyber core LED hub
      var corePulse = 0.55 + 0.45 * Math.sin(elapsed * 5);
      drawBox(ctx, hubCx - 8, hubCy - 12, 16, 24, '#1B2142', '#00F0FF', '#090B16');
      ctx.save();
      ctx.globalAlpha = corePulse;
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(hubCx - 3, hubCy - 5, 6, 10);
      ctx.restore();

      // Render all 4 giant tactile pixel direction keys
      for (var i = 0; i < PAD_BUTTONS.length; i++) {
        var btn = PAD_BUTTONS[i];
        var press = buttonPress[btn.dir] || 0;
        var downShift = Math.round(press * 4);
        var bx = btn.x;
        var by = btn.y + downShift;
        var bw = btn.w;
        var bh = btn.h - downShift;

        // Deep 3D pixel base shadow
        ctx.fillStyle = '#090B16';
        ctx.fillRect(btn.x + 2, btn.y + btn.h - 2, btn.w, 4);
        ctx.fillStyle = btn.shadow;
        ctx.fillRect(btn.x, btn.y + btn.h - 6, btn.w, 6);

        var fillCol = press > 0.15 ? btn.fillActive : btn.fill;
        var borderCol = press > 0.15 ? (buttonFlashColor[btn.dir] || '#FFFFFF') : btn.color;

        drawBox(ctx, bx, by, bw, bh - 2, fillCol, borderCol, null);

        // Specular top bevel strip
        ctx.fillStyle = press > 0.15 ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.14)';
        ctx.fillRect(bx + 4, by + 3, bw - 8, 5);

        // Colored accent bar along bottom inside key
        ctx.fillStyle = btn.color;
        ctx.fillRect(bx + 6, by + bh - 8, bw - 12, 3);

        // Press glow overlay
        if (press > 0.05) {
          ctx.save();
          ctx.globalAlpha = press * 0.28;
          ctx.fillStyle = buttonFlashColor[btn.dir] || btn.color;
          ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 6);
          ctx.restore();
        }

        // Giant centered pixel arrow
        drawPixelArrow(
          ctx,
          bx + bw / 2,
          by + (bh - 4) / 2,
          btn.dir,
          5,
          press > 0.2 ? '#FFFFFF' : btn.color,
          '#FFFFFF',
          '#090B16'
        );

        // Subtle keyboard hint tag in bottom-right corner
        drawText(ctx, btn.keyHint, bx + bw - 9, by + bh - 21, 8, 'rgba(255,255,255,0.45)', 'right', '#090B16');
      }

      // Render touch ripples (including Voronoi snap confirmation)
      for (var r = 0; r < touchRipples.length; r++) {
        var rp = touchRipples[r];
        var t = 1 - (rp.life / rp.maxLife);
        var rad = Math.round(6 + t * 24);
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.75;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(rp.x - rad), Math.round(rp.y - rad), rad * 2, rad * 2);
        if (rp.snapped) {
          ctx.beginPath();
          ctx.moveTo(Math.round(rp.x), Math.round(rp.y));
          ctx.lineTo(Math.round(rp.tx), Math.round(rp.ty));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function renderScoreboard(ctx) {
      var players = (api && Array.isArray(api.players)) ? api.players : [];
      var count = Math.min(4, players.length);
      if (count === 0) return;

      // Determine leader score for crown/gold highlight
      var topScore = 0;
      for (var i = 0; i < count; i++) {
        var sc = (players[i] && typeof players[i].score === 'number') ? players[i].score : 0;
        if (sc > topScore) topScore = sc;
      }

      var cardW = 80;
      var cardGap = 6;
      var totalW = count * cardW + (count - 1) * cardGap;
      var startX = SCORE_X + Math.floor((SCORE_W - totalW) / 2);
      var cardY = SCORE_Y + 2;
      var cardH = SCORE_H - 4;

      for (var idx = 0; idx < count; idx++) {
        var p = players[idx];
        var st = ensureState(p.id);
        var cx = startX + idx * (cardW + cardGap);
        var isLocal = api && p.id === api.localPlayerId;
        var scoreVal = typeof p.score === 'number' ? p.score : 0;
        var isLeader = topScore > 0 && scoreVal === topScore;

        var fillCol = isLocal ? '#1D2446' : '#161932';
        var borderCol = isLocal ? '#00F0FF' : (isLeader ? '#FFE600' : '#333C68');

        drawBox(ctx, cx, cardY, cardW, cardH, fillCol, borderCol, '#080914');

        // Activity flash tint
        if (st && st.cardFlash > 0) {
          ctx.save();
          ctx.globalAlpha = st.cardFlash * 0.25;
          ctx.fillStyle = st.cardFlashColor || '#00FF9D';
          ctx.fillRect(cx + 2, cardY + 2, cardW - 4, cardH - 4);
          ctx.restore();
        }

        // Local player / Leader top accent bar
        if (isLocal || isLeader) {
          ctx.fillStyle = isLocal ? '#00F0FF' : '#FFE600';
          ctx.fillRect(cx + 4, cardY + 2, cardW - 8, 2);
        }

        // Player name (clean margin below top border)
        var displayName = truncateName(p.name || ('P' + (idx + 1)), 8);
        drawText(
          ctx,
          displayName,
          cx + cardW / 2,
          cardY + 11,
          8,
          isLocal ? '#00F0FF' : '#DCE4FF',
          'center',
          '#090B16'
        );

        // Avatar (28x28)
        var avSize = 28;
        var avX = Math.round(cx + (cardW - avSize) / 2);
        var avY = cardY + 21;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, avSize);
        } else {
          drawBox(ctx, avX, avY, avSize, avSize, '#28305A', '#00F0FF', null);
        }

        // Streak badge neatly inside card border at top-right of avatar
        if (st && st.streak > 0) {
          var badgeCol = st.streak >= STREAK_THRESHOLD ? '#FFE600' : '#00FF9D';
          var badgeBg = st.streak >= STREAK_THRESHOLD ? '#3B3209' : '#0B3626';
          drawBox(ctx, cx + cardW - 26, cardY + 21, 20, 12, badgeBg, badgeCol, null);
          drawText(ctx, 'x' + st.streak, cx + cardW - 16, cardY + 27, 7, badgeCol, 'center', '#090B16');
        }

        // Solved codes count ("X ŞİFRE")
        var solvedNum = st ? st.solvedCount : 0;
        drawText(
          ctx,
          solvedNum + ' \u015e\u0130FRE',
          cx + cardW / 2,
          cardY + 54,
          7,
          solvedNum > 0 ? '#00FF9D' : '#8A96C4',
          'center',
          '#090B16'
        );

        // Live mini cipher progress LEDs
        if (st && st.sequence) {
          var len = st.sequence.length;
          var dotSize = 6;
          var dotGap = 3;
          var dotsW = len * dotSize + (len - 1) * dotGap;
          var dotsX = Math.round(cx + (cardW - dotsW) / 2);
          var dotsY = cardY + 67;
          for (var d = 0; d < len; d++) {
            var dx = dotsX + d * (dotSize + dotGap);
            var dDir = st.sequence[d];
            if (d < st.stepIndex) {
              ctx.fillStyle = '#00FF9D';
            } else if (d === st.stepIndex) {
              ctx.fillStyle = DIR_META[dDir].color;
            } else {
              ctx.fillStyle = '#2B335A';
            }
            ctx.fillRect(dx, dotsY, dotSize, dotSize);
          }
        }

        // Live score readout
        var popScale = st && st.scorePop > 0 ? Math.round(st.scorePop * 2) : 0;
        var scoreColor = isLeader ? '#FFE600' : (isLocal ? '#FFFFFF' : '#E2E9FF');
        drawText(
          ctx,
          String(scoreVal),
          cx + cardW / 2,
          cardY + 80 - popScale,
          12 + popScale,
          scoreColor,
          'center',
          '#090B16'
        );
      }
    }

    function renderParticlesAndFlash(ctx) {
      for (var i = 0; i < sparks.length; i++) {
        var sp = sparks[i];
        var alpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }

      if (screenFlash > 0) {
        ctx.save();
        ctx.globalAlpha = screenFlash * 0.25;
        ctx.fillStyle = screenFlashColor;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
      }
    }

    function render(ctx) {
      if (destroyed || !ctx) return;

      var localId = api && api.localPlayerId ? api.localPlayerId : (playerOrder[0] || null);
      var localSt = localId ? ensureState(localId) : null;

      renderBackground(ctx);
      renderTopBand(ctx, localSt);
      renderCipherPanel(ctx, localSt);
      renderKeypad(ctx);
      renderScoreboard(ctx);
      renderParticlesAndFlash(ctx);
    }

    function destroy() {
      destroyed = true;
      started = false;
      sparks = [];
      touchRipples = [];
      bgStreams = [];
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
