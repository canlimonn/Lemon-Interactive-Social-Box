/* Lemon Interactive - Social Box
 * Mini Game 45: Asansor Panik (Gokdelen Safti - Refleks & Kriz)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'asansor-panik';
  var GAME_NUMBER = '45';
  var GAME_TITLE = 'Asansör Panik';
  var GAME_GENRE = 'Refleks';
  var GAME_CATEGORY = 'Refleks';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = 'Hedef katta kapı açıldığı an İN! Halat alarmında ACİL FREN çek!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout Constants (strictly inside x:[10..350], y:[8..630])
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var SHAFT_X = 10;
  var SHAFT_Y = 74;
  var SHAFT_W = 340;
  var SHAFT_H = 298;

  // Dual mobile arcade buttons inside y:[378..508]
  var BTN_Y = 380;
  var BTN_H = 124;
  var BTN_W = 162;
  var EXIT_BTN_X = 12;
  var BRAKE_BTN_X = 186;

  // Bottom 4-player scoreboard cards (y:514..626, w:82, h:112, x:10 + i*86)
  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_START_X = 10;
  var CARD_STEP_X = 86;

  // Floor & Gameplay Tuning
  var MIN_FLOOR = 1;
  var MAX_FLOOR = 30;

  var SCORE_DOOR_BASE = 24;
  var SCORE_WRONG_FLOOR = -12;
  var SCORE_BRAKE_SAVE = 20;
  var SCORE_BRAKE_MISS = -10;
  var SCORE_FALSE_BRAKE = -8;

  var DOOR_MIN_SEC = 0.85;
  var DOOR_MAX_SEC = 1.25;
  var ALARM_MIN_SEC = 1.05;
  var ALARM_MAX_SEC = 1.38;
  var RESOLVE_SEC = 0.48;
  var PENALTY_COOLDOWN = 0.55;

  // Bot difficulty tuning (easy / normal / hard)
  var BOT_CFG = {
    easy: {
      doorMin: 0.46,
      doorMax: 1.02,
      alarmMin: 0.58,
      alarmMax: 1.34,
      earlyPressChance: 0.28,
      wrongBtnChance: 0.08
    },
    normal: {
      doorMin: 0.26,
      doorMax: 0.62,
      alarmMin: 0.30,
      alarmMax: 0.80,
      earlyPressChance: 0.14,
      wrongBtnChance: 0.03
    },
    hard: {
      doorMin: 0.13,
      doorMax: 0.33,
      alarmMin: 0.16,
      alarmMax: 0.42,
      earlyPressChance: 0.05,
      wrongBtnChance: 0.0
    }
  };

  var FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Static decorative skyline silhouette towers
  var SKYLINE_TOWERS = [
    { x: 46, w: 34, h: 168, col: '#131836', winCol: '#FFE600', seed: 3 },
    { x: 84, w: 46, h: 214, col: '#181F44', winCol: '#00F0FF', seed: 7 },
    { x: 134, w: 30, h: 146, col: '#121630', winCol: '#FF3366', seed: 11 },
    { x: 168, w: 52, h: 230, col: '#1A224A', winCol: '#00FF9D', seed: 17 },
    { x: 224, w: 38, h: 184, col: '#151B3C', winCol: '#FFE600', seed: 23 },
    { x: 266, w: 42, h: 158, col: '#11162E', winCol: '#00F0FF', seed: 29 }
  ];

  // Safe helpers for LemonBox global pixel drawing API
  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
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
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 3, rw, rh);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 12);
    ctx.save();
    ctx.font = '900 ' + px + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function padFloor(n) {
    var iv = clamp(Math.round(n), MIN_FLOOR, MAX_FLOOR);
    return iv < 10 ? ('0' + iv) : String(iv);
  }

  function pointInRect(px, py, rx, ry, rw, rh) {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  }

  function createInstance(api) {
    var rng = (api && typeof api.rng === 'function') ? api.rng : Math.random;
    var players = (api && Array.isArray(api.players)) ? api.players : [];
    var localId = api ? api.localPlayerId : null;
    var isHost = api ? Boolean(api.isHost) : true;
    var duration = (api && Number(api.duration)) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var timeLeftVal = duration;
    var animTime = 0;

    // Elevator State Machine: 'TRAVEL' | 'DOOR_OPEN' | 'ALARM' | 'RESOLVE'
    var phase = 'TRAVEL';
    var currentFloor = 26.0;
    var targetFloor = 18;
    var direction = -1; // -1 going down, +1 going up
    var travelSpeed = 4.6; // floors per second
    var phaseTimer = 0;
    var phaseDuration = 1.0;
    var eventSeq = 0;
    var alarmKind = 'CABLE'; // 'CABLE' | 'OVERLOAD'
    var alarmCooldown = 2.4;
    var tripsSinceAlarm = 0;
    var resolveKind = 'DOOR'; // 'DOOR' | 'ALARM_SAVED' | 'ALARM_CRASH'
    var resolveText = '';
    var resolveColor = '#00FF9D';

    // Visual animation states
    var doorOpen = 0.0; // 0 = closed, 1 = wide open
    var brakeLeverPull = 0.0; // 0 = up, 1 = pulled down
    var brakeClampFlash = 0.0;
    var cabinShake = 0.0;
    var alarmFlash = 0.0;
    var exitBtnPress = 0.0;
    var brakeBtnPress = 0.0;
    var exitBtnFlash = 0.0;
    var exitBtnFlashCol = '#00FF9D';
    var brakeBtnFlash = 0.0;
    var brakeBtnFlashCol = '#FF3366';
    var lastPassedFloor = 26;
    var cableWhipPhase = 0;

    // Per-event reaction tracking
    var eventReacted = {}; // pid -> { ok, rank, points, label, color, time }
    var eventHitOrder = []; // ordered playerIds who succeeded in current event

    // Per-player state & UI badges
    var playerState = {}; // pid -> { penaltyCd, flashTimer, flashColor, flashDelta, badgeText, badgeColor, badgeTimer, jumpTimer, streak }
    var botPlans = {};    // pid -> { doorDelay, alarmDelay, earlyFloor, earlyDone, wrongBtn }

    // Visual particles & floating shaft callouts
    var sparks = [];
    var callouts = [];
    var speedLines = [];
    var syncAccum = 0;

    function randRange(lo, hi) {
      return lo + rng() * (hi - lo);
    }

    function randInt(lo, hi) {
      return Math.floor(lo + rng() * (hi - lo + 1));
    }

    function getPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function initPlayerStates() {
      playerState = {};
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        playerState[p.id] = {
          penaltyCd: 0,
          flashTimer: 0,
          flashColor: '#FFE600',
          flashDelta: '',
          badgeText: '',
          badgeColor: '#00F0FF',
          badgeTimer: 0,
          jumpTimer: 0,
          streak: 0
        };
      }
    }

    function resetEventReactions() {
      eventReacted = {};
      eventHitOrder = [];
    }

    function getBotConfig(p) {
      var diff = (p && p.difficulty) ? String(p.difficulty) : 'normal';
      return BOT_CFG[diff] || BOT_CFG.normal;
    }

    function planBotsForTravel() {
      botPlans = {};
      var dist = Math.abs(targetFloor - currentFloor);
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!p.isBot) continue;
        var cfg = getBotConfig(p);
        var willEarly = dist >= 4 && rng() < cfg.earlyPressChance;
        var earlyOffset = randRange(0.75, 2.15);
        var earlyFloor = targetFloor - direction * earlyOffset;
        botPlans[p.id] = {
          earlyActive: willEarly,
          earlyFloor: clamp(earlyFloor, MIN_FLOOR + 0.5, MAX_FLOOR - 0.5),
          earlyDone: false,
          doorDelay: randRange(cfg.doorMin, cfg.doorMax),
          alarmDelay: randRange(cfg.alarmMin, cfg.alarmMax),
          wrongOnAlarm: rng() < cfg.wrongBtnChance,
          actedThisEvent: false
        };
      }
    }

    function planBotsForEvent(evPhase) {
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!p.isBot) continue;
        var cfg = getBotConfig(p);
        if (!botPlans[p.id]) {
          botPlans[p.id] = {};
        }
        botPlans[p.id].actedThisEvent = false;
        if (evPhase === 'DOOR_OPEN') {
          botPlans[p.id].doorDelay = randRange(cfg.doorMin, cfg.doorMax);
        } else if (evPhase === 'ALARM') {
          botPlans[p.id].alarmDelay = randRange(cfg.alarmMin, cfg.alarmMax);
          botPlans[p.id].wrongOnAlarm = rng() < cfg.wrongBtnChance;
        }
      }
    }

    function pickNextTargetFloor() {
      var cur = Math.round(currentFloor);
      var desiredDir = direction;
      if (cur <= 8) {
        desiredDir = 1;
      } else if (cur >= 23) {
        desiredDir = -1;
      } else if (rng() < 0.55) {
        desiredDir = -direction;
      }

      var minStep = 5;
      var maxStep = 12;
      var step = randInt(minStep, maxStep);
      var next = cur + desiredDir * step;
      if (next < MIN_FLOOR) {
        desiredDir = 1;
        next = clamp(cur + randInt(6, 12), MIN_FLOOR + 1, MAX_FLOOR);
      } else if (next > MAX_FLOOR) {
        desiredDir = -1;
        next = clamp(cur - randInt(6, 12), MIN_FLOOR, MAX_FLOOR - 1);
      }
      if (Math.abs(next - cur) < 4) {
        next = cur >= 15 ? clamp(cur - 7, MIN_FLOOR, MAX_FLOOR) : clamp(cur + 7, MIN_FLOOR, MAX_FLOOR);
      }

      targetFloor = Math.round(next);
      direction = targetFloor >= currentFloor ? 1 : -1;

      // Gradually ramp elevator speed over the 40s match
      var pace = clamp(elapsed / duration, 0, 1);
      travelSpeed = randRange(4.4 + pace * 1.4, 5.8 + pace * 2.1);
      lastPassedFloor = Math.round(currentFloor);
      planBotsForTravel();
    }

    // ==================== FX HELPERS ====================

    function spawnSparks(x, y, color, count, speedMax) {
      var n = count || 8;
      var spd = speedMax || 130;
      for (var i = 0; i < n; i++) {
        var ang = rng() * Math.PI * 2;
        var mag = (0.3 + rng() * 0.7) * spd;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag - 25,
          color: color || '#FFE600',
          size: rng() < 0.45 ? 4 : 3,
          life: 0.25 + rng() * 0.28,
          maxLife: 0.52
        });
      }
      if (sparks.length > 64) {
        sparks.splice(0, sparks.length - 64);
      }
    }

    function addCallout(x, y, text, color) {
      callouts.push({
        x: x,
        y: y,
        text: String(text),
        color: color || '#FFE600',
        life: 0.95,
        maxLife: 0.95
      });
      if (callouts.length > 10) callouts.shift();
    }

    function setPlayerFeedback(pid, delta, badgeText, color, jump) {
      var st = playerState[pid];
      if (!st) return;
      st.flashTimer = 1.05;
      st.flashColor = color;
      st.flashDelta = delta > 0 ? ('+' + delta) : (delta < 0 ? String(delta) : '');
      if (badgeText) {
        st.badgeText = badgeText;
        st.badgeColor = color;
        st.badgeTimer = 1.05;
      }
      if (jump) {
        st.jumpTimer = 0.42;
      }
    }

    function getAvatarCabinPos(index) {
      var count = Math.max(1, Math.min(4, players.length));
      var cabinInnerX = 82;
      var cabinInnerW = 196;
      var spacing = cabinInnerW / count;
      var cx = cabinInnerX + spacing * (index + 0.5);
      var cy = 286;
      return { x: cx, y: cy };
    }

    function getPlayerIndex(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return i;
      }
      return 0;
    }

    // ==================== PHASE TRANSITIONS (HOST) ====================

    function enterDoorOpen() {
      eventSeq += 1;
      phase = 'DOOR_OPEN';
      currentFloor = targetFloor;
      var pace = clamp(elapsed / duration, 0, 1);
      var hi = lerp(DOOR_MAX_SEC, 1.04, pace);
      var lo = DOOR_MIN_SEC;
      phaseDuration = randRange(lo, hi);
      phaseTimer = phaseDuration;
      resetEventReactions();
      planBotsForEvent('DOOR_OPEN');

      if (api && api.sfx && api.sfx.good) api.sfx.good();
      spawnSparks(180, 232, '#00FF9D', 12, 120);
      addCallout(180, 196, 'KAT ' + padFloor(targetFloor) + ' KAPI AÇIK!', '#00FF9D');

      if (isHost && api && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'phase',
          phase: 'DOOR_OPEN',
          seq: eventSeq,
          floor: currentFloor,
          target: targetFloor,
          dir: direction,
          dur: phaseDuration
        });
      }
    }

    function enterAlarm() {
      eventSeq += 1;
      phase = 'ALARM';
      alarmKind = rng() < 0.55 ? 'CABLE' : 'OVERLOAD';
      var pace = clamp(elapsed / duration, 0, 1);
      phaseDuration = randRange(
        lerp(ALARM_MIN_SEC, 0.98, pace),
        lerp(ALARM_MAX_SEC, 1.22, pace)
      );
      phaseTimer = phaseDuration;
      alarmFlash = 1.0;
      cabinShake = 1.0;
      tripsSinceAlarm = 0;
      alarmCooldown = randRange(4.8, 7.6);
      resetEventReactions();
      planBotsForEvent('ALARM');

      if (api && api.sfx && api.sfx.bad) api.sfx.bad();
      if (api && api.shake) api.shake(7);
      spawnSparks(152, 118, '#FF3366', 14, 150);
      spawnSparks(208, 118, '#FFE600', 10, 135);
      addCallout(180, 184, alarmKind === 'CABLE' ? 'HALAT KOPTU!' : 'AŞIRI YÜK!', '#FF3366');

      if (isHost && api && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'phase',
          phase: 'ALARM',
          seq: eventSeq,
          floor: currentFloor,
          target: targetFloor,
          dir: direction,
          dur: phaseDuration,
          kind: alarmKind
        });
      }
    }

    function finishDoorEvent() {
      phase = 'RESOLVE';
      phaseDuration = RESOLVE_SEC;
      phaseTimer = RESOLVE_SEC;
      resolveKind = 'DOOR';
      var count = eventHitOrder.length;
      if (count > 0) {
        resolveText = count + ' KİŞİ İNDİ!';
        resolveColor = '#00FF9D';
      } else {
        resolveText = 'KAPI KAPANDI!';
        resolveColor = '#FFE600';
      }
      tripsSinceAlarm += 1;

      if (isHost && api && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'resolve',
          kind: resolveKind,
          text: resolveText,
          color: resolveColor,
          floor: currentFloor,
          target: targetFloor
        });
      }
    }

    function finishAlarmEvent() {
      var missedIds = [];
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var rec = eventReacted[p.id];
        if (!rec || !rec.ok) {
          missedIds.push(p.id);
          if (api && api.addScore) api.addScore(p.id, SCORE_BRAKE_MISS);
          setPlayerFeedback(p.id, SCORE_BRAKE_MISS, 'GEÇ -10', '#FF3366', false);
          if (playerState[p.id]) playerState[p.id].streak = 0;
          if (p.id === localId) {
            if (api && api.sfx && api.sfx.bad) api.sfx.bad();
            if (api && api.shake) api.shake(7);
          }
          var pos = getAvatarCabinPos(i);
          addCallout(pos.x, pos.y - 24, '-10 GEÇ!', '#FF3366');
        }
      }

      phase = 'RESOLVE';
      phaseDuration = RESOLVE_SEC + 0.12;
      phaseTimer = phaseDuration;
      if (eventHitOrder.length > 0) {
        resolveKind = 'ALARM_SAVED';
        resolveText = 'FREN TUTTU!';
        resolveColor = '#00FF9D';
        brakeClampFlash = 0.7;
      } else {
        resolveKind = 'ALARM_CRASH';
        resolveText = 'SERT SARSINTI!';
        resolveColor = '#FF3366';
        cabinShake = 1.0;
      }

      if (isHost && api && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'resolve',
          kind: resolveKind,
          text: resolveText,
          color: resolveColor,
          floor: currentFloor,
          target: targetFloor,
          missed: missedIds
        });
      }
    }

    function resumeTravelAfterResolve() {
      phase = 'TRAVEL';
      if (resolveKind === 'DOOR') {
        pickNextTargetFloor();
      } else {
        // After an alarm, keep heading to targetFloor (recompute direction if cabin slipped)
        if (Math.abs(targetFloor - currentFloor) < 2.2) {
          pickNextTargetFloor();
        } else {
          direction = targetFloor >= currentFloor ? 1 : -1;
          planBotsForTravel();
        }
      }

      if (isHost && api && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'travel',
          floor: currentFloor,
          target: targetFloor,
          dir: direction,
          spd: travelSpeed
        });
      }
    }

    // ==================== PLAYER ACTION RESOLUTION (HOST) ====================

    function processAction(pid, actionType) {
      if (!started || destroyed) return;
      var p = getPlayer(pid);
      var st = playerState[pid];
      if (!p || !st) return;

      var idx = getPlayerIndex(pid);
      var avPos = getAvatarCabinPos(idx);

      if (actionType === 'exit') {
        if (pid === localId) {
          exitBtnPress = 0.18;
        }
        // Valid only during DOOR_OPEN and once per event
        if (phase === 'DOOR_OPEN') {
          if (eventReacted[pid]) return;
          var reactTime = clamp(phaseDuration - phaseTimer, 0, phaseDuration);
          var reactRatio = phaseDuration > 0 ? clamp(reactTime / phaseDuration, 0, 1) : 1;
          var rank = eventHitOrder.length;
          var speedBonus = Math.max(0, Math.round((1 - reactRatio) * 6)) + (rank === 0 ? 4 : (rank === 1 ? 2 : 0));
          var pts = SCORE_DOOR_BASE + speedBonus;

          eventHitOrder.push(pid);
          eventReacted[pid] = {
            ok: true,
            rank: rank,
            points: pts,
            label: '#' + (rank + 1) + ' İN!',
            color: '#00FF9D',
            time: reactTime
          };
          st.streak += 1;

          if (api && api.addScore) api.addScore(pid, pts);
          setPlayerFeedback(pid, pts, '#' + (rank + 1) + ' İN!', '#00FF9D', true);
          spawnSparks(avPos.x, avPos.y - 10, '#00FF9D', 10, 115);
          addCallout(avPos.x, avPos.y - 28, '+' + pts + (rank === 0 ? ' İLK!' : ''), rank === 0 ? '#FFE600' : '#00FF9D');

          if (pid === localId) {
            exitBtnFlash = 0.35;
            exitBtnFlashCol = '#00FF9D';
            if (api && api.sfx) {
              if (rank === 0 && api.sfx.combo) api.sfx.combo();
              else if (api.sfx.good) api.sfx.good();
            }
            if (api && api.burst) api.burst(EXIT_BTN_X + BTN_W * 0.5, BTN_Y + 40, '#00FF9D', 12);
          }

          if (isHost && api && api.broadcastPublic) {
            api.broadcastPublic({
              ev: 'act',
              pid: pid,
              kind: 'exit_ok',
              pts: pts,
              rank: rank
            });
          }

          // Fast-finish door event shortly after all players exit
          if (eventHitOrder.length >= players.length && phaseTimer > 0.24) {
            phaseTimer = 0.24;
          }
        } else {
          // Wrong floor or pressing IN! during alarm/resolve
          if (st.penaltyCd > 0) return;
          st.penaltyCd = PENALTY_COOLDOWN;
          st.streak = 0;

          if (api && api.addScore) api.addScore(pid, SCORE_WRONG_FLOOR);
          setPlayerFeedback(pid, SCORE_WRONG_FLOOR, 'YANLIŞ!', '#FF3366', false);
          spawnSparks(avPos.x, avPos.y - 6, '#FF3366', 8, 95);
          addCallout(avPos.x, avPos.y - 24, '-12 YANLIŞ!', '#FF3366');

          if (pid === localId) {
            exitBtnFlash = 0.35;
            exitBtnFlashCol = '#FF3366';
            if (api && api.sfx && api.sfx.bad) api.sfx.bad();
            if (api && api.shake) api.shake(5);
          }

          if (isHost && api && api.broadcastPublic) {
            api.broadcastPublic({
              ev: 'act',
              pid: pid,
              kind: 'exit_bad',
              pts: SCORE_WRONG_FLOOR
            });
          }
        }
      } else if (actionType === 'brake') {
        if (pid === localId) {
          brakeBtnPress = 0.22;
        }
        // Valid during ALARM and once per alarm
        if (phase === 'ALARM') {
          if (eventReacted[pid]) return;
          var brakeRank = eventHitOrder.length;
          eventHitOrder.push(pid);
          eventReacted[pid] = {
            ok: true,
            rank: brakeRank,
            points: SCORE_BRAKE_SAVE,
            label: 'FREN!',
            color: '#00FF9D',
            time: clamp(phaseDuration - phaseTimer, 0, phaseDuration)
          };
          st.streak += 1;
          brakeLeverPull = 1.0;
          brakeClampFlash = 0.55;

          if (api && api.addScore) api.addScore(pid, SCORE_BRAKE_SAVE);
          setPlayerFeedback(pid, SCORE_BRAKE_SAVE, 'FREN!', '#00FF9D', true);
          spawnSparks(68, 250, '#FFE600', 10, 125);
          spawnSparks(292, 250, '#FFE600', 10, 125);
          addCallout(avPos.x, avPos.y - 28, '+20 FREN!', '#00FF9D');

          if (pid === localId) {
            brakeBtnFlash = 0.35;
            brakeBtnFlashCol = '#00FF9D';
            if (api && api.sfx && api.sfx.combo) api.sfx.combo();
            if (api && api.burst) api.burst(BRAKE_BTN_X + BTN_W * 0.5, BTN_Y + 40, '#FFE600', 12);
          }

          if (isHost && api && api.broadcastPublic) {
            api.broadcastPublic({
              ev: 'act',
              pid: pid,
              kind: 'brake_ok',
              pts: SCORE_BRAKE_SAVE,
              rank: brakeRank
            });
          }

          if (eventHitOrder.length >= players.length && phaseTimer > 0.22) {
            phaseTimer = 0.22;
          }
        } else {
          // False alarm brake pull outside ALARM
          if (st.penaltyCd > 0) return;
          st.penaltyCd = PENALTY_COOLDOWN;
          st.streak = 0;
          brakeLeverPull = 0.65;

          if (api && api.addScore) api.addScore(pid, SCORE_FALSE_BRAKE);
          setPlayerFeedback(pid, SCORE_FALSE_BRAKE, 'BOŞ FREN', '#FF9933', false);
          addCallout(avPos.x, avPos.y - 24, '-8 BOŞA!', '#FF9933');

          if (pid === localId) {
            brakeBtnFlash = 0.35;
            brakeBtnFlashCol = '#FF3366';
            if (api && api.sfx && api.sfx.bad) api.sfx.bad();
            if (api && api.shake) api.shake(4);
          }

          if (isHost && api && api.broadcastPublic) {
            api.broadcastPublic({
              ev: 'act',
              pid: pid,
              kind: 'brake_bad',
              pts: SCORE_FALSE_BRAKE
            });
          }
        }
      }
    }

    function triggerLocalOrRemote(actionType, pid) {
      if (!started || destroyed) return;
      var actorId = pid || localId;
      if (actionType === 'exit') exitBtnPress = 0.18;
      if (actionType === 'brake') {
        brakeBtnPress = 0.22;
        brakeLeverPull = Math.max(brakeLeverPull, 0.7);
      }

      if (!isHost && actorId === localId) {
        if (api && api.sendAction) {
          api.sendAction({ type: actionType });
        }
        return;
      }

      processAction(actorId, actionType);
    }

    // ==================== BOT AI UPDATE (HOST) ====================

    function updateBots(dt) {
      if (!isHost) return;
      var eventElapsed = Math.max(0, phaseDuration - phaseTimer);

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!p.isBot) continue;
        var plan = botPlans[p.id];
        if (!plan) continue;

        if (phase === 'TRAVEL') {
          if (plan.earlyActive && !plan.earlyDone) {
            var passedEarly = direction > 0
              ? (currentFloor >= plan.earlyFloor && currentFloor < targetFloor - 0.35)
              : (currentFloor <= plan.earlyFloor && currentFloor > targetFloor + 0.35);
            if (passedEarly) {
              plan.earlyDone = true;
              processAction(p.id, 'exit');
            }
          }
        } else if (phase === 'DOOR_OPEN') {
          if (!plan.actedThisEvent && !eventReacted[p.id] && eventElapsed >= plan.doorDelay) {
            plan.actedThisEvent = true;
            processAction(p.id, 'exit');
          }
        } else if (phase === 'ALARM') {
          if (!plan.actedThisEvent && !eventReacted[p.id] && eventElapsed >= plan.alarmDelay) {
            plan.actedThisEvent = true;
            if (plan.wrongOnAlarm) {
              processAction(p.id, 'exit');
            } else {
              processAction(p.id, 'brake');
            }
          }
        }
      }
      void dt;
    }

    // ==================== SIMULATION UPDATE ====================

    function updateVisualTimers(step) {
      // Smooth door opening / closing
      var targetDoor = phase === 'DOOR_OPEN' ? 1.0 : 0.0;
      var doorRate = phase === 'DOOR_OPEN' ? 11.0 : 8.5;
      doorOpen += (targetDoor - doorOpen) * clamp(step * doorRate, 0, 1);
      if (Math.abs(targetDoor - doorOpen) < 0.01) doorOpen = targetDoor;

      // Brake lever spring return
      if (phase !== 'ALARM' && brakeLeverPull > 0) {
        brakeLeverPull = Math.max(0, brakeLeverPull - step * 3.2);
      } else if (phase === 'ALARM' && brakeLeverPull > 0) {
        brakeLeverPull = Math.max(0.25, brakeLeverPull - step * 0.6);
      }

      if (brakeClampFlash > 0) brakeClampFlash = Math.max(0, brakeClampFlash - step);
      if (cabinShake > 0) cabinShake = Math.max(0, cabinShake - step * (phase === 'ALARM' ? 0.25 : 3.2));
      if (phase === 'ALARM') {
        alarmFlash = 0.5 + 0.5 * Math.sin(animTime * 22);
        cabinShake = Math.max(cabinShake, 0.72);
        cableWhipPhase += step * 26;
      } else {
        alarmFlash = Math.max(0, alarmFlash - step * 4);
      }

      if (exitBtnPress > 0) exitBtnPress = Math.max(0, exitBtnPress - step);
      if (brakeBtnPress > 0) brakeBtnPress = Math.max(0, brakeBtnPress - step);
      if (exitBtnFlash > 0) exitBtnFlash = Math.max(0, exitBtnFlash - step);
      if (brakeBtnFlash > 0) brakeBtnFlash = Math.max(0, brakeBtnFlash - step);

      // Update per-player timers
      for (var i = 0; i < players.length; i++) {
        var st = playerState[players[i].id];
        if (!st) continue;
        if (st.penaltyCd > 0) st.penaltyCd = Math.max(0, st.penaltyCd - step);
        if (st.flashTimer > 0) st.flashTimer = Math.max(0, st.flashTimer - step);
        if (st.badgeTimer > 0) st.badgeTimer = Math.max(0, st.badgeTimer - step);
        if (st.jumpTimer > 0) st.jumpTimer = Math.max(0, st.jumpTimer - step);
      }

      // Sparks
      for (var s = sparks.length - 1; s >= 0; s--) {
        var sp = sparks[s];
        sp.x += sp.vx * step;
        sp.y += sp.vy * step;
        sp.vy += 290 * step;
        sp.life -= step;
        if (sp.life <= 0) sparks.splice(s, 1);
      }

      // Callouts
      for (var c = callouts.length - 1; c >= 0; c--) {
        var co = callouts[c];
        co.y -= 28 * step;
        co.life -= step;
        if (co.life <= 0) callouts.splice(c, 1);
      }

      // Speed lines during fast travel or cable slip
      if (phase === 'TRAVEL' || (phase === 'ALARM' && alarmKind === 'CABLE')) {
        if (speedLines.length < 14 && rng() < step * 28) {
          var movingDown = phase === 'ALARM' ? true : (direction < 0);
          speedLines.push({
            x: 48 + rng() * 252,
            y: movingDown ? (SHAFT_Y + SHAFT_H - 12) : (SHAFT_Y + 12),
            len: 14 + rng() * 22,
            vy: movingDown ? -(260 + rng() * 160) : (260 + rng() * 160),
            color: phase === 'ALARM' ? '#FF3366' : '#00F0FF',
            life: 0.45
          });
        }
      }
      for (var l = speedLines.length - 1; l >= 0; l--) {
        var ln = speedLines[l];
        ln.y += ln.vy * step;
        ln.life -= step;
        if (ln.life <= 0 || ln.y < SHAFT_Y || ln.y > SHAFT_Y + SHAFT_H) {
          speedLines.splice(l, 1);
        }
      }
    }

    function broadcastSync() {
      if (!isHost || !api || !api.broadcastPublic) return;
      api.broadcastPublic({
        ev: 'sync',
        ph: phase,
        fl: Math.round(currentFloor * 100) / 100,
        tf: targetFloor,
        dr: direction,
        pt: Math.round(phaseTimer * 100) / 100,
        pd: Math.round(phaseDuration * 100) / 100,
        ak: alarmKind
      });
    }

    // ==================== RENDERING ====================

    function renderTopBanner(ctx) {
      var borderCol = '#3E4782';
      var fillCol = '#141730';
      if (phase === 'DOOR_OPEN') {
        borderCol = '#00FF9D';
        fillCol = '#0D2A24';
      } else if (phase === 'ALARM') {
        borderCol = alarmFlash > 0.5 ? '#FF3366' : '#FFE600';
        fillCol = '#2E0F1D';
      }

      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, fillCol, borderCol, '#070812');

      // Left LED Box: HEDEF KAT
      var ledX = BANNER_X + 8;
      var ledY = BANNER_Y + 7;
      var ledW = 92;
      var ledH = 44;
      var ledBorder = phase === 'DOOR_OPEN' ? '#00FF9D' : '#FFE600';
      ctx.fillStyle = '#090B16';
      ctx.fillRect(ledX, ledY, ledW, ledH);
      ctx.strokeStyle = ledBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(ledX + 1, ledY + 1, ledW - 2, ledH - 2);

      drawText(ctx, 'HEDEF KAT', ledX + ledW * 0.5, BANNER_Y + 21, 8, '#B8C2F2', 'center', '#070812');
      var targetGlow = phase === 'DOOR_OPEN' ? '#00FF9D' : '#FFE600';
      drawText(ctx, 'K-' + padFloor(targetFloor), ledX + ledW * 0.5, BANNER_Y + 39, 16, targetGlow, 'center', '#070812');

      // Center Phase Headline
      var midX = BANNER_X + 196;
      var titleTxt = 'GÖKDELEN ŞAFTI';
      var subTxt = 'HEDEF KATI TAKİP ET!';
      var titleCol = '#F4F6FF';
      var subCol = '#00F0FF';

      if (!started) {
        titleTxt = 'ASANSÖR PANİK';
        subTxt = 'HEDEFTE İN • ALARMDA FREN!';
        titleCol = '#FFE600';
        subCol = '#00F0FF';
      } else if (phase === 'DOOR_OPEN') {
        titleTxt = 'KAPI AÇILDI!';
        subTxt = 'HEMEN "İN!" BUTONUNA BAS!';
        titleCol = '#00FF9D';
        subCol = '#FFE600';
      } else if (phase === 'ALARM') {
        titleTxt = alarmKind === 'CABLE' ? 'HALAT KOPTU!' : 'AŞIRI YÜK!';
        subTxt = 'ACİL FREN KOLUNU ÇEK!';
        titleCol = alarmFlash > 0.45 ? '#FF3366' : '#FFE600';
        subCol = '#FFFFFF';
      } else if (phase === 'RESOLVE') {
        titleTxt = resolveText || 'DEVAM...';
        subTxt = 'YENİ HEDEF HAZIRLANIYOR';
        titleCol = resolveColor;
        subCol = '#B8C2F2';
      } else {
        var arrow = direction > 0 ? '▲ YUKARI' : '▼ AŞAĞI';
        titleTxt = 'KAT ' + padFloor(currentFloor) + ' ' + arrow;
        subTxt = 'HEDEF: KAT ' + padFloor(targetFloor) + ' BEKLE';
        titleCol = '#00F0FF';
        subCol = '#FFE600';
      }

      drawText(ctx, titleTxt, midX, BANNER_Y + 24, 12, titleCol, 'center', '#070812');
      drawText(ctx, subTxt, midX, BANNER_Y + 46, 8, subCol, 'center', '#070812');

      // Right Timer Pill
      var tmX = BANNER_X + BANNER_W - 54;
      var tmY = BANNER_Y + 11;
      var tmW = 46;
      var tmH = 36;
      var lowTime = timeLeftVal <= 8;
      ctx.fillStyle = '#090B16';
      ctx.fillRect(tmX, tmY, tmW, tmH);
      ctx.strokeStyle = lowTime ? '#FF3366' : '#3E4782';
      ctx.lineWidth = 2;
      ctx.strokeRect(tmX + 1, tmY + 1, tmW - 2, tmH - 2);

      drawText(ctx, 'SÜRE', tmX + tmW * 0.5, BANNER_Y + 21, 7, '#9AA6D9', 'center', '#070812');
      drawText(ctx, String(Math.ceil(Math.max(0, timeLeftVal))), tmX + tmW * 0.5, BANNER_Y + 37, 13, lowTime ? '#FF3366' : '#FFE600', 'center', '#070812');
    }

    function renderSkyscraperParallax(ctx) {
      var ix = SHAFT_X + 3;
      var iy = SHAFT_Y + 3;
      var iw = SHAFT_W - 6;
      var ih = SHAFT_H - 6;

      // Pixel-banded night sky gradient
      var skyBands = ['#090B1A', '#0D1026', '#121636', '#181C44', '#1F2150'];
      var bandH = Math.ceil(ih / skyBands.length);
      for (var b = 0; b < skyBands.length; b++) {
        ctx.fillStyle = skyBands[b];
        ctx.fillRect(ix, iy + b * bandH, iw, bandH);
      }

      // Pixel stars in upper sky
      ctx.fillStyle = '#B8C2F2';
      var starOffset = (currentFloor * 3) % 60;
      for (var st = 0; st < 16; st++) {
        var sx = 46 + ((st * 47) % 256);
        var sy = iy + 8 + ((st * 29 + Math.floor(starOffset)) % 110);
        var blink = Math.sin(animTime * 4 + st) > 0.2;
        if (blink) {
          ctx.fillRect(sx, sy, 2, 2);
        }
      }

      // Distant glowing pixel moon / neon blimp
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(268, iy + 16, 16, 16);
      ctx.fillStyle = '#0D1026';
      ctx.fillRect(274, iy + 18, 10, 10);

      // Parallax skyscraper silhouettes linked to currentFloor (higher floor = buildings shift down)
      var floorParallax = (currentFloor - 1) * 5.2;
      for (var t = 0; t < SKYLINE_TOWERS.length; t++) {
        var tw = SKYLINE_TOWERS[t];
        var baseTop = SHAFT_Y + SHAFT_H - tw.h + Math.round(floorParallax * 0.55);
        ctx.fillStyle = tw.col;
        ctx.fillRect(tw.x, baseTop, tw.w, SHAFT_Y + SHAFT_H - baseTop + 40);

        // Tower neon roof line
        ctx.fillStyle = tw.winCol;
        ctx.fillRect(tw.x, baseTop, tw.w, 2);

        // Glowing pixel windows
        var cols = Math.floor((tw.w - 8) / 8);
        var rows = Math.floor(tw.h / 12);
        for (var r = 0; r < rows; r++) {
          var wy = baseTop + 8 + r * 12;
          if (wy < SHAFT_Y || wy > SHAFT_Y + SHAFT_H) continue;
          for (var c = 0; c < cols; c++) {
            var hash = (tw.seed * 13 + r * 7 + c * 5) % 11;
            if (hash < 4) {
              ctx.fillStyle = hash === 0 ? tw.winCol : '#2E3A6B';
              ctx.fillRect(tw.x + 5 + c * 8, wy, 4, 6);
            }
          }
        }
      }

      // Red emergency tint overlay in sky during ALARM
      if (alarmFlash > 0.05) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (alarmFlash * 0.24).toFixed(3) + ')';
        ctx.fillRect(ix, iy, iw, ih);
      }

      // Passing exterior floor glass girders
      var girderSpacing = 44;
      var girderOff = ((currentFloor * girderSpacing) % girderSpacing);
      ctx.fillStyle = 'rgba(130, 155, 255, 0.14)';
      for (var gy = SHAFT_Y - girderSpacing + Math.round(girderOff); gy < SHAFT_Y + SHAFT_H; gy += girderSpacing) {
        ctx.fillRect(42, gy, 268, 4);
      }

      // Speed lines
      for (var l = 0; l < speedLines.length; l++) {
        var ln = speedLines[l];
        ctx.fillStyle = ln.color;
        ctx.globalAlpha = clamp(ln.life * 1.4, 0, 0.75);
        ctx.fillRect(Math.round(ln.x), Math.round(ln.y), 2, Math.round(ln.len));
      }
      ctx.globalAlpha = 1;
    }

    function renderShaftRailsAndCables(ctx, shakeX, shakeY) {
      // Left structural steel rail (x: 13..42)
      ctx.fillStyle = '#1B213D';
      ctx.fillRect(SHAFT_X + 3, SHAFT_Y + 3, 30, SHAFT_H - 6);
      ctx.fillStyle = '#2F3966';
      ctx.fillRect(SHAFT_X + 29, SHAFT_Y + 3, 4, SHAFT_H - 6);

      // Scrolling floor markers on left steel rail
      var pxPerFloor = 46;
      var baseFloor = Math.floor(currentFloor);
      var frac = currentFloor - baseFloor;
      var centerY = 230;
      for (var df = -3; df <= 3; df++) {
        var fNum = baseFloor + df;
        if (fNum < MIN_FLOOR || fNum > MAX_FLOOR) continue;
        // Higher floors are visually ABOVE (smaller Y)
        var fy = Math.round(centerY - (df - frac) * pxPerFloor);
        if (fy < SHAFT_Y + 14 || fy > SHAFT_Y + SHAFT_H - 14) continue;

        var isTgt = fNum === targetFloor;
        ctx.fillStyle = isTgt ? '#FFE600' : '#4E5B94';
        ctx.fillRect(SHAFT_X + 6, fy - 1, 24, 2);
        drawText(ctx, padFloor(fNum), SHAFT_X + 18, fy - 9, 8, isTgt ? '#FFE600' : '#8C98CC', 'center', '#070812');
      }

      // Counterweight sliding in opposite direction behind cabin
      var cwPct = clamp((currentFloor - MIN_FLOOR) / (MAX_FLOOR - MIN_FLOOR), 0, 1);
      var cwY = Math.round(SHAFT_Y + 26 + cwPct * (SHAFT_H - 86));
      ctx.fillStyle = '#252C4F';
      ctx.fillRect(284, cwY, 20, 44);
      ctx.fillStyle = '#3D487A';
      ctx.fillRect(286, cwY + 4, 16, 8);
      ctx.fillRect(286, cwY + 18, 16, 8);
      ctx.fillRect(286, cwY + 32, 16, 8);

      // Twin steel elevator cables from shaft ceiling to cabin roof
      var roofY = 122 + shakeY;
      var leftCableX = 148 + shakeX;
      var rightCableX = 212 + shakeX;

      // Right cable (always intact, vibrates during alarm)
      ctx.fillStyle = '#8A98CC';
      ctx.fillRect(Math.round(rightCableX) - 2, SHAFT_Y + 3, 4, Math.max(0, roofY - SHAFT_Y));
      ctx.fillStyle = '#D2DCFF';
      ctx.fillRect(Math.round(rightCableX) - 1, SHAFT_Y + 3, 1, Math.max(0, roofY - SHAFT_Y));

      // Left cable (snaps & whips with sparks during CABLE alarm!)
      if (phase === 'ALARM' && alarmKind === 'CABLE') {
        var whip = Math.round(Math.sin(cableWhipPhase) * 14);
        ctx.strokeStyle = '#FF3366';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(leftCableX, SHAFT_Y + 3);
        ctx.lineTo(leftCableX + whip, SHAFT_Y + 26);
        ctx.stroke();

        ctx.strokeStyle = '#FFE600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(leftCableX, roofY);
        ctx.lineTo(leftCableX - whip * 0.7, roofY - 14);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#8A98CC';
        ctx.fillRect(Math.round(leftCableX) - 2, SHAFT_Y + 3, 4, Math.max(0, roofY - SHAFT_Y));
        ctx.fillStyle = '#D2DCFF';
        ctx.fillRect(Math.round(leftCableX) - 1, SHAFT_Y + 3, 1, Math.max(0, roofY - SHAFT_Y));
      }

      // Right vertical 1..30 Floor Mini-Map Gauge (x: 310..347)
      var gx = 310;
      var gy = SHAFT_Y + 3;
      var gw = 37;
      var gh = SHAFT_H - 6;
      ctx.fillStyle = '#12162E';
      ctx.fillRect(gx, gy, gw, gh);
      ctx.fillStyle = '#2F3966';
      ctx.fillRect(gx, gy, 3, gh);

      drawText(ctx, '30', gx + 20, gy + 12, 7, '#8C98CC', 'center', '#070812');
      drawText(ctx, '01', gx + 20, gy + gh - 12, 7, '#8C98CC', 'center', '#070812');

      var trackX = gx + 16;
      var trackTop = gy + 24;
      var trackH = gh - 48;
      ctx.fillStyle = '#090B16';
      ctx.fillRect(trackX, trackTop, 8, trackH);

      // Tick marks every 5 floors
      ctx.fillStyle = '#364173';
      for (var fl = 5; fl <= 25; fl += 5) {
        var tp = 1 - (fl - MIN_FLOOR) / (MAX_FLOOR - MIN_FLOOR);
        var ty = Math.round(trackTop + tp * trackH);
        ctx.fillRect(trackX - 4, ty, 16, 2);
      }

      // Target floor pulsing yellow marker
      var tgtPct = 1 - (targetFloor - MIN_FLOOR) / (MAX_FLOOR - MIN_FLOOR);
      var tgtY = Math.round(trackTop + tgtPct * trackH);
      var tgtPulse = 0.5 + 0.5 * Math.sin(animTime * 10);
      ctx.fillStyle = phase === 'DOOR_OPEN' ? '#00FF9D' : (tgtPulse > 0.3 ? '#FFE600' : '#B8A200');
      ctx.fillRect(trackX - 6, tgtY - 4, 20, 8);
      ctx.fillStyle = '#090B16';
      ctx.fillRect(trackX - 2, tgtY - 2, 12, 4);

      // Live elevator marker
      var curPct = 1 - (currentFloor - MIN_FLOOR) / (MAX_FLOOR - MIN_FLOOR);
      var curY = Math.round(trackTop + curPct * trackH);
      var curCol = phase === 'ALARM' ? '#FF3366' : (phase === 'DOOR_OPEN' ? '#00FF9D' : '#00F0FF');
      ctx.fillStyle = curCol;
      ctx.fillRect(trackX - 5, curY - 5, 18, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(trackX, curY - 2, 8, 4);
    }

    function renderElevatorCabin(ctx, shakeX, shakeY) {
      var cabX = Math.round(64 + shakeX);
      var cabY = Math.round(122 + shakeY);
      var cabW = 232;
      var cabH = 216;

      // Top pulley mount & roof warning beacons
      ctx.fillStyle = '#2B3560';
      ctx.fillRect(cabX + 70, cabY - 10, 92, 10);
      ctx.fillStyle = '#4B5A99';
      ctx.fillRect(cabX + 78, cabY - 8, 76, 6);

      // Left & right roof beacon domes
      var leftBeaconCol = phase === 'ALARM'
        ? (alarmFlash > 0.5 ? '#FF3366' : '#5E1128')
        : (phase === 'DOOR_OPEN' ? '#00FF9D' : '#263059');
      var rightBeaconCol = phase === 'ALARM'
        ? (alarmFlash <= 0.5 ? '#FF3366' : '#5E1128')
        : (phase === 'DOOR_OPEN' ? '#00FF9D' : '#263059');

      ctx.fillStyle = '#0D1022';
      ctx.fillRect(cabX + 12, cabY - 12, 22, 12);
      ctx.fillStyle = leftBeaconCol;
      ctx.fillRect(cabX + 15, cabY - 9, 16, 9);

      ctx.fillStyle = '#0D1022';
      ctx.fillRect(cabX + cabW - 34, cabY - 12, 22, 12);
      ctx.fillStyle = rightBeaconCol;
      ctx.fillRect(cabX + cabW - 31, cabY - 9, 16, 9);

      // Emergency Side Brake Clamps
      var clampCol = brakeClampFlash > 0 ? '#FFE600' : (brakeLeverPull > 0.35 ? '#00FF9D' : '#3E4878');
      ctx.fillStyle = clampCol;
      ctx.fillRect(cabX - 8, cabY + 114, 8, 28);
      ctx.fillRect(cabX + cabW, cabY + 114, 8, 28);

      // Outer Cabin Frame
      var frameBorder = phase === 'DOOR_OPEN'
        ? '#00FF9D'
        : (phase === 'ALARM' ? (alarmFlash > 0.5 ? '#FF3366' : '#FFE600') : '#5C6EB5');
      drawBox(ctx, cabX, cabY, cabW, cabH, '#161B36', frameBorder, '#070812');

      // Overhead Cabin LED Floor Marquee
      var marqX = cabX + 12;
      var marqY = cabY + 8;
      var marqW = cabW - 24;
      var marqH = 34;
      ctx.fillStyle = '#080A14';
      ctx.fillRect(marqX, marqY, marqW, marqH);
      ctx.strokeStyle = frameBorder;
      ctx.lineWidth = 2;
      ctx.strokeRect(marqX + 1, marqY + 1, marqW - 2, marqH - 2);

      var dirChar = direction > 0 ? '▲' : '▼';
      var marqTxt = phase === 'ALARM'
        ? (alarmKind === 'CABLE' ? '!! HALAT KOPTU !!' : '!! AŞIRI YÜK !!')
        : (phase === 'DOOR_OPEN'
          ? ('KAT ' + padFloor(currentFloor) + ' • İN!')
          : (dirChar + ' KAT ' + padFloor(currentFloor) + '  →  ' + padFloor(targetFloor)));
      var marqCol = phase === 'ALARM'
        ? (alarmFlash > 0.5 ? '#FF3366' : '#FFE600')
        : (phase === 'DOOR_OPEN' ? '#00FF9D' : '#00F0FF');
      drawText(ctx, marqTxt, cabX + cabW * 0.5, marqY + 17, 11, marqCol, 'center', '#05060D');

      // Interior Glass Doorway Area
      var intX = cabX + 12;
      var intY = cabY + 48;
      var intW = cabW - 24;
      var intH = cabH - 60;

      // Interior background (glows bright emerald corridor when doors open!)
      if (doorOpen > 0.05) {
        ctx.fillStyle = '#0B3A2C';
        ctx.fillRect(intX, intY, intW, intH);
        // Neon lobby doorway arch & exit arrows
        ctx.fillStyle = '#00FF9D';
        ctx.globalAlpha = 0.22 * doorOpen;
        ctx.fillRect(intX + 12, intY + 8, intW - 24, intH - 16);
        ctx.globalAlpha = 1;
        // Glowing emerald floor mat
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(intX + 8, intY + intH - 14, intW - 16, 10);
      } else {
        ctx.fillStyle = '#11162E';
        ctx.fillRect(intX, intY, intW, intH);
      }

      // Cabin interior rear glass window panes & chrome handrail
      ctx.fillStyle = 'rgba(0, 240, 255, 0.07)';
      ctx.fillRect(intX + 6, intY + 6, intW - 12, intH - 42);
      ctx.fillStyle = '#3C477A';
      ctx.fillRect(intX + 6, intY + intH - 44, intW - 12, 4);
      // Cabin metal floor
      ctx.fillStyle = '#252E54';
      ctx.fillRect(intX, intY + intH - 18, intW, 18);
      ctx.fillStyle = '#3D4B82';
      ctx.fillRect(intX, intY + intH - 18, intW, 3);

      // Draw all 4 player avatars inside the cabin
      var count = Math.min(4, players.length);
      var spacing = (intW - 12) / Math.max(1, count);
      for (var i = 0; i < count; i++) {
        var p = players[i];
        var st = playerState[p.id];
        var rec = eventReacted[p.id];
        var avSize = 30;
        var baseX = Math.round(intX + 6 + spacing * (i + 0.5) - avSize * 0.5);
        var bob = 0;
        if (st && st.jumpTimer > 0) {
          bob = -Math.round(Math.sin((st.jumpTimer / 0.42) * Math.PI) * 16);
        } else if (phase === 'TRAVEL') {
          bob = Math.round(Math.sin(animTime * 11 + i * 1.4) * 1.6);
        } else if (phase === 'ALARM') {
          bob = Math.round(Math.sin(animTime * 34 + i * 2.1) * 3.0);
        }
        var baseY = Math.round(intY + intH - 16 - avSize + bob);

        // Floor shadow under avatar
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(baseX + 4, intY + intH - 14, avSize - 8, 4);

        // Highlight halo for local player or successful reaction
        if (rec && rec.ok) {
          ctx.fillStyle = 'rgba(0, 255, 157, 0.25)';
          ctx.fillRect(baseX - 3, baseY - 3, avSize + 6, avSize + 6);
        } else if (p.id === localId) {
          ctx.strokeStyle = '#FFE600';
          ctx.lineWidth = 2;
          ctx.strokeRect(baseX - 2, baseY - 2, avSize + 4, avSize + 4);
        }

        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, baseX, baseY, avSize);
        } else {
          ctx.fillStyle = p.color || FALLBACK_COLORS[i % 4];
          ctx.fillRect(baseX, baseY, avSize, avSize);
        }

        // Mini badge over player head inside cabin
        if (st && st.badgeTimer > 0 && st.badgeText) {
          drawText(ctx, st.badgeText, baseX + avSize * 0.5, baseY - 12, 8, st.badgeColor, 'center', '#070812');
        } else if (p.id === localId) {
          drawText(ctx, 'SEN', baseX + avSize * 0.5, baseY - 10, 7, '#FFE600', 'center', '#070812');
        }
      }

      // Sliding Glass-and-Steel Elevator Doors (open symmetrically left & right)
      var halfW = Math.floor(intW * 0.5);
      var slidePx = Math.round(doorOpen * (halfW - 14));
      var visibleDoorW = Math.max(12, halfW - slidePx);

      // Left door panel
      renderDoorLeaf(ctx, intX, intY, visibleDoorW, intH, true);
      // Right door panel
      renderDoorLeaf(ctx, intX + intW - visibleDoorW, intY, visibleDoorW, intH, false);

      // Big centered visual cue inside doorway when DOOR_OPEN or ALARM
      if (phase === 'DOOR_OPEN') {
        var pulse = 0.65 + 0.35 * Math.sin(animTime * 16);
        ctx.save();
        ctx.globalAlpha = pulse;
        drawText(ctx, '▼ İN! ▼', cabX + cabW * 0.5, intY + 34, 18, '#00FF9D', 'center', '#070812');
        ctx.restore();
      } else if (phase === 'ALARM') {
        var aPulse = 0.6 + 0.4 * Math.sin(animTime * 22);
        ctx.save();
        ctx.globalAlpha = aPulse;
        drawText(ctx, '! FREN ÇEK !', cabX + cabW * 0.5, intY + 34, 15, '#FF3366', 'center', '#070812');
        ctx.restore();
      }
    }

    function renderDoorLeaf(ctx, x, y, w, h, isLeft) {
      // Metallic door frame
      ctx.fillStyle = 'rgba(46, 58, 102, 0.78)';
      ctx.fillRect(x, y, w, h);

      // Semi-transparent glass pane inside door leaf
      if (w > 18) {
        ctx.fillStyle = 'rgba(130, 210, 255, 0.16)';
        ctx.fillRect(x + 5, y + 8, w - 10, h - 16);
        // Diagonal glass specular reflection stripe
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(x + 9, y + 16, Math.min(8, w - 18), 26);
      }

      // Inner seam metallic edge
      var edgeX = isLeft ? (x + w - 4) : x;
      ctx.fillStyle = phase === 'DOOR_OPEN' ? '#00FF9D' : '#7D8FD4';
      ctx.fillRect(edgeX, y, 4, h);
    }

    function renderEventProgressBar(ctx) {
      var barX = SHAFT_X + 46;
      var barY = SHAFT_Y + SHAFT_H - 20;
      var barW = 258;
      var barH = 12;

      ctx.fillStyle = '#090B16';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#323B6B';
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, barY, barW, barH);

      var pct = 0;
      var col = '#00F0FF';
      if (phase === 'DOOR_OPEN' && phaseDuration > 0) {
        pct = clamp(phaseTimer / phaseDuration, 0, 1);
        col = pct < 0.3 ? '#FFE600' : '#00FF9D';
      } else if (phase === 'ALARM' && phaseDuration > 0) {
        pct = clamp(phaseTimer / phaseDuration, 0, 1);
        col = pct < 0.35 ? '#FFE600' : '#FF3366';
      } else if (phase === 'TRAVEL') {
        var dist = Math.abs(targetFloor - currentFloor);
        pct = clamp(1 - dist / 12, 0.08, 1);
        col = '#00F0FF';
      } else {
        pct = 1;
        col = resolveColor;
      }

      var fillW = Math.max(0, Math.round((barW - 4) * pct));
      ctx.fillStyle = col;
      ctx.fillRect(barX + 2, barY + 2, fillW, barH - 4);
    }

    function renderShaftViewport(ctx) {
      var frameCol = phase === 'ALARM'
        ? (alarmFlash > 0.5 ? '#FF3366' : '#FFE600')
        : (phase === 'DOOR_OPEN' ? '#00FF9D' : '#3E4782');
      drawBox(ctx, SHAFT_X, SHAFT_Y, SHAFT_W, SHAFT_H, '#0B0D1E', frameCol, '#070812');

      ctx.save();
      ctx.beginPath();
      ctx.rect(SHAFT_X + 3, SHAFT_Y + 3, SHAFT_W - 6, SHAFT_H - 6);
      ctx.clip();

      var shakeAmp = cabinShake * (phase === 'ALARM' ? 5.5 : 3.0);
      var shakeX = shakeAmp > 0.1 ? Math.round((Math.sin(animTime * 68) * shakeAmp)) : 0;
      var shakeY = shakeAmp > 0.1 ? Math.round((Math.cos(animTime * 54) * shakeAmp * 0.65)) : 0;

      renderSkyscraperParallax(ctx);
      renderShaftRailsAndCables(ctx, shakeX, shakeY);
      renderElevatorCabin(ctx, shakeX, shakeY);

      // Sparks inside shaft
      for (var i = 0; i < sparks.length; i++) {
        var sp = sparks[i];
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      // Floating callouts inside shaft
      for (var c = 0; c < callouts.length; c++) {
        var co = callouts[c];
        ctx.globalAlpha = clamp(co.life / co.maxLife, 0, 1);
        drawText(ctx, co.text, clamp(co.x, 66, 290), clamp(co.y, SHAFT_Y + 18, SHAFT_Y + SHAFT_H - 28), 11, co.color, 'center', '#070812');
      }
      ctx.globalAlpha = 1;

      renderEventProgressBar(ctx);
      ctx.restore();
    }

    function renderControlDeck(ctx) {
      // --- LEFT BUTTON: 'İN!' (Door Exit) ---
      var exitActive = phase === 'DOOR_OPEN' && !eventReacted[localId];
      var exitDone = phase === 'DOOR_OPEN' && Boolean(eventReacted[localId]);
      var exitDy = exitBtnPress > 0 ? 4 : 0;
      var exitPulse = exitActive ? (0.5 + 0.5 * Math.sin(animTime * 16)) : 0;

      var exitFill = exitActive
        ? (exitPulse > 0.4 ? '#0E5E43' : '#0A4733')
        : (exitDone ? '#103B2D' : '#13242A');
      var exitBorder = exitBtnFlash > 0
        ? exitBtnFlashCol
        : (exitActive ? '#00FF9D' : (exitDone ? '#00AA6D' : '#2C6E58'));

      drawBox(ctx, EXIT_BTN_X, BTN_Y + exitDy, BTN_W, BTN_H - exitDy, exitFill, exitBorder, '#060810');

      // Top highlight bar
      ctx.fillStyle = exitActive ? '#00FF9D' : '#235949';
      ctx.fillRect(EXIT_BTN_X + 8, BTN_Y + exitDy + 7, BTN_W - 16, 4);

      // Pixel open-door icon
      var icX = EXIT_BTN_X + BTN_W * 0.5;
      var icY = BTN_Y + exitDy + 26;
      ctx.fillStyle = '#090D18';
      ctx.fillRect(icX - 24, icY - 12, 48, 26);
      ctx.fillStyle = exitActive ? '#00FF9D' : '#2D755E';
      ctx.fillRect(icX - 22, icY - 10, 12, 22);
      ctx.fillRect(icX + 10, icY - 10, 12, 22);
      // Center green exit arrow
      ctx.fillStyle = exitActive ? '#FFE600' : '#7AC7AE';
      ctx.fillRect(icX - 3, icY - 6, 6, 10);
      ctx.fillRect(icX - 7, icY + 2, 14, 4);
      ctx.fillRect(icX - 3, icY + 6, 6, 3);

      drawText(ctx, exitDone ? 'İNDİN!' : 'İN!', icX, BTN_Y + exitDy + 64, 22, exitActive ? '#00FF9D' : '#D8FFF0', 'center', '#070812');
      drawText(ctx, 'HEDEF KATTA BAS', icX, BTN_Y + exitDy + 90, 9, exitActive ? '#FFE600' : '#8AC4B2', 'center', '#070812');
      drawText(ctx, '+24 HIZ | -12 HATA', icX, BTN_Y + exitDy + 106, 8, '#95B5AC', 'center', '#070812');

      // --- RIGHT BUTTON: 'ACİL FREN!' (Emergency Brake Lever) ---
      var brakeActive = phase === 'ALARM' && !eventReacted[localId];
      var brakeDone = phase === 'ALARM' && Boolean(eventReacted[localId]);
      var brakeDy = brakeBtnPress > 0 ? 4 : 0;
      var brakePulse = brakeActive ? (0.5 + 0.5 * Math.sin(animTime * 20)) : 0;

      var brakeFill = brakeActive
        ? (brakePulse > 0.4 ? '#6B132C' : '#4C0D20')
        : (brakeDone ? '#1A3B2E' : '#261422');
      var brakeBorder = brakeBtnFlash > 0
        ? brakeBtnFlashCol
        : (brakeActive ? (brakePulse > 0.5 ? '#FF3366' : '#FFE600') : (brakeDone ? '#00FF9D' : '#7A2942'));

      drawBox(ctx, BRAKE_BTN_X, BTN_Y + brakeDy, BTN_W, BTN_H - brakeDy, brakeFill, brakeBorder, '#060810');

      // Yellow-black hazard stripe header inside brake button
      var stX = BRAKE_BTN_X + 8;
      var stY = BTN_Y + brakeDy + 7;
      var stW = BTN_W - 16;
      for (var hs = 0; hs < stW; hs += 12) {
        ctx.fillStyle = (Math.floor(hs / 12) % 2 === 0) ? (brakeActive ? '#FFE600' : '#8A7616') : '#0D0E1A';
        ctx.fillRect(stX + hs, stY, Math.min(12, stW - hs), 5);
      }

      // Pixel emergency brake lever icon
      var brX = BRAKE_BTN_X + BTN_W * 0.5;
      var brY = BTN_Y + brakeDy + 28;
      ctx.fillStyle = '#090D18';
      ctx.fillRect(brX - 24, brY - 12, 48, 26);
      // Lever slot
      ctx.fillStyle = '#2B1B28';
      ctx.fillRect(brX - 4, brY - 8, 8, 18);
      // Lever handle position (slides down when pulled!)
      var handleY = brY - 7 + Math.round(brakeLeverPull * 11);
      ctx.fillStyle = brakeActive ? '#FF3366' : (brakeDone ? '#00FF9D' : '#C9385C');
      ctx.fillRect(brX - 18, handleY, 36, 9);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(brX - 12, handleY + 2, 24, 3);

      drawText(ctx, brakeDone ? 'KURTARDIN!' : 'ACİL FREN!', brX, BTN_Y + brakeDy + 64, brakeDone ? 14 : 16, brakeActive ? '#FFE600' : (brakeDone ? '#00FF9D' : '#FF8DA8'), 'center', '#070812');
      drawText(ctx, 'ALARMDA ÇEK!', brX, BTN_Y + brakeDy + 90, 9, brakeActive ? '#FFFFFF' : '#C98A9D', 'center', '#070812');
      drawText(ctx, '+20 KURTAR | -10 GEÇ', brX, BTN_Y + brakeDy + 106, 8, '#B88A98', 'center', '#070812');
    }

    function renderScoreboardCards(ctx) {
      var count = Math.min(4, players.length);
      for (var i = 0; i < count; i++) {
        var p = players[i];
        var st = playerState[p.id];
        var rec = eventReacted[p.id];
        var cx = CARD_START_X + i * CARD_STEP_X;
        var cy = CARD_Y;
        var isLocal = p.id === localId;
        var flashing = st && st.flashTimer > 0;

        var fillCol = isLocal ? '#1D2142' : '#141730';
        var borderCol = flashing
          ? st.flashColor
          : (isLocal ? '#FFE600' : (p.color || FALLBACK_COLORS[i % 4]));

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, '#070812');

        // Top mini status badge (y = 528, 14px from top 514 >= 12px)
        var badgeTxt = isLocal ? 'SEN' : (p.isBot ? 'BOT' : 'OYUNCU');
        var badgeBg = isLocal ? '#3D3510' : '#1C2245';
        var badgeFg = isLocal ? '#FFE600' : '#9EB0E8';

        if (st && st.badgeTimer > 0 && st.badgeText) {
          badgeTxt = st.badgeText.slice(0, 8);
          badgeBg = '#0C0F22';
          badgeFg = st.badgeColor;
        } else if (rec && rec.ok) {
          badgeTxt = rec.label.slice(0, 8);
          badgeBg = '#0C3B2B';
          badgeFg = '#00FF9D';
        }

        ctx.fillStyle = badgeBg;
        ctx.fillRect(cx + 6, cy + 7, CARD_W - 12, 14);
        drawText(ctx, badgeTxt, cx + CARD_W * 0.5, cy + 14, 8, badgeFg, 'center', '#070812');

        // Avatar 32x32 centered (y = 539..571)
        var avX = cx + Math.floor((CARD_W - 32) * 0.5);
        var avY = cy + 25;
        ctx.fillStyle = '#0A0C18';
        ctx.fillRect(avX - 2, avY - 2, 36, 36);
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, 32);
        } else {
          ctx.fillStyle = p.color || FALLBACK_COLORS[i % 4];
          ctx.fillRect(avX, avY, 32, 32);
        }

        // Player Name truncated to 7 chars (y = 585)
        var shortName = String(p.name || 'Oyuncu').slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W * 0.5, cy + 71, 9, isLocal ? '#FFE600' : '#F4F6FF', 'center', '#070812');

        // Live Score (y = 605, 21px from bottom 626 >= 12px)
        var scVal = typeof p.score === 'number' ? p.score : 0;
        var scoreCol = flashing ? st.flashColor : '#00FF9D';
        var scoreStr = (flashing && st.flashDelta) ? (String(scVal) + ' ' + st.flashDelta) : String(scVal);
        drawText(ctx, scoreStr, cx + CARD_W * 0.5, cy + 91, flashing ? 10 : 14, scoreCol, 'center', '#070812');
      }
    }

    // Initialize visual state immediately so render(ctx) is spotless even before start()
    initPlayerStates();

    return {
      start: function () {
        started = true;
        destroyed = false;
        elapsed = 0;
        timeLeftVal = duration;
        phase = 'TRAVEL';
        currentFloor = 26.0;
        targetFloor = 19;
        direction = -1;
        travelSpeed = 4.6;
        phaseTimer = 0;
        phaseDuration = 1.0;
        eventSeq = 0;
        alarmCooldown = 2.8;
        tripsSinceAlarm = 0;
        doorOpen = 0;
        brakeLeverPull = 0;
        brakeClampFlash = 0;
        cabinShake = 0;
        alarmFlash = 0;
        sparks = [];
        callouts = [];
        speedLines = [];
        initPlayerStates();
        resetEventReactions();

        if (isHost) {
          pickNextTargetFloor();
          broadcastSync();
        }
      },

      update: function (dt, timeLeft) {
        if (destroyed) return;
        var step = clamp(dt || 0.016, 0.001, 0.05);
        animTime += step;
        updateVisualTimers(step);

        if (!started) return;

        elapsed += step;
        timeLeftVal = typeof timeLeft === 'number' ? timeLeft : Math.max(0, duration - elapsed);

        if (isHost) {
          alarmCooldown = Math.max(0, alarmCooldown - step);
          updateBots(step);

          if (phase === 'TRAVEL') {
            var prevDist = targetFloor - currentFloor;
            // Subtle ease-in near target floor so arrivals feel crisp
            var slowFactor = Math.abs(prevDist) < 0.7 ? 0.65 : 1.0;
            currentFloor += direction * travelSpeed * slowFactor * step;
            currentFloor = clamp(currentFloor, MIN_FLOOR, MAX_FLOOR);

            // Subtle floor pass tick
            var passed = Math.round(currentFloor);
            if (passed !== lastPassedFloor) {
              lastPassedFloor = passed;
              if (api && api.sfx && api.sfx.tick) api.sfx.tick();
            }

            // Check random Cable Snap / Overload Alarm interruption mid-travel
            var remDist = Math.abs(targetFloor - currentFloor);
            if (
              alarmCooldown <= 0 &&
              remDist >= 1.9 &&
              timeLeftVal > 3.0 &&
              (tripsSinceAlarm >= 2 || rng() < step * 0.55)
            ) {
              enterAlarm();
            } else {
              // Check arrival at targetFloor
              var reached = (direction > 0 && currentFloor >= targetFloor) ||
                (direction < 0 && currentFloor <= targetFloor) ||
                remDist <= 0.06;
              if (reached) {
                enterDoorOpen();
              }
            }
          } else if (phase === 'DOOR_OPEN') {
            phaseTimer -= step;
            if (phaseTimer <= 0) {
              finishDoorEvent();
            }
          } else if (phase === 'ALARM') {
            phaseTimer -= step;
            // During CABLE snap, cabin slips slightly downward until someone brakes!
            if (alarmKind === 'CABLE' && eventHitOrder.length === 0) {
              currentFloor = clamp(currentFloor - 2.2 * step, MIN_FLOOR, MAX_FLOOR);
            }
            if (rng() < step * 16) {
              spawnSparks(148 + rng() * 64, 120, '#FFE600', 2, 110);
            }
            if (phaseTimer <= 0) {
              finishAlarmEvent();
            }
          } else if (phase === 'RESOLVE') {
            phaseTimer -= step;
            if (phaseTimer <= 0) {
              resumeTravelAfterResolve();
            }
          }

          syncAccum += step;
          if (syncAccum >= 0.075) {
            syncAccum = 0;
            broadcastSync();
          }
        } else {
          // Client-side smooth prediction between host sync packets
          if (phase === 'TRAVEL') {
            currentFloor = clamp(currentFloor + direction * travelSpeed * step, MIN_FLOOR, MAX_FLOOR);
          } else if (phase === 'DOOR_OPEN' || phase === 'ALARM' || phase === 'RESOLVE') {
            phaseTimer = Math.max(0, phaseTimer - step);
            if (phase === 'ALARM' && rng() < step * 12) {
              spawnSparks(148 + rng() * 64, 120, '#FFE600', 2, 100);
            }
          }
        }
      },

      render: function (ctx) {
        if (!ctx) return;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 1. Top status / phase banner (y: 10..68)
        renderTopBanner(ctx);

        // 2. Skyscraper Glass Shaft & Cabin (y: 74..372)
        renderShaftViewport(ctx);

        // 3. Dual Mobile Arcade Control Deck (y: 380..504)
        renderControlDeck(ctx);

        // 4. Bottom 4-player live scoreboard cards (y: 514..626)
        renderScoreboardCards(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (!started || destroyed) return;
        var pid = playerId || localId;

        if (pointInRect(x, y, EXIT_BTN_X - 4, BTN_Y - 6, BTN_W + 8, BTN_H + 10)) {
          triggerLocalOrRemote('exit', pid);
        } else if (pointInRect(x, y, BRAKE_BTN_X - 4, BTN_Y - 6, BTN_W + 8, BTN_H + 10)) {
          triggerLocalOrRemote('brake', pid);
        }
      },

      onPointerMove: function (x, y, playerId) {
        void x;
        void y;
        void playerId;
      },

      onPointerUp: function (x, y, playerId) {
        void x;
        void y;
        void playerId;
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !started || !action) return;
        if (action.type === 'exit' || action.type === 'brake') {
          processAction(playerId, action.type);
        }
      },

      onPrivateData: function (payload) {
        void payload;
      },

      onPublicData: function (payload) {
        if (isHost || !payload) return;

        if (payload.ev === 'phase') {
          phase = payload.phase;
          eventSeq = payload.seq || eventSeq;
          currentFloor = typeof payload.floor === 'number' ? payload.floor : currentFloor;
          targetFloor = typeof payload.target === 'number' ? payload.target : targetFloor;
          direction = typeof payload.dir === 'number' ? payload.dir : direction;
          phaseDuration = typeof payload.dur === 'number' ? payload.dur : 1.0;
          phaseTimer = phaseDuration;
          resetEventReactions();

          if (phase === 'DOOR_OPEN') {
            if (api && api.sfx && api.sfx.good) api.sfx.good();
            spawnSparks(180, 232, '#00FF9D', 10, 115);
            addCallout(180, 196, 'KAT ' + padFloor(targetFloor) + ' KAPI AÇIK!', '#00FF9D');
          } else if (phase === 'ALARM') {
            alarmKind = payload.kind || 'CABLE';
            alarmFlash = 1.0;
            cabinShake = 1.0;
            if (api && api.sfx && api.sfx.bad) api.sfx.bad();
            if (api && api.shake) api.shake(7);
            spawnSparks(152, 118, '#FF3366', 12, 140);
            addCallout(180, 184, alarmKind === 'CABLE' ? 'HALAT KOPTU!' : 'AŞIRI YÜK!', '#FF3366');
          }
          return;
        }

        if (payload.ev === 'resolve') {
          phase = 'RESOLVE';
          phaseDuration = RESOLVE_SEC;
          phaseTimer = RESOLVE_SEC;
          resolveKind = payload.kind || 'DOOR';
          resolveText = payload.text || '';
          resolveColor = payload.color || '#00FF9D';
          if (Array.isArray(payload.missed)) {
            for (var m = 0; m < payload.missed.length; m++) {
              var mpid = payload.missed[m];
              setPlayerFeedback(mpid, SCORE_BRAKE_MISS, 'GEÇ -10', '#FF3366', false);
              if (mpid === localId) {
                if (api && api.sfx && api.sfx.bad) api.sfx.bad();
                if (api && api.shake) api.shake(7);
              }
            }
          }
          return;
        }

        if (payload.ev === 'travel') {
          phase = 'TRAVEL';
          currentFloor = typeof payload.floor === 'number' ? payload.floor : currentFloor;
          targetFloor = typeof payload.target === 'number' ? payload.target : targetFloor;
          direction = typeof payload.dir === 'number' ? payload.dir : direction;
          travelSpeed = typeof payload.spd === 'number' ? payload.spd : travelSpeed;
          return;
        }

        if (payload.ev === 'act') {
          var pid = payload.pid;
          var idx = getPlayerIndex(pid);
          var pos = getAvatarCabinPos(idx);
          if (payload.kind === 'exit_ok') {
            var rnk = payload.rank || 0;
            eventReacted[pid] = { ok: true, rank: rnk, points: payload.pts, label: '#' + (rnk + 1) + ' İN!', color: '#00FF9D' };
            setPlayerFeedback(pid, payload.pts, '#' + (rnk + 1) + ' İN!', '#00FF9D', true);
            spawnSparks(pos.x, pos.y - 10, '#00FF9D', 8, 100);
            addCallout(pos.x, pos.y - 28, '+' + payload.pts, rnk === 0 ? '#FFE600' : '#00FF9D');
            if (pid === localId) {
              exitBtnFlash = 0.35;
              exitBtnFlashCol = '#00FF9D';
              if (api && api.sfx && api.sfx.good) api.sfx.good();
            }
          } else if (payload.kind === 'exit_bad') {
            setPlayerFeedback(pid, payload.pts, 'YANLIŞ!', '#FF3366', false);
            addCallout(pos.x, pos.y - 24, '-12 YANLIŞ!', '#FF3366');
            if (pid === localId) {
              exitBtnFlash = 0.35;
              exitBtnFlashCol = '#FF3366';
              if (api && api.sfx && api.sfx.bad) api.sfx.bad();
              if (api && api.shake) api.shake(5);
            }
          } else if (payload.kind === 'brake_ok') {
            eventReacted[pid] = { ok: true, rank: payload.rank || 0, points: payload.pts, label: 'FREN!', color: '#00FF9D' };
            brakeLeverPull = 1.0;
            brakeClampFlash = 0.5;
            setPlayerFeedback(pid, payload.pts, 'FREN!', '#00FF9D', true);
            addCallout(pos.x, pos.y - 28, '+20 FREN!', '#00FF9D');
            if (pid === localId) {
              brakeBtnFlash = 0.35;
              brakeBtnFlashCol = '#00FF9D';
              if (api && api.sfx && api.sfx.combo) api.sfx.combo();
            }
          } else if (payload.kind === 'brake_bad') {
            setPlayerFeedback(pid, payload.pts, 'BOŞ FREN', '#FF9933', false);
            addCallout(pos.x, pos.y - 24, '-8 BOŞA!', '#FF9933');
            if (pid === localId) {
              brakeBtnFlash = 0.35;
              brakeBtnFlashCol = '#FF3366';
              if (api && api.sfx && api.sfx.bad) api.sfx.bad();
            }
          }
          return;
        }

        if (payload.ev === 'sync') {
          phase = payload.ph || phase;
          if (typeof payload.fl === 'number') {
            currentFloor = lerp(currentFloor, payload.fl, 0.55);
          }
          if (typeof payload.tf === 'number') targetFloor = payload.tf;
          if (typeof payload.dr === 'number') direction = payload.dr;
          if (typeof payload.pt === 'number') phaseTimer = payload.pt;
          if (typeof payload.pd === 'number') phaseDuration = payload.pd;
          if (payload.ak) alarmKind = payload.ak;
        }
      },

      onKeyDown: function (key) {
        if (!started || destroyed || !key) return;
        if (key === 'ArrowLeft' || key === 'a' || key === 'A' || key === ' ' || key === '1') {
          triggerLocalOrRemote('exit', localId);
        } else if (key === 'ArrowRight' || key === 'd' || key === 'D' || key === 'Shift' || key === '2') {
          triggerLocalOrRemote('brake', localId);
        }
      },

      onKeyUp: function (key) {
        void key;
      },

      destroy: function () {
        destroyed = true;
        started = false;
      }
    };
  }

  if (typeof window !== 'undefined' && window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: GAME_ID,
      number: GAME_NUMBER,
      title: GAME_TITLE,
      genre: GAME_GENRE,
      category: GAME_CATEGORY,
      duration: GAME_DURATION,
      turnBased: false,
      totalRounds: 0,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
