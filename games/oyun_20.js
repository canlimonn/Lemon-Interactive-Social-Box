/* Lemon Interactive - Social Box
 * Mini Game 20: Yorunge Atisi (Zamanlama)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'yorunge-atisi';
  var GAME_NUMBER = '20';
  var GAME_TITLE = 'Y\u00f6r\u00fcnge At\u0131\u015f\u0131';
  var GAME_GENRE = 'Zamanlama';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = 'D\u00f6nen kaps\u00fcl\u00fc hareketli kap\u0131 aral\u0131\u011f\u0131ndayken dokunup f\u0131rlat!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;
  var TWO_PI = Math.PI * 2;
  var DEG_TO_RAD = Math.PI / 180;
  var RAD_TO_DEG = 180 / Math.PI;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var REACTOR_X = 16;
  var REACTOR_Y = 84;
  var REACTOR_W = 328;
  var REACTOR_H = 326;
  var CORE_CX = 180;
  var CORE_CY = 246;
  var R_ORBIT = 82;
  var R_GATE = 118;

  var BTN_X = 20;
  var BTN_Y = 418;
  var BTN_W = 320;
  var BTN_H = 86;

  // Generous mobile touch zone
  var TOUCH_MIN_X = 10;
  var TOUCH_MAX_X = 350;
  var TOUCH_MIN_Y = 80;
  var TOUCH_MAX_Y = 508;

  // Bottom 4-player scoreboard cards (x:10..350, y:514..626)
  var CARDS_X = 10;
  var CARDS_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_GAP = 4;

  // Gameplay balance constants
  var BASE_ORBIT_SPEED = 2.25;
  var SPEED_STEP = 0.16;
  var MAX_ORBIT_SPEED = 4.8;
  var CRASH_SPEED_DROP = 0.24;
  var GATE_WIDTH_START_DEG = 64;
  var GATE_WIDTH_MIN_DEG = 38;
  var GATE_WIDTH_STEP_DEG = 2.0;
  var CENTER_HALF_DEG = 11;
  var MOVING_GATE_AFTER = 3;
  var CRASH_PENALTY = -6;
  var RESPAWN_DELAY = 0.25;
  var PASS_FLIGHT_TIME = 0.14;
  var CRASH_FLIGHT_TIME = 0.05;

  // Color palette (32-bit Modern Pixel Art)
  var COL_BG = '#0E1020';
  var COL_PANEL = '#161932';
  var COL_PANEL_ALT = '#1B1E38';
  var COL_WELL = '#0B0E1D';
  var COL_BORDER = '#384375';
  var COL_BORDER_HI = '#5D6EA8';
  var COL_MINT = '#00FF9D';
  var COL_CYAN = '#00F0FF';
  var COL_GOLD = '#FFE600';
  var COL_RED = '#FF3366';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_MUTED = '#8A9AC9';
  var COL_WHITE = '#F4F8FF';

  // Bot AI tuning per difficulty (human-fair competitive pacing)
  var BOT_CONFIG = {
    easy: {
      minDelay: 1.45,
      maxDelay: 2.20,
      centerChance: 0.20,
      gateChance: 0.45
    },
    normal: {
      minDelay: 1.25,
      maxDelay: 1.85,
      centerChance: 0.32,
      gateChance: 0.48
    },
    hard: {
      minDelay: 1.15,
      maxDelay: 1.70,
      centerChance: 0.44,
      gateChance: 0.42
    }
  };

  // Safe LemonBox UI & PixelArt wrappers (with crisp inline pixel-staircase fallbacks)
  function paEnforceCrisp(ctx) {
    if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
      window.PixelArt.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function paFillCircle(ctx, cx, cy, r, fillCol, outlineCol, rimHighlightCol) {
    if (window.PixelArt && typeof window.PixelArt.fillPixelCircle === 'function') {
      window.PixelArt.fillPixelCircle(ctx, Math.round(cx), Math.round(cy), Math.round(r), fillCol, outlineCol, rimHighlightCol);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var r2 = gr * gr + Math.floor(gr * 0.45);
    var innerR = Math.max(0, gr - 1);
    var innerR2 = innerR * innerR + Math.floor(innerR * 0.35);
    for (var dy = -gr; dy <= gr; dy++) {
      var dy2 = dy * dy;
      var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy2)));
      if (!outlineCol && !rimHighlightCol) {
        ctx.fillStyle = fillCol;
        ctx.fillRect((gx - maxDx) * s, (gy + dy) * s, (maxDx * 2 + 1) * s, s);
      } else {
        for (var dx = -maxDx; dx <= maxDx; dx++) {
          var d2 = dx * dx + dy2;
          var isEdge = d2 > innerR2 || dx === -maxDx || dx === maxDx || dy === -gr || dy === gr;
          ctx.fillStyle = (outlineCol && isEdge) ? outlineCol : fillCol;
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function paStrokeCircle(ctx, cx, cy, r, col, thicknessPx) {
    if (window.PixelArt && typeof window.PixelArt.strokePixelCircle === 'function') {
      window.PixelArt.strokePixelCircle(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, thicknessPx);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var tc = Math.max(1, Math.round((thicknessPx || s) / s));
    var outerR = gr + (tc - 1) * 0.5;
    var innerR = Math.max(0, gr - (tc + 1) * 0.5);
    var outer2 = (outerR + 0.35) * (outerR + 0.35);
    var inner2 = Math.max(0, innerR - 0.15) * Math.max(0, innerR - 0.15);
    var bound = Math.ceil(outerR);
    ctx.fillStyle = col;
    for (var dy = -bound; dy <= bound; dy++) {
      var dy2 = dy * dy;
      for (var dx = -bound; dx <= bound; dx++) {
        var d2 = dx * dx + dy2;
        if (d2 <= outer2 && d2 >= inner2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function paDrawArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx) {
    if (window.PixelArt && typeof window.PixelArt.drawPixelArc === 'function') {
      window.PixelArt.drawPixelArc(ctx, Math.round(cx), Math.round(cy), Math.round(r), startAng, endAng, col, thicknessPx);
      return;
    }
    var s = 2;
    var steps = Math.max(10, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var thick = Math.max(s, Math.round((thicknessPx || s) / s) * s);
    var half = Math.floor(thick / 2);
    ctx.fillStyle = col;
    var prevX = -99999;
    var prevY = -99999;
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      if (pxX !== prevX || pxY !== prevY) {
        ctx.fillRect(pxX - half, pxY - half, thick, thick);
        prevX = pxX;
        prevY = pxY;
      }
    }
  }

  function paDrawContactShadow(ctx, cx, cy, rx, ry) {
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, Math.round(cx), Math.round(cy), Math.round(rx), Math.round(ry));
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

  function paFillDitherBand(ctx, x, y, w, h, topCol, botCol) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherBand === 'function') {
      window.PixelArt.fillDitherBand(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), topCol, botCol);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, Math.round(rh * 0.5));
    ctx.fillStyle = botCol;
    ctx.fillRect(rx, ry + Math.round(rh * 0.5), rw, rh - Math.round(rh * 0.5));
  }

  function paFillDitherRadial(ctx, cx, cy, r, col, density) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, density);
      return;
    }
    var s = 4;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    ctx.fillStyle = col;
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        if (((dx + dy) & 1) === 0 && (dx * dx + dy * dy) <= gr * gr) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, 2, 2);
        }
      }
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, thickness) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, thickness);
      return;
    }
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      window.PixelArt.drawNotchedBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, '#121024');
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var t = typeof thickness === 'number' ? thickness : 3;
    ctx.save();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(rx, ry, rw, rh);
    }
    if (border && t > 0) {
      ctx.fillStyle = border;
      ctx.fillRect(rx, ry, rw, t);
      ctx.fillRect(rx, ry + rh - t, rw, t);
      ctx.fillRect(rx, ry, t, rh);
      ctx.fillRect(rx + rw - t, ry, t, rh);
    }
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    var tx = Math.round(x);
    var ty = Math.round(y);
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round(size / 5));
      ctx.strokeStyle = outlineColor;
      ctx.lineJoin = 'round';
      ctx.strokeText(String(text), tx, ty);
    }
    ctx.fillStyle = color || COL_WHITE;
    ctx.fillText(String(text), tx, ty);
    ctx.restore();
  }

  function normalizeAngle(rad) {
    var a = rad % TWO_PI;
    return a < 0 ? a + TWO_PI : a;
  }

  function signedAngleDiff(a, b) {
    var d = normalizeAngle(a - b);
    if (d > Math.PI) d -= TWO_PI;
    return d;
  }

  function absAngleDiffDeg(a, b) {
    return Math.abs(signedAngleDiff(a, b)) * RAD_TO_DEG;
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : (v > maxV ? maxV : v);
  }

  function createInstance(api) {
    var active = false;
    var destroyed = false;
    var elapsed = 0;
    var timeRemaining = typeof api.duration === 'number' ? api.duration : GAME_DURATION;

    // Local player orbit & gate state
    var capsuleAngle = -Math.PI * 0.5;
    var orbitDir = 1;
    var orbitSpeed = BASE_ORBIT_SPEED;
    var capsuleState = 'orbit'; // 'orbit' | 'pass_flight' | 'crash_flight' | 'respawn'
    var stateTimer = 0;
    var launchAngle = 0;
    var launchRadius = R_ORBIT;
    var launchResult = 'gate';
    var spawnFlash = 0;

    var gateAngle = Math.PI * 0.45;
    var gateWidthDeg = GATE_WIDTH_START_DEG;
    var gateDir = -1;
    var gateRotSpeed = 0;
    var gateRelocateFlash = 0;

    // Feedback & UI animation
    var btnPressTimer = 0;
    var corePulse = 0;
    var barrierFlash = 0;
    var gateHitFlash = 0;
    var gateHitColor = COL_MINT;
    var bannerText = '';
    var bannerSub = '';
    var bannerColor = COL_MINT;
    var bannerTimer = 0;

    // Visual effects pools
    var orbitTrail = [];
    var shockRings = [];
    var sparks = [];
    var bgStars = [];

    // Per-player live stats (local, bots, remote)
    var playerStats = {};

    function nextRand() {
      if (api && typeof api.rng === 'function') {
        return api.rng();
      }
      return Math.random();
    }

    function getPlayersList() {
      return (api && Array.isArray(api.players)) ? api.players : [];
    }

    function getLocalPlayerId() {
      if (api && api.localPlayerId) return api.localPlayerId;
      var list = getPlayersList();
      return list.length > 0 ? list[0].id : 'local';
    }

    function getBotConfig(difficulty) {
      if (difficulty === 'easy') return BOT_CONFIG.easy;
      if (difficulty === 'hard') return BOT_CONFIG.hard;
      return BOT_CONFIG.normal;
    }

    function nextBotDelay(difficulty) {
      var cfg = getBotConfig(difficulty);
      return cfg.minDelay + nextRand() * (cfg.maxDelay - cfg.minDelay);
    }

    function ensurePlayerStat(p) {
      if (!playerStats[p.id]) {
        playerStats[p.id] = {
          gates: 0,
          streak: 0,
          bestStreak: 0,
          flashType: '',
          flashTimer: 0,
          botTimer: p.isBot ? (0.45 + nextBotDelay(p.difficulty) * 0.65) : 0
        };
      }
      return playerStats[p.id];
    }

    function initBackgroundStars() {
      bgStars = [];
      for (var i = 0; i < 28; i++) {
        bgStars.push({
          x: Math.round(REACTOR_X + 10 + nextRand() * (REACTOR_W - 20)),
          y: Math.round(REACTOR_Y + 14 + nextRand() * (REACTOR_H - 28)),
          size: nextRand() > 0.72 ? 3 : 2,
          phase: nextRand() * TWO_PI,
          speed: 1.4 + nextRand() * 2.4,
          color: nextRand() > 0.65 ? COL_CYAN : (nextRand() > 0.5 ? COL_PURPLE : '#50609A')
        });
      }
    }

    function pickNextGateAngle(avoidAngle) {
      var best = normalizeAngle(avoidAngle + Math.PI);
      for (var attempt = 0; attempt < 12; attempt++) {
        var cand = nextRand() * TWO_PI;
        if (absAngleDiffDeg(cand, avoidAngle) >= 82) {
          best = cand;
          break;
        }
      }
      return best;
    }

    function updateGateDifficulty(gatesCount) {
      gateWidthDeg = Math.max(
        GATE_WIDTH_MIN_DEG,
        GATE_WIDTH_START_DEG - gatesCount * GATE_WIDTH_STEP_DEG
      );
      if (gatesCount >= MOVING_GATE_AFTER) {
        gateRotSpeed = Math.min(1.25, 0.44 + (gatesCount - MOVING_GATE_AFTER) * 0.085);
      } else {
        gateRotSpeed = 0;
      }
    }

    function spawnRing(x, y, startR, endR, color, duration, lineW) {
      shockRings.push({
        x: x,
        y: y,
        startR: startR,
        endR: endR,
        color: color,
        t: 0,
        duration: duration || 0.32,
        lineW: lineW || 3
      });
    }

    function spawnSparks(x, y, color, count, speedMin, speedMax) {
      for (var i = 0; i < count; i++) {
        var ang = nextRand() * TWO_PI;
        var spd = speedMin + nextRand() * (speedMax - speedMin);
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.24 + nextRand() * 0.28,
          maxLife: 0.52,
          size: nextRand() > 0.45 ? 4 : 3,
          color: color
        });
      }
    }

    function setBanner(title, sub, color, duration) {
      bannerText = title;
      bannerSub = sub || '';
      bannerColor = color || COL_MINT;
      bannerTimer = duration || 0.9;
    }

    function safePopup(x, y, text, color) {
      if (!api || typeof api.popup !== 'function') return;
      // Keep popups well away from reactor top label (y:98) and bottom banner (y:392)
      var px = clamp(Math.round(x), 54, 306);
      var py = clamp(Math.round(y), 124, 336);
      api.popup(px, py, text, color);
    }

    function safeBurst(x, y, color, count) {
      if (api && typeof api.burst === 'function') {
        api.burst(x, y, color, count);
      }
    }

    function safeShake(power) {
      if (api && typeof api.shake === 'function') {
        api.shake(power);
      }
    }

    function applyScoreDelta(playerId, delta) {
      if (api && typeof api.addScore === 'function') {
        api.addScore(playerId, delta);
      }
    }

    function computePoints(result, currentStreak) {
      if (result === 'center') {
        return 25 + Math.min(currentStreak, 6) * 3;
      }
      if (result === 'gate') {
        return 15 + Math.min(currentStreak, 6) * 2;
      }
      return CRASH_PENALTY;
    }

    function fireLocalCapsule() {
      if (!active || destroyed || timeRemaining <= 0) return;
      btnPressTimer = 0.14;

      if (capsuleState !== 'orbit') {
        return;
      }

      var localId = getLocalPlayerId();
      var localPlayer = null;
      var players = getPlayersList();
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === localId) {
          localPlayer = players[i];
          break;
        }
      }
      var stat = ensurePlayerStat(localPlayer || { id: localId, isBot: false });

      launchAngle = capsuleAngle;
      launchRadius = R_ORBIT;

      var diffDeg = absAngleDiffDeg(launchAngle, gateAngle);
      var halfGate = gateWidthDeg * 0.5;
      var result = 'miss';
      if (diffDeg <= CENTER_HALF_DEG) {
        result = 'center';
      } else if (diffDeg <= halfGate) {
        result = 'gate';
      }

      launchResult = result;
      var hitX = CORE_CX + Math.cos(launchAngle) * R_GATE;
      var hitY = CORE_CY + Math.sin(launchAngle) * R_GATE;
      var pts = 0;

      if (result === 'center' || result === 'gate') {
        stat.streak += 1;
        stat.gates += 1;
        if (stat.streak > stat.bestStreak) stat.bestStreak = stat.streak;
        stat.flashType = result;
        stat.flashTimer = 0.6;

        pts = computePoints(result, stat.streak);
        applyScoreDelta(localId, pts);

        // Increase speed and reverse orbit direction
        orbitSpeed = Math.min(MAX_ORBIT_SPEED, orbitSpeed + SPEED_STEP);
        orbitDir = -orbitDir;
        corePulse = 1.0;

        capsuleState = 'pass_flight';
        stateTimer = PASS_FLIGHT_TIME;
        orbitTrail = [];

        if (result === 'center') {
          gateHitColor = COL_GOLD;
          gateHitFlash = 0.45;
          if (api.sfx && typeof api.sfx.combo === 'function') {
            api.sfx.combo(stat.streak);
          }
          safeBurst(hitX, hitY, COL_GOLD, 22);
          spawnSparks(hitX, hitY, COL_GOLD, 16, 60, 175);
          spawnSparks(hitX, hitY, COL_WHITE, 8, 45, 130);
          spawnRing(hitX, hitY, 6, 46, COL_GOLD, 0.34, 4);
          spawnRing(CORE_CX, CORE_CY, 22, 68, COL_GOLD, 0.28, 2);
          safePopup(hitX, hitY - 12, '+' + pts, COL_GOLD);
          setBanner('TAM MERKEZ!', 'SER\u0130 x' + stat.streak + '  +' + pts, COL_GOLD, 0.95);
        } else {
          gateHitColor = COL_MINT;
          gateHitFlash = 0.35;
          if (api.sfx && typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
          safeBurst(hitX, hitY, COL_MINT, 15);
          spawnSparks(hitX, hitY, COL_MINT, 12, 50, 150);
          spawnRing(hitX, hitY, 6, 36, COL_MINT, 0.28, 3);
          safePopup(hitX, hitY - 12, '+' + pts, COL_MINT);
          setBanner('GE\u00c7T\u0130!', 'SER\u0130 x' + stat.streak + '  +' + pts, COL_MINT, 0.85);
        }

        // Update gate difficulty & relocate after pass
        updateGateDifficulty(stat.gates);
        gateAngle = pickNextGateAngle(launchAngle);
        gateRelocateFlash = 0.45;
        if (stat.gates >= MOVING_GATE_AFTER) {
          gateDir = nextRand() < 0.62 ? -orbitDir : orbitDir;
        }
      } else {
        // Barrier crash
        stat.streak = 0;
        stat.flashType = 'miss';
        stat.flashTimer = 0.65;

        pts = CRASH_PENALTY;
        applyScoreDelta(localId, pts);

        // Slight speed drop on crash
        orbitSpeed = Math.max(BASE_ORBIT_SPEED, orbitSpeed - CRASH_SPEED_DROP);
        barrierFlash = 0.42;

        capsuleState = 'crash_flight';
        stateTimer = CRASH_FLIGHT_TIME;
        orbitTrail = [];

        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        safeShake(6);
        safeBurst(hitX, hitY, COL_RED, 18);
        spawnSparks(hitX, hitY, COL_RED, 14, 55, 165);
        spawnSparks(hitX, hitY, COL_ORANGE, 6, 40, 110);
        spawnRing(hitX, hitY, 5, 34, COL_RED, 0.26, 4);
        safePopup(hitX, hitY - 10, String(pts), COL_RED);
        setBanner('\u00c7ARPTI!', 'SER\u0130 SIFIRLANDI  ' + pts, COL_RED, 0.9);
      }

      // Broadcast online action
      if (api && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'shoot',
          result: result,
          pts: pts,
          streak: stat.streak,
          gates: stat.gates
        });
      }
    }

    function runBotStep(p, stat) {
      var cfg = getBotConfig(p.difficulty);
      var roll = nextRand();
      var result = 'miss';
      if (roll < cfg.centerChance) {
        result = 'center';
      } else if (roll < cfg.centerChance + cfg.gateChance) {
        result = 'gate';
      }

      var pts = 0;
      if (result === 'center' || result === 'gate') {
        stat.streak += 1;
        stat.gates += 1;
        if (stat.streak > stat.bestStreak) stat.bestStreak = stat.streak;
        pts = computePoints(result, stat.streak);
      } else {
        stat.streak = 0;
        pts = CRASH_PENALTY;
      }

      stat.flashType = result;
      stat.flashTimer = 0.55;
      applyScoreDelta(p.id, pts);

      if (api && api.isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'bot_shoot',
          targetId: p.id,
          result: result,
          pts: pts,
          streak: stat.streak,
          gates: stat.gates
        });
      }
    }

    function start() {
      active = true;
      destroyed = false;
      elapsed = 0;
      timeRemaining = typeof api.duration === 'number' ? api.duration : GAME_DURATION;

      capsuleAngle = -Math.PI * 0.5;
      orbitDir = nextRand() < 0.5 ? 1 : -1;
      orbitSpeed = BASE_ORBIT_SPEED;
      capsuleState = 'orbit';
      stateTimer = 0;
      launchAngle = capsuleAngle;
      launchRadius = R_ORBIT;
      spawnFlash = 0.35;

      gateWidthDeg = GATE_WIDTH_START_DEG;
      gateAngle = pickNextGateAngle(capsuleAngle);
      gateDir = -orbitDir;
      gateRotSpeed = 0;
      gateRelocateFlash = 0.4;

      btnPressTimer = 0;
      corePulse = 0.5;
      barrierFlash = 0;
      gateHitFlash = 0;
      bannerText = '';
      bannerSub = '';
      bannerTimer = 0;

      orbitTrail = [];
      shockRings = [];
      sparks = [];
      playerStats = {};

      var players = getPlayersList();
      for (var i = 0; i < players.length; i++) {
        ensurePlayerStat(players[i]);
      }

      initBackgroundStars();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var step = clamp(typeof dt === 'number' ? dt : 0.016, 0, 0.05);
      elapsed += step;

      if (typeof timeLeft === 'number') {
        timeRemaining = timeLeft;
      } else {
        timeRemaining = Math.max(0, timeRemaining - step);
      }

      if (timeRemaining <= 0) {
        active = false;
      }

      // Decay UI timers
      if (btnPressTimer > 0) btnPressTimer = Math.max(0, btnPressTimer - step);
      if (corePulse > 0) corePulse = Math.max(0, corePulse - step * 2.4);
      if (barrierFlash > 0) barrierFlash = Math.max(0, barrierFlash - step);
      if (gateHitFlash > 0) gateHitFlash = Math.max(0, gateHitFlash - step);
      if (gateRelocateFlash > 0) gateRelocateFlash = Math.max(0, gateRelocateFlash - step);
      if (spawnFlash > 0) spawnFlash = Math.max(0, spawnFlash - step);
      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - step);

      // Update player card flashes and Bot AI
      var players = getPlayersList();
      var canRunBots = active && (api.isHost !== false);
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var st = ensurePlayerStat(p);
        if (st.flashTimer > 0) {
          st.flashTimer = Math.max(0, st.flashTimer - step);
        }
        if (canRunBots && p.isBot) {
          st.botTimer -= step;
          if (st.botTimer <= 0) {
            runBotStep(p, st);
            st.botTimer = nextBotDelay(p.difficulty);
          }
        }
      }

      // Rotate gate continuously after 3rd successful pass
      if (active && gateRotSpeed > 0) {
        gateAngle = normalizeAngle(gateAngle + gateDir * gateRotSpeed * step);
      }

      // Capsule state machine
      if (active) {
        if (capsuleState === 'orbit') {
          capsuleAngle = normalizeAngle(capsuleAngle + orbitDir * orbitSpeed * step);
          orbitTrail.unshift({
            x: CORE_CX + Math.cos(capsuleAngle) * R_ORBIT,
            y: CORE_CY + Math.sin(capsuleAngle) * R_ORBIT,
            life: 1.0
          });
          if (orbitTrail.length > 12) {
            orbitTrail.pop();
          }
        } else if (capsuleState === 'pass_flight') {
          stateTimer -= step;
          var pProg = clamp(1 - stateTimer / PASS_FLIGHT_TIME, 0, 1);
          launchRadius = R_ORBIT + pProg * 92;
          if (stateTimer <= 0) {
            capsuleState = 'orbit';
            capsuleAngle = normalizeAngle(launchAngle + orbitDir * 0.22);
            spawnFlash = 0.28;
            orbitTrail = [];
          }
        } else if (capsuleState === 'crash_flight') {
          stateTimer -= step;
          var cProg = clamp(1 - stateTimer / CRASH_FLIGHT_TIME, 0, 1);
          launchRadius = R_ORBIT + cProg * (R_GATE - R_ORBIT - 6);
          if (stateTimer <= 0) {
            capsuleState = 'respawn';
            stateTimer = Math.max(0.05, RESPAWN_DELAY - CRASH_FLIGHT_TIME);
          }
        } else if (capsuleState === 'respawn') {
          stateTimer -= step;
          // Subtle orbit drift while recharging
          capsuleAngle = normalizeAngle(capsuleAngle + orbitDir * orbitSpeed * 0.45 * step);
          if (stateTimer <= 0) {
            capsuleState = 'orbit';
            spawnFlash = 0.34;
            orbitTrail = [];
            spawnRing(
              CORE_CX + Math.cos(capsuleAngle) * R_ORBIT,
              CORE_CY + Math.sin(capsuleAngle) * R_ORBIT,
              4,
              22,
              COL_CYAN,
              0.22,
              2
            );
          }
        }
      }

      // Fade orbit trail
      for (var t = orbitTrail.length - 1; t >= 0; t--) {
        orbitTrail[t].life -= step * 5.2;
        if (orbitTrail[t].life <= 0) {
          orbitTrail.splice(t, 1);
        }
      }

      // Update shock rings
      for (var r = shockRings.length - 1; r >= 0; r--) {
        shockRings[r].t += step;
        if (shockRings[r].t >= shockRings[r].duration) {
          shockRings.splice(r, 1);
        }
      }

      // Update sparks
      for (var s = sparks.length - 1; s >= 0; s--) {
        var sp = sparks[s];
        sp.x += sp.vx * step;
        sp.y += sp.vy * step;
        sp.vx *= 0.93;
        sp.vy *= 0.93;
        sp.life -= step;
        if (sp.life <= 0) {
          sparks.splice(s, 1);
        }
      }
    }

    function onPointerDown(x, y) {
      if (!active || destroyed) return;
      if (x >= TOUCH_MIN_X && x <= TOUCH_MAX_X && y >= TOUCH_MIN_Y && y <= TOUCH_MAX_Y) {
        fireLocalCapsule();
      }
    }

    function onKeyDown(key) {
      if (!active || destroyed) return;
      if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        fireLocalCapsule();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !action || typeof action !== 'object') return;
      var localId = getLocalPlayerId();

      if (action.type === 'shoot') {
        if (playerId === localId) return;
        var st = ensurePlayerStat({ id: playerId, isBot: false });
        var res = action.result;
        if (res === 'center' || res === 'gate') {
          st.gates = typeof action.gates === 'number' ? action.gates : (st.gates + 1);
          st.streak = typeof action.streak === 'number' ? action.streak : (st.streak + 1);
          if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        } else {
          st.streak = 0;
        }
        st.flashType = res || 'gate';
        st.flashTimer = 0.55;

        var pts = typeof action.pts === 'number' ? clamp(Math.round(action.pts), CRASH_PENALTY, 43) : 0;
        if (api && api.isHost) {
          applyScoreDelta(playerId, pts);
        }
      } else if (action.type === 'bot_shoot' && action.targetId) {
        if (api && api.isHost) return;
        var bst = ensurePlayerStat({ id: action.targetId, isBot: true });
        if (typeof action.gates === 'number') bst.gates = action.gates;
        if (typeof action.streak === 'number') bst.streak = action.streak;
        bst.flashType = action.result || 'gate';
        bst.flashTimer = 0.55;
      }
    }

    // --- Rendering helpers ---

    function renderTopHud(ctx, localStat) {
      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, COL_PANEL, COL_BORDER, 3);

      // 3 equal stat cells inside x:18..342 (total 324px -> 3 x 104px + 2 x 6px gap)
      var cellW = 104;
      var cellH = 52;
      var cellY = TOP_Y + 6;
      var gap = 6;
      var startX = TOP_X + 6;

      var speedMult = orbitSpeed / BASE_ORBIT_SPEED;
      var speedRatio = clamp((orbitSpeed - BASE_ORBIT_SPEED) / (MAX_ORBIT_SPEED - BASE_ORBIT_SPEED), 0, 1);
      var speedColor = speedRatio > 0.65 ? COL_ORANGE : (speedRatio > 0.3 ? COL_GOLD : COL_CYAN);

      // Cell 1: HIZ x1.X
      var c1x = startX;
      drawBox(ctx, c1x, cellY, cellW, cellH, COL_WELL, '#2A3563', 2);
      drawText(ctx, 'HIZ', c1x + cellW / 2, cellY + 14, 9, COL_MUTED, 'center', '#080A14');
      drawText(ctx, 'x' + speedMult.toFixed(1), c1x + cellW / 2, cellY + 32, 14, speedColor, 'center', '#080A14');
      // Mini speed bar
      ctx.fillStyle = '#1E2546';
      ctx.fillRect(c1x + 8, cellY + 43, cellW - 16, 4);
      ctx.fillStyle = speedColor;
      ctx.fillRect(c1x + 8, cellY + 43, Math.round((cellW - 16) * Math.max(0.12, speedRatio)), 4);

      // Cell 2: SERI xN
      var c2x = startX + cellW + gap;
      var streak = localStat ? localStat.streak : 0;
      var streakCol = streak >= 5 ? COL_GOLD : (streak >= 2 ? COL_MINT : COL_WHITE);
      drawBox(ctx, c2x, cellY, cellW, cellH, COL_WELL, streak >= 3 ? COL_GOLD : '#2A3563', 2);
      drawText(ctx, 'SER\u0130', c2x + cellW / 2, cellY + 14, 9, COL_MUTED, 'center', '#080A14');
      drawText(ctx, 'x' + streak, c2x + cellW / 2, cellY + 32, 14, streakCol, 'center', '#080A14');
      // 6 streak pips (matching min(seri, 6))
      var pipStart = c2x + 13;
      for (var pIdx = 0; pIdx < 6; pIdx++) {
        ctx.fillStyle = pIdx < Math.min(streak, 6) ? (streak >= 5 ? COL_GOLD : COL_MINT) : '#1F274A';
        ctx.fillRect(pipStart + pIdx * 13, cellY + 43, 10, 4);
      }

      // Cell 3: KAPI
      var c3x = startX + (cellW + gap) * 2;
      var gates = localStat ? localStat.gates : 0;
      drawBox(ctx, c3x, cellY, cellW, cellH, COL_WELL, gates >= MOVING_GATE_AFTER ? COL_MINT : '#2A3563', 2);
      drawText(ctx, 'KAPI', c3x + cellW / 2, cellY + 14, 9, COL_MUTED, 'center', '#080A14');
      drawText(ctx, String(gates), c3x + cellW / 2, cellY + 32, 14, COL_MINT, 'center', '#080A14');
      var gateSub = gates >= MOVING_GATE_AFTER ? 'D\u00d6NEN' : (Math.round(gateWidthDeg) + '\u00b0');
      drawText(ctx, gateSub, c3x + cellW / 2, cellY + 45, 7, gates >= MOVING_GATE_AFTER ? COL_GOLD : COL_CYAN, 'center');
    }

    function drawPixelStar(ctx, cx, cy, outerR, color, outline) {
      var x = Math.round(cx);
      var y = Math.round(cy);
      var r = Math.round(outerR);
      ctx.save();
      if (outline) {
        ctx.fillStyle = outline;
        ctx.fillRect(x - 2, y - r - 1, 5, r * 2 + 3);
        ctx.fillRect(x - r - 1, y - 2, r * 2 + 3, 5);
        ctx.fillRect(x - 4, y - 4, 9, 9);
      }
      ctx.fillStyle = color;
      ctx.fillRect(x - 1, y - r, 3, r * 2 + 1);
      ctx.fillRect(x - r, y - 1, r * 2 + 1, 3);
      ctx.fillRect(x - 3, y - 3, 7, 7);
      ctx.fillStyle = COL_WHITE;
      ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.restore();
    }

    function renderReactor(ctx, localStat) {
      var borderCol = barrierFlash > 0 ? COL_RED : (gateHitFlash > 0 ? gateHitColor : COL_BORDER);
      drawBox(ctx, REACTOR_X, REACTOR_Y, REACTOR_W, REACTOR_H, COL_WELL, borderCol, 3);

      // Subtle pixel corner rivets
      ctx.fillStyle = COL_BORDER_HI;
      ctx.fillRect(REACTOR_X + 6, REACTOR_Y + 6, 4, 4);
      ctx.fillRect(REACTOR_X + REACTOR_W - 10, REACTOR_Y + 6, 4, 4);
      ctx.fillRect(REACTOR_X + 6, REACTOR_Y + REACTOR_H - 10, 4, 4);
      ctx.fillRect(REACTOR_X + REACTOR_W - 10, REACTOR_Y + REACTOR_H - 10, 4, 4);

      // Faint radar crosshair & grid inside reactor
      ctx.save();
      ctx.fillStyle = '#151B34';
      for (var gx = REACTOR_X + 24; gx < REACTOR_X + REACTOR_W - 16; gx += 26) {
        ctx.fillRect(gx, REACTOR_Y + 18, 1, REACTOR_H - 36);
      }
      for (var gy = REACTOR_Y + 26; gy < REACTOR_Y + REACTOR_H - 18; gy += 26) {
        ctx.fillRect(REACTOR_X + 16, gy, REACTOR_W - 32, 1);
      }

      // Twinkling background pixel stars
      for (var si = 0; si < bgStars.length; si++) {
        var st = bgStars[si];
        var alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(elapsed * st.speed + st.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(st.x, st.y, st.size, st.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Top reactor status line (y:100, >= 84 + 12 = 96)
      var gatesCount = localStat ? localStat.gates : 0;
      if (gatesCount >= MOVING_GATE_AFTER) {
        var movePulse = (Math.sin(elapsed * 7) > 0) ? COL_GOLD : COL_CYAN;
        drawText(ctx, '\u2605 HAREKETL\u0130 KAPI AKT\u0130F! \u2605', CORE_CX, REACTOR_Y + 17, 9, movePulse, 'center', '#080A14');
      } else {
        drawText(ctx, 'KAPIYA N\u0130\u015eAN AL \u2022 YILDIZ = +25', CORE_CX, REACTOR_Y + 17, 9, COL_MUTED, 'center', '#080A14');
      }

      // Outer reference pixel ring
      ctx.save();
      paStrokeCircle(ctx, CORE_CX, CORE_CY, R_GATE + 10, '#1C2245', 2);

      // Orbit dashed track (R_ORBIT = 82)
      var dotCount = 36;
      for (var d = 0; d < dotCount; d++) {
        var da = (d / dotCount) * TWO_PI + elapsed * 0.25 * orbitDir;
        var dx = Math.round(CORE_CX + Math.cos(da) * R_ORBIT);
        var dy = Math.round(CORE_CY + Math.sin(da) * R_ORBIT);
        ctx.fillStyle = (d % 3 === 0) ? '#3A5388' : '#22305A';
        ctx.fillRect(dx - 1, dy - 1, 3, 3);
      }

      // --- Outer Closed Barrier & Open Gate Ring (R_GATE = 118) ---
      var halfGateRad = (gateWidthDeg * 0.5) * DEG_TO_RAD;
      var centerHalfRad = CENTER_HALF_DEG * DEG_TO_RAD;
      var gateStart = gateAngle - halfGateRad;
      var gateEnd = gateAngle + halfGateRad;

      // Closed barrier arc (from gateEnd around to gateStart + TWO_PI)
      var barrierOuter = barrierFlash > 0 ? '#FF7799' : COL_RED;
      var barrierInner = barrierFlash > 0 ? '#FF3366' : '#4C1B45';

      // Dark indigo-crimson backing ring for closed barrier (stepped pixel arc)
      paDrawArc(ctx, CORE_CX, CORE_CY, R_GATE, gateEnd, gateStart + TWO_PI, barrierInner, 14);

      // Bright crimson pixel outer & inner rims
      paDrawArc(ctx, CORE_CX, CORE_CY, R_GATE + 5, gateEnd, gateStart + TWO_PI, barrierOuter, 4);
      paDrawArc(ctx, CORE_CX, CORE_CY, R_GATE - 5, gateEnd, gateStart + TWO_PI, '#992255', 2);

      // Hazard pixel studs along the closed barrier
      var barrierSpan = TWO_PI - halfGateRad * 2;
      var studCount = 26;
      for (var b = 1; b < studCount; b++) {
        var ba = gateEnd + (b / studCount) * barrierSpan;
        var bx = Math.round(CORE_CX + Math.cos(ba) * R_GATE);
        var by = Math.round(CORE_CY + Math.sin(ba) * R_GATE);
        ctx.fillStyle = (b % 2 === 0) ? '#FF6688' : '#261D4A';
        ctx.fillRect(bx - 2, by - 2, 4, 4);
      }

      // --- Open Gate Aperture Glow (stepped pixel arc) ---
      var gateGlowAlpha = 0.24 + 0.14 * Math.sin(elapsed * 8) + gateRelocateFlash * 0.6;
      ctx.save();
      ctx.globalAlpha = clamp(gateGlowAlpha, 0.18, 0.9);
      paDrawArc(ctx, CORE_CX, CORE_CY, R_GATE, gateStart, gateEnd, COL_MINT, 14);
      ctx.restore();

      // Crisp mint threshold arc
      paDrawArc(ctx, CORE_CX, CORE_CY, R_GATE, gateStart, gateEnd, COL_MINT, 4);

      // Gold bullseye sweet-spot arc (±11°)
      paDrawArc(ctx, CORE_CX, CORE_CY, R_GATE, gateAngle - centerHalfRad, gateAngle + centerHalfRad, COL_GOLD, 6);

      // Gate edge neon pylons
      var postAngles = [gateStart, gateEnd];
      for (var pi = 0; pi < 2; pi++) {
        var pa = postAngles[pi];
        var px = Math.round(CORE_CX + Math.cos(pa) * R_GATE);
        var py = Math.round(CORE_CY + Math.sin(pa) * R_GATE);
        ctx.fillStyle = '#082018';
        ctx.fillRect(px - 6, py - 6, 12, 12);
        ctx.fillStyle = COL_MINT;
        ctx.fillRect(px - 4, py - 4, 8, 8);
        ctx.fillStyle = COL_WHITE;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }

      // Gold Center Star right in the middle of the gate
      var starX = Math.round(CORE_CX + Math.cos(gateAngle) * R_GATE);
      var starY = Math.round(CORE_CY + Math.sin(gateAngle) * R_GATE);
      var starScale = 7 + (Math.sin(elapsed * 9) > 0 ? 1 : 0);
      drawPixelStar(ctx, starX, starY, starScale, COL_GOLD, '#5A3A00');

      // --- Center Energy Core (180, 246) ---
      var pulseExtra = Math.round(corePulse * 6 + Math.sin(elapsed * 6) * 2);
      var streak = localStat ? localStat.streak : 0;
      var coreColor = streak >= 5 ? COL_GOLD : (streak >= 2 ? COL_MINT : COL_CYAN);

      // Stepped contact shadow & dithered core energy halo
      paDrawContactShadow(ctx, CORE_CX, CORE_CY + 4, 34, 30);
      paFillDitherRadial(ctx, CORE_CX, CORE_CY, Math.round(42 + pulseExtra), coreColor, 0.24);

      // Outer core housing (pixel circle with top-left rim light)
      paFillCircle(ctx, CORE_CX, CORE_CY, Math.round(30 + pulseExtra * 0.4), '#182144', '#2B3766', '#465899');
      paStrokeCircle(ctx, CORE_CX, CORE_CY, 28, coreColor, 3);

      // Inner spinning energy ring inside core
      var coreTicks = 8;
      for (var ct = 0; ct < coreTicks; ct++) {
        var ca = (ct / coreTicks) * TWO_PI + elapsed * 2.2 * orbitDir;
        var ctxX = Math.round(CORE_CX + Math.cos(ca) * 21);
        var ctxY = Math.round(CORE_CY + Math.sin(ca) * 21);
        ctx.fillStyle = ct % 2 === 0 ? coreColor : COL_PURPLE;
        ctx.fillRect(ctxX - 2, ctxY - 2, 4, 4);
      }

      // Inner dark center disc (hue-shifted deep indigo, zero pure black)
      paFillCircle(ctx, CORE_CX, CORE_CY, 16, '#121024', '#26315E', null);

      // Core readout: rotation arrow or active streak
      if (streak >= 2) {
        drawText(ctx, 'x' + streak, CORE_CX, CORE_CY + 1, 12, coreColor, 'center', '#121024');
      } else {
        drawText(ctx, orbitDir > 0 ? '\u21bb' : '\u21ba', CORE_CX, CORE_CY + 1, 15, coreColor, 'center', '#121024');
      }

      // --- Orbit Trail ---
      for (var tr = 0; tr < orbitTrail.length; tr++) {
        var pt = orbitTrail[tr];
        var sz = Math.max(2, Math.round(6 * pt.life));
        ctx.fillStyle = COL_CYAN;
        ctx.globalAlpha = clamp(pt.life * 0.55, 0, 0.6);
        ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
      }
      ctx.globalAlpha = 1;

      // --- Aiming Sightline & Neon Capsule ---
      var curAngle = (capsuleState === 'orbit' || capsuleState === 'respawn') ? capsuleAngle : launchAngle;
      var curRadius = (capsuleState === 'orbit' || capsuleState === 'respawn') ? R_ORBIT : launchRadius;
      var capX = Math.round(CORE_CX + Math.cos(curAngle) * curRadius);
      var capY = Math.round(CORE_CY + Math.sin(curAngle) * curRadius);

      var alignDiff = absAngleDiffDeg(curAngle, gateAngle);
      var isAlignedCenter = alignDiff <= CENTER_HALF_DEG;
      var isAlignedGate = alignDiff <= gateWidthDeg * 0.5;

      // Dashed outward aiming sightline when orbiting
      if (capsuleState === 'orbit') {
        var aimColor = isAlignedCenter ? COL_GOLD : (isAlignedGate ? COL_MINT : COL_CYAN);
        var aimSteps = 6;
        for (var aStep = 1; aStep <= aimSteps; aStep++) {
          var ar = R_ORBIT + 10 + (aStep / aimSteps) * (R_GATE - R_ORBIT - 14);
          var ax = Math.round(CORE_CX + Math.cos(curAngle) * ar);
          var ay = Math.round(CORE_CY + Math.sin(curAngle) * ar);
          ctx.fillStyle = aimColor;
          ctx.globalAlpha = isAlignedGate ? 0.95 : 0.62;
          ctx.fillRect(ax - 2, ay - 2, isAlignedCenter ? 4 : 3, isAlignedCenter ? 4 : 3);
        }
        ctx.globalAlpha = 1;
      }

      // Draw capsule (or recharge ghost during 0.25s crash respawn)
      if (capsuleState === 'respawn') {
        var blink = Math.floor(elapsed * 24) % 2 === 0;
        ctx.save();
        ctx.globalAlpha = blink ? 0.65 : 0.25;
        ctx.fillStyle = COL_RED;
        var rxG = capX - 9;
        var ryG = capY - 9;
        ctx.fillRect(rxG, ryG, 18, 2);
        ctx.fillRect(rxG, ryG + 16, 18, 2);
        ctx.fillRect(rxG, ryG, 2, 18);
        ctx.fillRect(rxG + 16, ryG, 2, 18);
        ctx.restore();
      } else {
        paDrawContactShadow(ctx, capX, capY + 5, 10, 6);
        ctx.save();
        ctx.translate(capX, capY);
        ctx.rotate(curAngle);

        var podColor = COL_CYAN;
        if (capsuleState === 'pass_flight') {
          podColor = launchResult === 'center' ? COL_GOLD : COL_MINT;
        } else if (capsuleState === 'crash_flight') {
          podColor = COL_RED;
        } else if (isAlignedCenter) {
          podColor = COL_GOLD;
        } else if (isAlignedGate) {
          podColor = COL_MINT;
        }

        // Crisp pixel glow halo
        ctx.fillStyle = podColor;
        ctx.globalAlpha = 0.28 + spawnFlash * 0.7;
        ctx.fillRect(-11, -11, 22, 22);
        ctx.globalAlpha = 1;

        // 32-bit pixel rocket capsule pointing radially outward (+X)
        ctx.fillStyle = '#121024';
        ctx.fillRect(-9, -8, 19, 16);
        ctx.fillStyle = podColor;
        ctx.fillRect(-7, -6, 14, 12);
        // Nose cone pointing toward barrier
        ctx.fillRect(7, -4, 4, 8);
        ctx.fillStyle = COL_WHITE;
        ctx.fillRect(9, -2, 3, 4);
        ctx.fillRect(-2, -3, 6, 6);
        // Thruster flame
        ctx.fillStyle = COL_ORANGE;
        ctx.fillRect(-11, -3, 4, 6);

        ctx.restore();
      }

      // Shock rings inside reactor (stepped pixel rings)
      for (var ri = 0; ri < shockRings.length; ri++) {
        var rg = shockRings[ri];
        var prog = clamp(rg.t / rg.duration, 0, 1);
        var rad = Math.round(rg.startR + (rg.endR - rg.startR) * prog);
        ctx.save();
        ctx.globalAlpha = 1 - prog;
        paStrokeCircle(ctx, Math.round(rg.x), Math.round(rg.y), rad, rg.color, rg.lineW);
        ctx.restore();
      }

      // Pixel sparks
      for (var spIdx = 0; spIdx < sparks.length; spIdx++) {
        var spk = sparks[spIdx];
        ctx.save();
        ctx.globalAlpha = clamp(spk.life / spk.maxLife, 0, 1);
        ctx.fillStyle = spk.color;
        ctx.fillRect(Math.round(spk.x - spk.size / 2), Math.round(spk.y - spk.size / 2), spk.size, spk.size);
        ctx.restore();
      }

      ctx.restore();

      // Bottom reactor feedback banner (y:392 — strictly separate from api.popup y:124..336)
      if (bannerTimer > 0 && bannerText) {
        var bAlpha = clamp(bannerTimer * 2.5, 0, 1);
        ctx.save();
        ctx.globalAlpha = bAlpha;
        drawBox(ctx, REACTOR_X + 24, 378, REACTOR_W - 48, 26, '#10142A', bannerColor, 2);
        var fullBanner = bannerSub ? (bannerText + '  ' + bannerSub) : bannerText;
        drawText(ctx, fullBanner, CORE_CX, 391, 10, bannerColor, 'center', '#070912');
        ctx.restore();
      } else {
        drawText(ctx, 'ALTIN YILDIZ (\u00b111\u00b0) = TAM MERKEZ!', CORE_CX, 392, 9, '#6C7DB3', 'center', '#080A14');
      }
    }

    function renderLaunchButton(ctx) {
      var pressed = btnPressTimer > 0;
      var offset = pressed ? 4 : 0;
      var isReady = capsuleState === 'orbit' && active;
      var alignDiff = absAngleDiffDeg(capsuleAngle, gateAngle);
      var alignedCenter = isReady && alignDiff <= CENTER_HALF_DEG;
      var alignedGate = isReady && alignDiff <= gateWidthDeg * 0.5;

      // Button 3D pixel base shadow
      drawBox(ctx, BTN_X, BTN_Y + 4, BTN_W, BTN_H - 4, '#082E22', '#051A13', 3);

      var btnFill = '#0D3B2C';
      var btnBorder = COL_MINT;
      var mainLabel = 'KAPS\u00dcL\u00dc FIRLAT!';
      var subLabel = 'DOKUN VEYA BO\u015eLUK / ENTER';
      var mainColor = COL_WHITE;
      var subColor = COL_MINT;

      if (!active) {
        btnFill = '#1A1F38';
        btnBorder = COL_BORDER;
        mainLabel = 'S\u00dcRE DOLDU';
        subLabel = 'SKORLAR HESAPLANIYOR';
        mainColor = COL_MUTED;
        subColor = COL_MUTED;
      } else if (capsuleState === 'respawn' || capsuleState === 'crash_flight') {
        btnFill = '#3B1424';
        btnBorder = COL_RED;
        mainLabel = 'YEN\u0130 KAPS\u00dcL...';
        subLabel = 'Y\u00d6R\u00dcNGEYE OTURUYOR';
        mainColor = '#FF99B3';
        subColor = COL_RED;
      } else if (alignedCenter) {
        btnFill = '#3C3208';
        btnBorder = COL_GOLD;
        subLabel = '\u2605 TAM MERKEZ H\u0130ZASINDA! \u2605';
        mainColor = COL_GOLD;
        subColor = COL_GOLD;
      } else if (alignedGate) {
        btnFill = '#104C38';
        btnBorder = COL_MINT;
        subLabel = '\u25b6 KAPI ARALI\u011eINDA! \u25c0';
        mainColor = COL_WHITE;
        subColor = COL_MINT;
      }

      var drawY = BTN_Y + offset;
      var drawH = BTN_H - 4;
      drawBox(ctx, BTN_X, drawY, BTN_W, drawH, btnFill, btnBorder, 4);

      // Top inner specular highlight strip
      ctx.fillStyle = btnBorder;
      ctx.globalAlpha = 0.22;
      ctx.fillRect(BTN_X + 6, drawY + 5, BTN_W - 12, 8);
      ctx.globalAlpha = 1;

      // Pixel corner accents on button
      ctx.fillStyle = btnBorder;
      ctx.fillRect(BTN_X + 8, drawY + 8, 5, 5);
      ctx.fillRect(BTN_X + BTN_W - 13, drawY + 8, 5, 5);
      ctx.fillRect(BTN_X + 8, drawY + drawH - 13, 5, 5);
      ctx.fillRect(BTN_X + BTN_W - 13, drawY + drawH - 13, 5, 5);

      drawText(ctx, mainLabel, BTN_X + BTN_W / 2, drawY + 32, 16, mainColor, 'center', '#071018');
      drawText(ctx, subLabel, BTN_X + BTN_W / 2, drawY + 60, 9, subColor, 'center', '#071018');
    }

    function renderPlayerCards(ctx) {
      var players = getPlayersList();
      var localId = getLocalPlayerId();

      // Determine leader score for crown highlight
      var maxScore = -999999;
      for (var m = 0; m < players.length; m++) {
        var sc = typeof players[m].score === 'number' ? players[m].score : 0;
        if (sc > maxScore) maxScore = sc;
      }

      var count = Math.min(4, players.length);
      for (var i = 0; i < count; i++) {
        var p = players[i];
        var st = ensurePlayerStat(p);
        var cx = CARDS_X + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var isLocal = p.id === localId;
        var score = typeof p.score === 'number' ? p.score : 0;
        var isLeader = maxScore > 0 && score === maxScore;

        var borderCol = isLocal ? COL_MINT : COL_BORDER;
        var fillCol = isLocal ? '#18243E' : COL_PANEL_ALT;

        if (st.flashTimer > 0) {
          if (st.flashType === 'center') {
            borderCol = COL_GOLD;
            fillCol = '#2A2616';
          } else if (st.flashType === 'gate') {
            borderCol = COL_MINT;
            fillCol = '#132D2B';
          } else if (st.flashType === 'miss') {
            borderCol = COL_RED;
            fillCol = '#311525';
          }
        } else if (isLeader && !isLocal) {
          borderCol = COL_GOLD;
        }

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, 3);

        // Avatar (strictly p.avatarId)
        var avId = typeof p.avatarId === 'number' ? p.avatarId : i;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, avId, cx + 6, cy + 7, 24);
        }

        // Top-right badge (SEN or BOT/LIDER) at y = cy + 14 (>= cy + 12)
        var tagText = isLocal ? 'SEN' : (isLeader ? '#1' : (p.isBot ? 'BOT' : 'OYN'));
        var tagColor = isLocal ? COL_MINT : (isLeader ? COL_GOLD : COL_MUTED);
        drawText(ctx, tagText, cx + 56, cy + 14, 8, tagColor, 'center', '#080A14');

        // Streak pill under tag at y = cy + 27
        var streakLabel = st.streak > 0 ? ('x' + st.streak) : 'x0';
        var streakColor = st.streak >= 4 ? COL_GOLD : (st.streak >= 1 ? COL_ORANGE : '#52608C');
        drawText(ctx, streakLabel, cx + 56, cy + 27, 8, streakColor, 'center', '#080A14');

        // Player name (min 7 chars) at y = cy + 46
        var cleanName = String(p.name || ('Oyuncu' + (i + 1))).slice(0, 7);
        drawText(ctx, cleanName, cx + CARD_W / 2, cy + 46, 9, isLocal ? COL_WHITE : '#D5E0FF', 'center', '#080A14');

        // Passed gates count at y = cy + 64
        drawText(ctx, st.gates + ' KAPI', cx + CARD_W / 2, cy + 64, 8, COL_CYAN, 'center', '#080A14');

        // Subtle pixel divider
        ctx.fillStyle = '#2A335C';
        ctx.fillRect(cx + 8, cy + 75, CARD_W - 16, 2);

        // Live score at y = cy + 93
        var scoreColor = isLeader ? COL_GOLD : (isLocal ? COL_MINT : COL_WHITE);
        drawText(ctx, String(score), cx + CARD_W / 2, cy + 93, 14, scoreColor, 'center', '#080A14');
      }
    }

    function render(ctx) {
      if (destroyed) return;
      paEnforceCrisp(ctx);

      // Full canvas deep indigo background with compact Bayer dither transition band
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      paFillDitherBand(ctx, 0, LOGICAL_H - 36, LOGICAL_W, 36, COL_BG, '#171533');

      // Subtle horizontal scanline accents
      ctx.fillStyle = '#12152A';
      for (var sy = 0; sy < LOGICAL_H; sy += 8) {
        ctx.fillRect(0, sy, LOGICAL_W, 2);
      }

      var localId = getLocalPlayerId();
      var localStat = playerStats[localId] || { gates: 0, streak: 0 };

      renderTopHud(ctx, localStat);
      renderReactor(ctx, localStat);
      renderLaunchButton(ctx);
      renderPlayerCards(ctx);
    }

    function destroy() {
      destroyed = true;
      active = false;
      orbitTrail = [];
      shockRings = [];
      sparks = [];
      bgStars = [];
      playerStats = {};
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
