/* Lemon Interactive - Social Box
 * Mini-Game #38: Şefin Siparişi! (Burgerci - 5sn Mikro-Görev Mutfak Komedisi)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'sefin-siparisi';
  var GAME_NUMBER = '38';
  var GAME_TITLE = 'Şefin Siparişi!';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = '5sn turlarda malzeme doğra, tava salla, sos sık, zile bas!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var ROUND_COUNT = 9;
  var ROUND_SECONDS = 5.0;

  var BASE_POINTS = 18;
  var MAX_SPEED_BONUS = 8;
  var COMBO_BONUS = 5;

  // 4 rotating burger-kitchen micro-tasks
  var TASK_CHOP = 0;  // 1) DOĞRA: Slice tomato/lettuce 3 times across guide lines
  var TASK_PAN = 1;   // 2) TAVA SALLA: Shake pan left-right rapidly (or 5 rapid taps)
  var TASK_SAUCE = 2; // 3) SOS SIK: Hold ketchup/mustard until target ring fills, release in green zone
  var TASK_BELL = 3;  // 4) ZİLE BAS: Wait for green light, tap service bell immediately

  var TASK_META = [
    {
      id: TASK_CHOP,
      shortName: 'DOĞRA',
      title: '1) DOĞRA!',
      instruction: 'ÇİZGİ ÜSTÜNDEN 3 KEZ SÜRÜKLE!',
      accent: '#FF3366',
      winText: 'ŞEF GİBİ DOĞRADIN!',
      failText: 'SÜRE BİTTİ!'
    },
    {
      id: TASK_PAN,
      shortName: 'TAVA',
      title: '2) TAVA SALLA!',
      instruction: 'SAĞA-SOLA SALLA VEYA 5x DOKUN!',
      accent: '#FF9933',
      winText: 'KÖFTE NEFİS PİŞTİ!',
      failText: 'KÖFTE ÇİĞ KALDI!'
    },
    {
      id: TASK_SAUCE,
      shortName: 'SOS',
      title: '3) SOS SIK!',
      instruction: 'BASILI TUT, YEŞİL HALKADA BIRAK!',
      accent: '#FFE600',
      winText: 'TAM KIVAMINDA SOS!',
      failText: 'SOS TAŞTI!'
    },
    {
      id: TASK_BELL,
      shortName: 'ZİL',
      title: '4) ZİLE BAS!',
      instruction: 'YEŞİL IŞIK YANINCA ZİLE DOKUN!',
      accent: '#00FF9D',
      winText: 'SİPARİŞ TESLİM!',
      failText: 'MÜŞTERİ KAÇTI!'
    }
  ];

  // Bot difficulty tuning (human-like reaction windows & realistic fumble rates)
  var BOT_DIFF = {
    easy: {
      delayMin: 0.95, delayMax: 1.60,
      chopStepMin: 0.72, chopStepMax: 1.15,
      panStepMin: 0.45, panStepMax: 0.72,
      sauceHoldErr: 0.16,
      bellReactMin: 0.68, bellReactMax: 1.25,
      failProb: 0.28,
      earlyBellProb: 0.18
    },
    normal: {
      delayMin: 0.60, delayMax: 1.10,
      chopStepMin: 0.50, chopStepMax: 0.85,
      panStepMin: 0.30, panStepMax: 0.52,
      sauceHoldErr: 0.09,
      bellReactMin: 0.38, bellReactMax: 0.74,
      failProb: 0.14,
      earlyBellProb: 0.08
    },
    hard: {
      delayMin: 0.34, delayMax: 0.68,
      chopStepMin: 0.30, chopStepMax: 0.56,
      panStepMin: 0.19, panStepMax: 0.34,
      sauceHoldErr: 0.04,
      bellReactMin: 0.20, bellReactMax: 0.44,
      failProb: 0.05,
      earlyBellProb: 0.02
    }
  };

  // Layout bounds strictly inside x:[10..350], y:[8..630]
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58; // y: 10..68

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434; // y: 74..508

  var STAGE_X = 18;
  var STAGE_Y = 116;
  var STAGE_W = 324;
  var STAGE_H = 384; // y: 116..500

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112; // y: 514..626
  var CARD_STEP = 86; // x: 10, 96, 182, 268 (right edge 350)

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createPrng(seed) {
    var s = (seed >>> 0) || 383838;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getPA() {
    return window.PixelArt || null;
  }

  function enforcePixelCrisp(ctx) {
    var PA = getPA();
    if (PA && typeof PA.enforceCrisp === 'function') {
      PA.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thick) {
    var PA = getPA();
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, thick || 2);
      return;
    }
    var s = 2;
    var steps = Math.max(16, Math.ceil((Math.PI * 2 * Math.max(4, r)) / s));
    var t = Math.max(s, Math.round((thick || s) / s) * s);
    var half = Math.floor(t / 2);
    ctx.fillStyle = col;
    for (var i = 0; i < steps; i++) {
      var a = (Math.PI * 2 * i) / steps;
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxDrawArc(ctx, cx, cy, r, startAng, endAng, col, thick) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, Math.round(cx), Math.round(cy), Math.round(r), startAng, endAng, col, thick || 2);
      return;
    }
    var s = 2;
    var steps = Math.max(10, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var t = Math.max(s, Math.round((thick || s) / s) * s);
    var half = Math.floor(t / 2);
    ctx.fillStyle = col;
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxDrawLine(ctx, x0, y0, x1, y1, col, thick) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), col, thick || 2);
      return;
    }
    var s = 2;
    var gx0 = Math.round(x0 / s);
    var gy0 = Math.round(y0 / s);
    var gx1 = Math.round(x1 / s);
    var gy1 = Math.round(y1 / s);
    var dx = Math.abs(gx1 - gx0);
    var dy = Math.abs(gy1 - gy0);
    var sx = gx0 < gx1 ? 1 : -1;
    var sy = gy0 < gy1 ? 1 : -1;
    var err = dx - dy;
    var t = Math.max(s, Math.round((thick || s) / s) * s);
    ctx.fillStyle = col;
    var guard = 0;
    while (guard++ < 1000) {
      ctx.fillRect(gx0 * s, gy0 * s, t, t);
      if (gx0 === gx1 && gy0 === gy1) break;
      var e2 = err * 2;
      if (e2 > -dy) { err -= dy; gx0 += sx; }
      if (e2 < dx) { err += dx; gy0 += sy; }
    }
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    var PA = getPA();
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, Math.round(cx), Math.round(cy), Math.round(rx), Math.round(ry));
      return;
    }
    var rX = Math.max(4, Math.round(rx));
    var rY = Math.max(2, Math.round(ry));
    ctx.fillStyle = '#16112E';
    ctx.fillRect(Math.round(cx - rX), Math.round(cy - rY / 2), rX * 2, rY);
  }

  function pxDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherBand === 'function') {
      PA.fillDitherBand(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), topCol, botCol);
      return;
    }
    ctx.fillStyle = topCol;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h / 2));
    ctx.fillStyle = botCol;
    ctx.fillRect(Math.round(x), Math.round(y + h / 2), Math.round(w), Math.round(h - h / 2));
  }

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, density);
      return;
    }
    var rr = Math.round(r * 0.7);
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx - rr), Math.round(cy - rr), rr * 2, rr * 2);
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
      return;
    }
    var PA = getPA();
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill || '#1B1E38', border, shadow);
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

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + (size || 12) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = outline;
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localPlayerId = api.localPlayerId;
    var isHost = !!api.isHost;
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;
    var roundLen = duration / ROUND_COUNT;

    var baseSeed = typeof api.seed === 'number' ? api.seed : 38042026;
    var rng = typeof api.rng === 'function' ? api.rng : createPrng(baseSeed);
    var botRng = createPrng(baseSeed ^ 0x4E91B73D);

    // Deterministic 9-round burger-order schedule:
    // Order #1: Rounds 0..3 -> DOĞRA -> TAVA SALLA -> SOS SIK -> ZİLE BAS
    // Order #2: Rounds 4..7 -> DOĞRA -> TAVA SALLA -> SOS SIK -> ZİLE BAS
    // Final Bonus Round 8 -> Seeded pick among the 4 stages
    var roundSpecs = [];
    for (var ri = 0; ri < ROUND_COUNT; ri++) {
      var taskType = ri < 8 ? (ri % 4) : Math.floor(rng() * 4);
      var spec = {
        index: ri,
        orderNum: Math.floor(ri / 4) + 1,
        type: taskType,
        veggie: (ri % 2 === 0 && taskType === TASK_CHOP) ? 'tomato' : (rng() < 0.5 ? 'lettuce' : 'tomato'),
        sauce: rng() < 0.52 ? 'ketchup' : 'mustard',
        bellLightAt: lerp(1.25, 2.55, rng()),
        sauceFillRate: lerp(0.54, 0.64, rng()),
        sauceZoneMin: 0.66,
        sauceZoneMax: 0.92
      };
      // Ensure Order #1 starts with iconic Tomato and Order #2 has Lettuce
      if (ri === 0) spec.veggie = 'tomato';
      if (ri === 4) spec.veggie = 'lettuce';
      if (ri === 2) spec.sauce = 'ketchup';
      if (ri === 6) spec.sauce = 'mustard';
      roundSpecs.push(spec);
    }

    // Per-player live state map
    var pState = {};
    function ensurePlayerState(pid) {
      if (!pState[pid]) {
        pState[pid] = {
          progress: 0,
          status: 'work', // 'work' | 'done' | 'fail'
          streak: 0,
          lastDelta: 0,
          lastSpeedBonus: 0,
          lastComboBonus: 0,
          scoreFlash: 0,
          cardFlash: 0,
          scoredRounds: {},
          botPlan: null
        };
      }
      return pState[pid];
    }

    for (var pi = 0; pi < players.length; pi++) {
      ensurePlayerState(players[pi].id);
    }

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    // Core match runtime state
    var started = false;
    var finished = false;
    var destroyed = false;
    var animTime = 0;
    var elapsed = 0;
    var currentTimeLeft = duration;
    var currentRound = 0;
    var roundElapsed = 0;
    var taskTimeLeft = roundLen;

    // Feedback FX timers
    var bannerFlash = 0;
    var redFlash = 0;
    var greenFlash = 0;
    var lastUrgentTick = -1;
    var lastSyncSent = 0;
    var lastProgSent = 0;

    // Local pointer tracking
    var pointerDown = false;
    var pointerX = 180;
    var pointerY = 300;
    var prevPointerX = 180;
    var prevPointerY = 300;

    // Local active micro-task state
    var task = {};

    // Local stage pixel particles (juice, sizzle, steam, sauce drops, bell sparks)
    var stageParticles = [];

    function spawnParticle(x, y, vx, vy, size, color, life, gravity) {
      stageParticles.push({
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        size: size,
        color: color,
        life: life,
        maxLife: life,
        gravity: typeof gravity === 'number' ? gravity : 120
      });
      if (stageParticles.length > 56) {
        stageParticles.shift();
      }
    }

    function computeReward(spec, remSec, nextStreak, bonusCap) {
      var maxBonus = typeof bonusCap === 'number' ? bonusCap : MAX_SPEED_BONUS;
      var ratio;
      if (spec.type === TASK_BELL) {
        var available = Math.max(0.5, roundLen - spec.bellLightAt);
        ratio = clamp(remSec / available, 0, 1);
      } else {
        ratio = clamp(remSec / roundLen, 0, 1);
      }
      var speedBonus = Math.round(ratio * maxBonus);
      var comboBonus = nextStreak >= 2 ? COMBO_BONUS : 0;
      return {
        base: BASE_POINTS,
        speedBonus: speedBonus,
        comboBonus: comboBonus,
        total: BASE_POINTS + speedBonus + comboBonus
      };
    }

    function buildBotPlan(botPlayer, spec) {
      var diffKey = botPlayer.difficulty || 'normal';
      var cfg = BOT_DIFF[diffKey] || BOT_DIFF.normal;
      var willFail = botRng() < cfg.failProb;
      var startAt = lerp(cfg.delayMin, cfg.delayMax, botRng());

      if (spec.type === TASK_CHOP) {
        var cutTimes = [];
        var tc = startAt;
        for (var c = 0; c < 3; c++) {
          tc += lerp(cfg.chopStepMin, cfg.chopStepMax, botRng());
          cutTimes.push(tc);
        }
        if (willFail) {
          cutTimes[2] = 99;
          if (botRng() < 0.45) cutTimes[1] = 99;
        } else if (cutTimes[2] > roundLen - 0.20) {
          var scaleC = (roundLen - 0.28 - startAt) / Math.max(0.45, cutTimes[2] - startAt);
          for (var sc = 0; sc < 3; sc++) {
            cutTimes[sc] = startAt + (cutTimes[sc] - startAt) * scaleC;
          }
        }
        return {
          type: TASK_CHOP,
          willFail: willFail,
          stepTimes: cutTimes,
          finishAt: cutTimes[2],
          resolved: false
        };
      }

      if (spec.type === TASK_PAN) {
        var shakeTimes = [];
        var tp = startAt;
        for (var p = 0; p < 5; p++) {
          tp += lerp(cfg.panStepMin, cfg.panStepMax, botRng());
          shakeTimes.push(tp);
        }
        if (willFail) {
          shakeTimes[4] = 99;
          if (botRng() < 0.40) shakeTimes[3] = 99;
        } else if (shakeTimes[4] > roundLen - 0.20) {
          var scaleP = (roundLen - 0.28 - startAt) / Math.max(0.5, shakeTimes[4] - startAt);
          for (var sp = 0; sp < 5; sp++) {
            shakeTimes[sp] = startAt + (shakeTimes[sp] - startAt) * scaleP;
          }
        }
        return {
          type: TASK_PAN,
          willFail: willFail,
          stepTimes: shakeTimes,
          finishAt: shakeTimes[4],
          resolved: false
        };
      }

      if (spec.type === TASK_SAUCE) {
        var targetFill = lerp(spec.sauceZoneMin + 0.04, spec.sauceZoneMax - 0.04, botRng());
        var holdTime = targetFill / spec.sauceFillRate;
        var finishAtS = startAt + holdTime;
        var failAtS = 99;
        if (willFail) {
          // Overfill explosion!
          failAtS = clamp(startAt + (1.02 / spec.sauceFillRate), 1.6, roundLen - 0.2);
          finishAtS = 99;
        } else if (finishAtS > roundLen - 0.22) {
          startAt = Math.max(0.25, roundLen - 0.30 - holdTime);
          finishAtS = startAt + holdTime;
        }
        return {
          type: TASK_SAUCE,
          willFail: willFail,
          startAt: startAt,
          holdTime: holdTime,
          finishAt: finishAtS,
          failAt: failAtS,
          resolved: false
        };
      }

      // TASK_BELL
      var earlyFail = botRng() < cfg.earlyBellProb;
      var reactDelay = lerp(cfg.bellReactMin, cfg.bellReactMax, botRng());
      if (earlyFail) {
        // Early tap causes a 0.85s lock penalty, slowing final reaction
        reactDelay += 0.75;
      }
      var bellFinish = spec.bellLightAt + reactDelay;
      if (willFail || bellFinish > roundLen - 0.14) {
        bellFinish = 99;
      }
      return {
        type: TASK_BELL,
        willFail: bellFinish > roundLen,
        lightAt: spec.bellLightAt,
        finishAt: bellFinish,
        resolved: false
      };
    }

    function initRound(roundIdx) {
      currentRound = clamp(roundIdx, 0, ROUND_COUNT - 1);
      var spec = roundSpecs[currentRound];
      roundElapsed = 0;
      taskTimeLeft = roundLen;
      lastUrgentTick = -1;
      bannerFlash = 0.60;
      pointerDown = false;
      stageParticles = [];

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id);
        st.progress = 0;
        st.status = 'work';
        st.lastDelta = 0;
        st.lastSpeedBonus = 0;
        st.lastComboBonus = 0;
        st.botPlan = pl.isBot ? buildBotPlan(pl, spec) : null;
      }

      if (spec.type === TASK_CHOP) {
        task = {
          type: TASK_CHOP,
          veggie: spec.veggie,
          cuts: [false, false, false],
          cutXs: [132, 180, 228],
          cutAnim: [0, 0, 0],
          slashTrail: [],
          activeDrag: false,
          dragDist: 0,
          knifeX: 132,
          knifeY: 222,
          knifeFlash: 0,
          boardShake: 0
        };
      } else if (spec.type === TASK_PAN) {
        task = {
          type: TASK_PAN,
          shakes: 0,
          targetShakes: 5,
          panX: 0,
          panVel: 0,
          pattyY: 0,
          pattyVy: 0,
          pattyFlip: 0,
          cheeseDrop: 0,
          draggingPan: false,
          lastTriggerX: 180,
          lastDir: 0,
          lastTapAt: -1,
          sizzleTimer: 0
        };
      } else if (spec.type === TASK_SAUCE) {
        task = {
          type: TASK_SAUCE,
          sauce: spec.sauce,
          fill: 0,
          squeezing: false,
          overflowed: false,
          splatTimer: 0,
          topBunY: -90,
          earlyWarnTimer: 0,
          streamPhase: 0,
          zoneMin: spec.sauceZoneMin,
          zoneMax: spec.sauceZoneMax,
          fillRate: spec.sauceFillRate
        };
      } else {
        task = {
          type: TASK_BELL,
          lightAt: spec.bellLightAt,
          lightOn: false,
          rung: false,
          bellPress: 0,
          lockTimer: 0,
          earlyCount: 0,
          ringWaves: [],
          traySlide: 0
        };
      }
    }

    // Initialize Round 0 immediately so render(ctx) looks great during the 3-2-1 countdown!
    initRound(0);

    function awardPlayerSuccess(pid, remSec, bonusCap, roundIdx) {
      var st = ensurePlayerState(pid);
      var rKey = String(roundIdx);
      if (st.scoredRounds[rKey]) return;
      st.scoredRounds[rKey] = true;

      var spec = roundSpecs[roundIdx] || roundSpecs[currentRound];
      st.streak = (st.streak || 0) + 1;
      var reward = computeReward(spec, remSec, st.streak, bonusCap);

      st.status = 'done';
      st.progress = 1;
      st.lastDelta = reward.total;
      st.lastSpeedBonus = reward.speedBonus;
      st.lastComboBonus = reward.comboBonus;
      st.scoreFlash = 0.75;
      st.cardFlash = 0.65;

      if (isHost && typeof api.addScore === 'function') {
        api.addScore(pid, reward.total);
      }

      if (pid === localPlayerId) {
        greenFlash = 0.35;
        if (st.streak >= 2 && api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(st.streak);
        } else if (api.sfx && typeof api.sfx.good === 'function') {
          api.sfx.good();
        }
        if (typeof api.burst === 'function') {
          api.burst(180, 290, '#00FF9D', 20);
          api.burst(180, 290, '#FFE600', 12);
        }
        if (typeof api.popup === 'function') {
          var label = '+' + reward.total;
          if (reward.comboBonus > 0) {
            label += ' (KOMBO x' + st.streak + '!)';
          } else if (reward.speedBonus >= 5) {
            label += ' HIZLI!';
          }
          api.popup(180, 250, label, reward.comboBonus > 0 ? '#FFE600' : '#00FF9D');
        }
      }
    }

    function markPlayerFail(pid, roundIdx, customReason) {
      var st = ensurePlayerState(pid);
      var rKey = String(roundIdx);
      if (st.scoredRounds[rKey]) return;
      st.scoredRounds[rKey] = true;

      st.status = 'fail';
      st.streak = 0;
      st.lastDelta = 0;
      st.lastSpeedBonus = 0;
      st.lastComboBonus = 0;
      st.cardFlash = 0.60;

      if (pid === localPlayerId) {
        redFlash = 0.45;
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        if (typeof api.shake === 'function') {
          api.shake(6);
        }
        if (typeof api.popup === 'function') {
          var spec = roundSpecs[roundIdx] || roundSpecs[currentRound];
          var meta = TASK_META[spec.type];
          api.popup(180, 260, customReason || meta.failText, '#FF3366');
        }
      }
    }

    function broadcastSnapshot() {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      var scores = {};
      var states = {};
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id);
        scores[pl.id] = pl.score || 0;
        states[pl.id] = {
          p: Math.round(st.progress * 100) / 100,
          s: st.status,
          k: st.streak,
          d: st.lastDelta
        };
      }
      api.broadcastPublic({
        kind: 'snap',
        round: currentRound,
        re: Math.round(roundElapsed * 100) / 100,
        scores: scores,
        states: states
      });
    }

    function emitLocalProgress(prog) {
      var st = ensurePlayerState(localPlayerId);
      st.progress = clamp(prog, 0, 1);
      if (!isHost && typeof api.sendAction === 'function' && animTime - lastProgSent >= 0.14) {
        lastProgSent = animTime;
        api.sendAction({
          type: 'prog',
          round: currentRound,
          p: Math.round(st.progress * 100) / 100
        });
      }
    }

    function completeLocalTask(remOverride, bonusCap) {
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;
      var rem = typeof remOverride === 'number' ? remOverride : taskTimeLeft;
      awardPlayerSuccess(localPlayerId, rem, bonusCap, currentRound);
      if (!isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'done',
          round: currentRound,
          rem: Math.round(rem * 100) / 100,
          cap: typeof bonusCap === 'number' ? bonusCap : MAX_SPEED_BONUS
        });
      } else if (isHost) {
        broadcastSnapshot();
      }
    }

    function failLocalTask(reasonText) {
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;
      markPlayerFail(localPlayerId, currentRound, reasonText);
      if (!isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'fail',
          round: currentRound
        });
      } else if (isHost) {
        broadcastSnapshot();
      }
    }

    // --- Micro-Task Action Helpers ---

    function performChopCut(cutIndex) {
      if (task.type !== TASK_CHOP) return;
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;
      if (cutIndex < 0 || cutIndex > 2 || task.cuts[cutIndex]) return;

      task.cuts[cutIndex] = true;
      task.cutAnim[cutIndex] = 1.0;
      task.knifeX = task.cutXs[cutIndex];
      task.knifeY = 318;
      task.knifeFlash = 0.25;
      task.boardShake = 0.16;

      var juiceCol = task.veggie === 'tomato' ? '#FF3366' : '#00FF9D';
      var seedCol = task.veggie === 'tomato' ? '#FFE600' : '#B6FFDC';
      for (var p = 0; p < 10; p++) {
        var ang = (Math.PI * 2 * p) / 10 + (p % 2) * 0.2;
        var spd = 45 + (p % 4) * 28;
        spawnParticle(
          task.cutXs[cutIndex],
          310 + ((p % 3) - 1) * 18,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd - 45,
          p % 2 === 0 ? 5 : 3,
          p % 3 === 0 ? seedCol : juiceCol,
          0.42,
          260
        );
      }

      if (api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
      if (typeof api.shake === 'function') {
        api.shake(2.5);
      }

      var doneCount = 0;
      for (var i = 0; i < 3; i++) {
        if (task.cuts[i]) doneCount++;
      }
      emitLocalProgress(doneCount / 3);

      if (doneCount >= 3) {
        completeLocalTask(taskTimeLeft, MAX_SPEED_BONUS);
      }
    }

    function performPanShake(dirHint) {
      if (task.type !== TASK_PAN) return;
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;

      task.shakes = Math.min(task.targetShakes, task.shakes + 1);
      var dir = dirHint || (task.shakes % 2 === 1 ? 1 : -1);
      task.panVel = dir * 320;
      task.pattyVy = -220;
      task.pattyFlip = 1.0;

      for (var s = 0; s < 8; s++) {
        spawnParticle(
          180 + task.panX + (s - 3.5) * 12,
          320,
          (s - 3.5) * 26 + dir * 20,
          -70 - (s % 3) * 35,
          s % 2 === 0 ? 4 : 3,
          s % 2 === 0 ? '#FFE600' : '#FF9933',
          0.38,
          180
        );
      }

      if (api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
      if (typeof api.shake === 'function') {
        api.shake(2);
      }

      emitLocalProgress(task.shakes / task.targetShakes);

      if (task.shakes >= task.targetShakes) {
        task.cheeseDrop = 1.0;
        completeLocalTask(taskTimeLeft, MAX_SPEED_BONUS);
      }
    }

    function releaseSauce() {
      if (task.type !== TASK_SAUCE || !task.squeezing) return;
      task.squeezing = false;
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;

      if (task.fill >= task.zoneMin && task.fill <= task.zoneMax) {
        task.topBunY = -80;
        var sauceCol = task.sauce === 'ketchup' ? '#FF3366' : '#FFE600';
        for (var i = 0; i < 12; i++) {
          spawnParticle(
            180 + (i - 5.5) * 8,
            345,
            (i - 5.5) * 24,
            -60 - (i % 3) * 25,
            4,
            i % 2 === 0 ? sauceCol : '#00FF9D',
            0.45,
            200
          );
        }
        completeLocalTask(taskTimeLeft, MAX_SPEED_BONUS);
      } else if (task.fill < task.zoneMin) {
        task.earlyWarnTimer = 0.70;
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
        if (typeof api.popup === 'function') {
          api.popup(180, 232, 'AZ OLDU! DEVAM ET!', '#00F0FF');
        }
      } else {
        // Released slightly above sweet spot (0.92..1.00) -> overflow splat
        task.overflowed = true;
        task.splatTimer = 0.65;
        failLocalTask('SOS TAŞTI!');
      }
    }

    function ringServiceBell() {
      if (task.type !== TASK_BELL) return;
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;

      task.bellPress = 1.0;

      if (task.lockTimer > 0) {
        // Still locked out from earlier false start
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        return;
      }

      if (!task.lightOn) {
        // Early press! Lock bell for 0.85s and cap speed bonus
        task.earlyCount++;
        task.lockTimer = 0.85;
        redFlash = 0.25;
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        if (typeof api.shake === 'function') {
          api.shake(4);
        }
        if (typeof api.popup === 'function') {
          api.popup(180, 240, 'ERKEN! KİLİTLİ!', '#FF3366');
        }
        return;
      }

      // Valid bell ring after green light!
      task.rung = true;
      task.ringWaves.push({ r: 16, alpha: 1.0 });
      task.ringWaves.push({ r: 4, alpha: 0.85 });

      for (var i = 0; i < 14; i++) {
        var ang = (Math.PI * 2 * i) / 14;
        spawnParticle(
          180,
          342,
          Math.cos(ang) * 115,
          Math.sin(ang) * 95 - 30,
          4,
          i % 2 === 0 ? '#FFE600' : '#00FF9D',
          0.48,
          140
        );
      }

      var cap = task.earlyCount > 0 ? 2 : MAX_SPEED_BONUS;
      completeLocalTask(taskTimeLeft, cap);
    }

    // --- Lifecycle & Update ---

    function start() {
      started = true;
      finished = false;
      elapsed = 0;
      currentTimeLeft = duration;
      initRound(0);
      if (api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }
      if (isHost) {
        broadcastSnapshot();
      }
    }

    function updateBots(dt) {
      if (!isHost) return;
      var spec = roundSpecs[currentRound];

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var st = ensurePlayerState(pl.id);
        var plan = st.botPlan;
        if (!plan || plan.resolved || st.status !== 'work') continue;

        if (plan.type === TASK_CHOP) {
          var cutsDone = 0;
          for (var c = 0; c < 3; c++) {
            if (roundElapsed >= plan.stepTimes[c]) cutsDone++;
          }
          st.progress = cutsDone / 3;
          if (!plan.willFail && roundElapsed >= plan.finishAt) {
            plan.resolved = true;
            awardPlayerSuccess(pl.id, Math.max(0, roundLen - plan.finishAt), MAX_SPEED_BONUS, currentRound);
          }
        } else if (plan.type === TASK_PAN) {
          var shakesDone = 0;
          for (var p = 0; p < 5; p++) {
            if (roundElapsed >= plan.stepTimes[p]) shakesDone++;
          }
          st.progress = shakesDone / 5;
          if (!plan.willFail && roundElapsed >= plan.finishAt) {
            plan.resolved = true;
            awardPlayerSuccess(pl.id, Math.max(0, roundLen - plan.finishAt), MAX_SPEED_BONUS, currentRound);
          }
        } else if (plan.type === TASK_SAUCE) {
          if (roundElapsed >= plan.startAt) {
            var held = roundElapsed - plan.startAt;
            st.progress = clamp((held * spec.sauceFillRate) / spec.sauceZoneMax, 0, 0.99);
          }
          if (plan.willFail && roundElapsed >= plan.failAt) {
            plan.resolved = true;
            markPlayerFail(pl.id, currentRound);
          } else if (!plan.willFail && roundElapsed >= plan.finishAt) {
            plan.resolved = true;
            awardPlayerSuccess(pl.id, Math.max(0, roundLen - plan.finishAt), MAX_SPEED_BONUS, currentRound);
          }
        } else if (plan.type === TASK_BELL) {
          if (roundElapsed < plan.lightAt) {
            st.progress = clamp((roundElapsed / plan.lightAt) * 0.45, 0, 0.45);
          } else {
            st.progress = 0.65;
          }
          if (!plan.willFail && roundElapsed >= plan.finishAt) {
            plan.resolved = true;
            awardPlayerSuccess(pl.id, Math.max(0, roundLen - plan.finishAt), MAX_SPEED_BONUS, currentRound);
          }
        }
      }
    }

    function updateTaskPhysics(dt) {
      var st = ensurePlayerState(localPlayerId);

      if (task.type === TASK_CHOP) {
        for (var i = 0; i < 3; i++) {
          if (task.cutAnim[i] > 0) {
            task.cutAnim[i] = Math.max(0, task.cutAnim[i] - dt * 3.5);
          }
        }
        if (task.knifeFlash > 0) task.knifeFlash = Math.max(0, task.knifeFlash - dt);
        if (task.boardShake > 0) task.boardShake = Math.max(0, task.boardShake - dt);
        for (var t = task.slashTrail.length - 1; t >= 0; t--) {
          task.slashTrail[t].life -= dt * 4.2;
          if (task.slashTrail[t].life <= 0) {
            task.slashTrail.splice(t, 1);
          }
        }
      } else if (task.type === TASK_PAN) {
        // Spring pan back to center when not dragging
        if (!task.draggingPan) {
          task.panVel += (-task.panX * 26 - task.panVel * 8) * dt;
          task.panX = clamp(task.panX + task.panVel * dt, -56, 56);
        }
        // Patty hop physics
        if (task.pattyY < 0 || task.pattyVy !== 0) {
          task.pattyVy += 680 * dt;
          task.pattyY += task.pattyVy * dt;
          if (task.pattyY >= 0) {
            task.pattyY = 0;
            task.pattyVy = 0;
          }
        }
        if (task.pattyFlip > 0) {
          task.pattyFlip = Math.max(0, task.pattyFlip - dt * 3.4);
        }
        if (task.cheeseDrop > 0 && task.cheeseDrop < 1.0) {
          task.cheeseDrop = Math.min(1.0, task.cheeseDrop + dt * 4);
        }
        // Ambient grill steam
        task.sizzleTimer += dt;
        if (task.sizzleTimer >= 0.16) {
          task.sizzleTimer = 0;
          spawnParticle(
            180 + task.panX + (Math.sin(animTime * 9) * 28),
            308,
            Math.cos(animTime * 5) * 10,
            -38,
            4,
            'rgba(244,246,255,0.45)',
            0.55,
            -18
          );
        }
      } else if (task.type === TASK_SAUCE) {
        if (task.earlyWarnTimer > 0) task.earlyWarnTimer = Math.max(0, task.earlyWarnTimer - dt);
        if (task.splatTimer > 0) task.splatTimer = Math.max(0, task.splatTimer - dt);
        if (st.status === 'done') {
          task.topBunY = Math.min(0, task.topBunY + dt * 420);
        }
        if (task.squeezing && st.status === 'work') {
          task.streamPhase += dt * 16;
          task.fill += task.fillRate * dt;
          emitLocalProgress(clamp(task.fill / task.zoneMax, 0, 0.99));

          if (Math.floor(task.streamPhase) % 2 === 0 && stageParticles.length < 40) {
            var sCol = task.sauce === 'ketchup' ? '#FF3366' : '#FFE600';
            spawnParticle(
              180 + Math.sin(task.streamPhase) * 6,
              342,
              Math.cos(task.streamPhase * 2) * 35,
              -35,
              3,
              sCol,
              0.28,
              180
            );
          }

          if (task.fill >= 1.0) {
            task.fill = 1.0;
            task.squeezing = false;
            task.overflowed = true;
            task.splatTimer = 0.70;
            var col = task.sauce === 'ketchup' ? '#FF3366' : '#FFE600';
            for (var k = 0; k < 16; k++) {
              var a = (Math.PI * 2 * k) / 16;
              spawnParticle(180, 345, Math.cos(a) * 115, Math.sin(a) * 95 - 30, 5, col, 0.55, 220);
            }
            failLocalTask('SOS TAŞTI!');
          }
        }
      } else if (task.type === TASK_BELL) {
        if (!task.lightOn && roundElapsed >= task.lightAt) {
          task.lightOn = true;
          if (api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
        }
        if (task.lockTimer > 0) {
          task.lockTimer = Math.max(0, task.lockTimer - dt);
        }
        if (task.bellPress > 0) {
          task.bellPress = Math.max(0, task.bellPress - dt * 5.0);
        }
        if (task.rung) {
          task.traySlide = Math.min(1, task.traySlide + dt * 3.5);
        }
        for (var w = task.ringWaves.length - 1; w >= 0; w--) {
          task.ringWaves[w].r += dt * 155;
          task.ringWaves[w].alpha -= dt * 2.2;
          if (task.ringWaves[w].alpha <= 0) {
            task.ringWaves.splice(w, 1);
          }
        }
        // Keep local bell waiting progress gently updated
        if (st.status === 'work') {
          st.progress = task.lightOn ? 0.65 : clamp((roundElapsed / Math.max(0.5, task.lightAt)) * 0.45, 0, 0.45);
        }
      }
    }

    function finalizeUnfinishedRound(roundIdx) {
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id);
        if (st.status === 'work') {
          markPlayerFail(pl.id, roundIdx);
        }
      }
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = clamp(dt || 0.016, 0, 0.08);
      animTime += safeDt;

      // Decay FX timers
      if (bannerFlash > 0) bannerFlash = Math.max(0, bannerFlash - safeDt);
      if (redFlash > 0) redFlash = Math.max(0, redFlash - safeDt);
      if (greenFlash > 0) greenFlash = Math.max(0, greenFlash - safeDt);

      for (var i = 0; i < players.length; i++) {
        var st = ensurePlayerState(players[i].id);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);
        if (st.cardFlash > 0) st.cardFlash = Math.max(0, st.cardFlash - safeDt);
      }

      // Update particles
      for (var p = stageParticles.length - 1; p >= 0; p--) {
        var pt = stageParticles[p];
        pt.life -= safeDt;
        if (pt.life <= 0) {
          stageParticles.splice(p, 1);
          continue;
        }
        pt.vy += pt.gravity * safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
      }

      if (!started || finished) return;

      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
        elapsed = clamp(duration - currentTimeLeft, 0, duration);
      } else {
        elapsed = clamp(elapsed + safeDt, 0, duration);
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Determine current 5s round index (0..8)
      var targetRound = Math.min(ROUND_COUNT - 1, Math.floor(elapsed / roundLen));
      if (targetRound > currentRound) {
        finalizeUnfinishedRound(currentRound);
        initRound(targetRound);
        if (api.sfx && typeof api.sfx.tick === 'function') {
          api.sfx.tick();
        }
        if (isHost) {
          broadcastSnapshot();
        }
      }

      roundElapsed = clamp(elapsed - currentRound * roundLen, 0, roundLen);
      taskTimeLeft = Math.max(0, roundLen - roundElapsed);

      // Urgent tick at 1.0s left if local player still working
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status === 'work' && taskTimeLeft <= 1.2 && taskTimeLeft > 0.05) {
        var secBucket = Math.ceil(taskTimeLeft * 2);
        if (secBucket !== lastUrgentTick) {
          lastUrgentTick = secBucket;
          if (api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
        }
      }

      updateTaskPhysics(safeDt);
      updateBots(safeDt);

      // Periodic Host snapshot broadcast for online guests
      if (isHost && animTime - lastSyncSent >= 0.18) {
        lastSyncSent = animTime;
        broadcastSnapshot();
      }

      // Match end check
      if (currentTimeLeft <= 0.02 || elapsed >= duration - 0.02) {
        finalizeUnfinishedRound(currentRound);
        finished = true;
        if (isHost) {
          broadcastSnapshot();
          if (typeof api.finish === 'function') {
            api.finish();
          }
        }
      }
    }

    // --- Input Handlers ---

    function checkChopSlash(x0, y0, x1, y1) {
      if (task.type !== TASK_CHOP) return;
      // Cutting board zone: x: 54..306, y: 215..410
      var minY = Math.min(y0, y1);
      var maxY = Math.max(y0, y1);
      var inBoardY = maxY >= 225 && minY <= 405;
      if (!inBoardY) return;

      var dx = x1 - x0;
      var dy = y1 - y0;
      var segLen = Math.sqrt(dx * dx + dy * dy);
      if (segLen < 4) return;
      task.dragDist += segLen;

      // Require downward/vertical or brisk diagonal slice through a cut line
      for (var i = 0; i < 3; i++) {
        if (task.cuts[i]) continue;
        var cx = task.cutXs[i];
        var nearLine = Math.abs(x1 - cx) <= 24 || Math.abs(x0 - cx) <= 24 || ((x0 - cx) * (x1 - cx) <= 0);
        var verticalTravel = Math.abs(dy) >= 6 || task.dragDist >= 30;
        if (nearLine && verticalTravel && y1 >= 250 && y1 <= 385) {
          performChopCut(i);
          task.dragDist = 0;
          break;
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || finished) return;
      if (playerId && playerId !== localPlayerId) return;

      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;

      pointerDown = true;
      pointerX = x;
      pointerY = y;
      prevPointerX = x;
      prevPointerY = y;

      // Ensure touch is inside the main playfield
      if (y < FIELD_Y || y > FIELD_Y + FIELD_H) return;

      if (task.type === TASK_CHOP) {
        task.activeDrag = true;
        task.dragDist = 0;
        task.knifeX = clamp(x, 60, 300);
        task.knifeY = clamp(y, 190, 420);
        task.slashTrail.push({ x: x, y: y, life: 1.0 });
      } else if (task.type === TASK_PAN) {
        task.draggingPan = true;
        task.lastTriggerX = x;
        task.lastDir = 0;
        // Rapid tap support (5 taps completes, debounce 75ms)
        if (animTime - task.lastTapAt >= 0.075) {
          task.lastTapAt = animTime;
          performPanShake(0);
        }
      } else if (task.type === TASK_SAUCE) {
        task.squeezing = true;
        task.earlyWarnTimer = 0;
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
      } else if (task.type === TASK_BELL) {
        // Generous touch area covering the bell & counter
        if (y >= 170 && y <= 496) {
          ringServiceBell();
        }
      }
    }

    function onPointerMove(x, y, playerId) {
      if (destroyed || !started || finished || !pointerDown) return;
      if (playerId && playerId !== localPlayerId) return;

      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;

      prevPointerX = pointerX;
      prevPointerY = pointerY;
      pointerX = x;
      pointerY = y;

      if (task.type === TASK_CHOP && task.activeDrag) {
        task.knifeX = clamp(x, 60, 300);
        task.knifeY = clamp(y, 190, 420);
        task.slashTrail.push({ x: x, y: y, life: 1.0 });
        if (task.slashTrail.length > 16) task.slashTrail.shift();
        checkChopSlash(prevPointerX, prevPointerY, x, y);
      } else if (task.type === TASK_PAN && task.draggingPan) {
        var deltaX = x - prevPointerX;
        task.panX = clamp(task.panX + deltaX * 0.9, -56, 56);
        var travelFromTrigger = x - task.lastTriggerX;
        var curDir = travelFromTrigger > 0 ? 1 : (travelFromTrigger < 0 ? -1 : 0);
        if (Math.abs(travelFromTrigger) >= 36 && (curDir !== task.lastDir || Math.abs(travelFromTrigger) >= 58)) {
          task.lastTriggerX = x;
          task.lastDir = curDir;
          task.lastTapAt = animTime;
          performPanShake(curDir);
        }
      }
    }

    function onPointerUp(x, y, playerId) {
      if (destroyed) return;
      if (playerId && playerId !== localPlayerId) return;

      pointerDown = false;
      if (task.type === TASK_CHOP) {
        task.activeDrag = false;
      } else if (task.type === TASK_PAN) {
        task.draggingPan = false;
      } else if (task.type === TASK_SAUCE) {
        if (started && !finished) {
          releaseSauce();
        } else {
          task.squeezing = false;
        }
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || finished) return;
      var st = ensurePlayerState(localPlayerId);
      if (st.status !== 'work') return;

      var isAction = key === ' ' || key === 'Enter' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight';
      if (!isAction) return;

      if (task.type === TASK_CHOP) {
        for (var i = 0; i < 3; i++) {
          if (!task.cuts[i]) {
            performChopCut(i);
            break;
          }
        }
      } else if (task.type === TASK_PAN) {
        var d = key === 'ArrowLeft' ? -1 : (key === 'ArrowRight' ? 1 : 0);
        performPanShake(d);
      } else if (task.type === TASK_SAUCE) {
        if (!task.squeezing) {
          task.squeezing = true;
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        } else {
          releaseSauce();
        }
      } else if (task.type === TASK_BELL) {
        ringServiceBell();
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || !playerId) return;
      var pl = findPlayer(playerId);
      if (!pl) return;
      var st = ensurePlayerState(playerId);
      var rIdx = typeof action.round === 'number' ? action.round : currentRound;
      if (rIdx !== currentRound) return;

      if (action.type === 'prog') {
        if (st.status === 'work') {
          st.progress = clamp(Number(action.p) || 0, 0, 0.99);
        }
      } else if (action.type === 'done') {
        var rem = clamp(Number(action.rem) || taskTimeLeft, 0, roundLen);
        var cap = typeof action.cap === 'number' ? clamp(action.cap, 0, MAX_SPEED_BONUS) : MAX_SPEED_BONUS;
        awardPlayerSuccess(playerId, rem, cap, rIdx);
        broadcastSnapshot();
      } else if (action.type === 'fail') {
        markPlayerFail(playerId, rIdx);
        broadcastSnapshot();
      }
    }

    function onPrivateData(payload) {
      // No secret role payloads required in Şefin Siparişi
      if (!payload) return;
    }

    function onPublicData(payload) {
      if (isHost || !payload || payload.kind !== 'snap') return;
      if (payload.scores && typeof api.setScore === 'function') {
        for (var pid in payload.scores) {
          if (Object.prototype.hasOwnProperty.call(payload.scores, pid)) {
            api.setScore(pid, payload.scores[pid]);
          }
        }
      }
      if (payload.states) {
        for (var sid in payload.states) {
          if (!Object.prototype.hasOwnProperty.call(payload.states, sid)) continue;
          var incoming = payload.states[sid];
          var st = ensurePlayerState(sid);
          // Preserve local player's responsive local status during current round
          if (sid === localPlayerId && payload.round === currentRound) {
            st.streak = incoming.k || st.streak;
            continue;
          }
          var prevStatus = st.status;
          st.progress = clamp(incoming.p || 0, 0, 1);
          st.status = incoming.s || 'work';
          st.streak = incoming.k || 0;
          st.lastDelta = incoming.d || 0;
          if (prevStatus !== st.status && (st.status === 'done' || st.status === 'fail')) {
            st.cardFlash = 0.55;
            if (st.status === 'done') st.scoreFlash = 0.65;
          }
        }
      }
    }

    // --- 32-Bit Modern Pixel Art Rendering ---

    function renderBackdrop(ctx) {
      ctx.fillStyle = '#121024';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle Bayer-dithered retro diner backdrop
      pxDitherBand(ctx, 0, 0, LOGICAL_W, 140, '#1B1936', '#121024');
      ctx.fillStyle = '#16152E';
      for (var y = 0; y < LOGICAL_H; y += 16) {
        ctx.fillRect(0, y, LOGICAL_W, 8);
      }
    }

    function renderTopBanner(ctx) {
      var spec = roundSpecs[currentRound];
      var meta = TASK_META[spec.type];
      var localSt = ensurePlayerState(localPlayerId);

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', '#FFE600', '#090A14');

      // Left: Order & Round info (y centers: 26 & 48 -> >= 16px from 10 & 68)
      drawText(ctx, 'SİPARİŞ #' + spec.orderNum, 22, 26, 9, '#00F0FF', 'left', '#090A14');
      drawText(ctx, 'TUR ' + (currentRound + 1) + '/' + ROUND_COUNT, 22, 48, 12, '#FFE600', 'left', '#090A14');

      // Center: 4-step Burger Cycle indicator pills
      var stepLabels = ['DOĞ', 'TAV', 'SOS', 'ZİL'];
      var pillStartX = 112;
      for (var s = 0; s < 4; s++) {
        var px = pillStartX + s * 36;
        var isCur = spec.type === s;
        var isPast = (currentRound % 4) > s && currentRound < 8;
        var fill = isCur ? meta.accent : (isPast ? '#183C36' : '#121324');
        var border = isCur ? '#F4F6FF' : (isPast ? '#00FF9D' : '#323B68');
        var tCol = isCur ? '#0B0C18' : (isPast ? '#00FF9D' : '#7D89B8');
        drawBox(ctx, px, 22, 32, 24, fill, border);
        drawText(ctx, stepLabels[s], px + 16, 34, 8, tCol, 'center');
      }

      // Bottom-center combo ribbon if local streak >= 2
      if (localSt.streak >= 2) {
        drawText(ctx, 'KOMBO x' + localSt.streak + ' (+' + COMBO_BONUS + ')', 184, 56, 8, '#00FF9D', 'center', '#090A14');
      } else {
        drawText(ctx, 'ŞEFİN SİPARİŞİ!', 184, 56, 8, '#9BA6D4', 'center', '#090A14');
      }

      // Right: Total match clock
      var tColClock = currentTimeLeft <= 8 ? '#FF3366' : '#F4F6FF';
      drawBox(ctx, 272, 18, 68, 42, '#121324', tColClock === '#FF3366' ? '#FF3366' : '#3A4478');
      drawText(ctx, 'SÜRE', 306, 29, 8, '#8B96C8', 'center');
      drawText(ctx, currentTimeLeft.toFixed(1) + 's', 306, 47, 12, tColClock, 'center', '#090A14');
    }

    function renderKitchenBackground(ctx) {
      // Diner stainless wall & warm pixel tile pattern inside STAGE
      ctx.fillStyle = '#151830';
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);

      // Backsplash pixel tiles (y: 116..270)
      ctx.fillStyle = '#1C2142';
      for (var ty = STAGE_Y; ty < 276; ty += 24) {
        for (var tx = STAGE_X; tx < STAGE_X + STAGE_W; tx += 36) {
          var off = ((ty - STAGE_Y) / 24) % 2 === 0 ? 0 : 18;
          ctx.fillRect(tx + off + 2, ty + 2, 32, 20);
        }
      }

      // Top stainless order rail + paper tickets
      ctx.fillStyle = '#2F3866';
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, 14);
      ctx.fillStyle = '#53629E';
      ctx.fillRect(STAGE_X, STAGE_Y + 2, STAGE_W, 3);

      for (var tk = 0; tk < 5; tk++) {
        var kx = STAGE_X + 18 + tk * 64;
        var activeTicket = tk === (currentRound % 5);
        ctx.fillStyle = activeTicket ? '#FFE600' : '#D9E0F7';
        ctx.fillRect(kx, STAGE_Y + 6, 28, 22);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(kx + 4, STAGE_Y + 12, 18, 2);
        ctx.fillRect(kx + 4, STAGE_Y + 17, 13, 2);
        ctx.fillRect(kx + 4, STAGE_Y + 22, 20, 2);
        // Clip pin
        ctx.fillStyle = activeTicket ? '#FF3366' : '#00F0FF';
        ctx.fillRect(kx + 11, STAGE_Y + 4, 6, 4);
      }

      // Diner counter surface (y: 276..500)
      ctx.fillStyle = '#222645';
      ctx.fillRect(STAGE_X, 276, STAGE_W, 14);
      ctx.fillStyle = '#384173';
      ctx.fillRect(STAGE_X, 276, STAGE_W, 4);
      var PA = getPA();
      if (PA && typeof PA.fillTileTexture === 'function') {
        PA.fillTileTexture(ctx, STAGE_X, 290, STAGE_W, STAGE_Y + STAGE_H - 290, 'metal');
        ctx.fillStyle = 'rgba(18, 16, 36, 0.52)';
        ctx.fillRect(STAGE_X, 290, STAGE_W, STAGE_Y + STAGE_H - 290);
      } else {
        ctx.fillStyle = '#121426';
        ctx.fillRect(STAGE_X, 290, STAGE_W, STAGE_Y + STAGE_H - 290);
      }

      // Neon under-counter trim
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(STAGE_X + 6, 284, STAGE_W - 12, 2);
    }

    function drawPixelBurger(ctx, cx, cy, showSauce, sauceType, showTopBun, topBunOffsetY) {
      var bx = Math.round(cx);
      var by0 = Math.round(cy);

      // Stepped elliptical contact shadow under plate
      pxContactShadow(ctx, bx, by0 + 52, 74, 10);

      // Plate
      ctx.fillStyle = '#121024';
      ctx.fillRect(bx - 72, by0 + 40, 144, 14);
      ctx.fillStyle = '#D9E0F7';
      ctx.fillRect(bx - 68, by0 + 36, 136, 12);
      ctx.fillStyle = '#8F9BC9';
      ctx.fillRect(bx - 56, by0 + 42, 112, 4);

      // Bottom bun
      ctx.fillStyle = '#121024';
      ctx.fillRect(bx - 54, by0 + 16, 108, 22);
      ctx.fillStyle = '#D48A3B';
      ctx.fillRect(bx - 50, by0 + 18, 100, 18);
      ctx.fillStyle = '#F2B25E';
      ctx.fillRect(bx - 46, by0 + 20, 92, 6);

      // Crispy lettuce layer
      ctx.fillStyle = '#00C978';
      ctx.fillRect(bx - 56, by0 + 8, 112, 10);
      ctx.fillStyle = '#00FF9D';
      for (var lx = -52; lx <= 42; lx += 18) {
        ctx.fillRect(bx + lx, by0 + 6, 12, 6);
      }

      // Seared beef patty
      ctx.fillStyle = '#121024';
      ctx.fillRect(bx - 54, by0 - 8, 108, 18);
      ctx.fillStyle = '#6B2D18';
      ctx.fillRect(bx - 50, by0 - 6, 100, 14);
      ctx.fillStyle = '#944326';
      ctx.fillRect(bx - 46, by0 - 4, 92, 4);

      // Melting cheddar slice
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(bx - 52, by0 - 12, 104, 8);
      ctx.fillRect(bx - 24, by0 - 4, 16, 8);
      ctx.fillRect(bx + 16, by0 - 4, 14, 10);

      // Sauce swirl on top of cheddar
      if (showSauce) {
        var sCol = sauceType === 'ketchup' ? '#FF3366' : '#FFE600';
        var sHi = sauceType === 'ketchup' ? '#FF80A0' : '#FFF7A3';
        ctx.fillStyle = sCol;
        ctx.fillRect(bx - 40, by0 - 18, 80, 8);
        ctx.fillRect(bx - 28, by0 - 22, 56, 6);
        ctx.fillStyle = sHi;
        ctx.fillRect(bx - 22, by0 - 20, 18, 3);
        ctx.fillRect(bx + 8, by0 - 17, 14, 3);
      }

      // Top sesame bun
      if (showTopBun) {
        var by = Math.round(by0 - 44 + (topBunOffsetY || 0));
        ctx.fillStyle = '#121024';
        ctx.fillRect(bx - 54, by + 10, 108, 22);
        ctx.fillRect(bx - 44, by, 88, 12);
        ctx.fillStyle = '#E0923E';
        ctx.fillRect(bx - 50, by + 12, 100, 18);
        ctx.fillRect(bx - 40, by + 4, 80, 10);
        ctx.fillStyle = '#F7C16E';
        ctx.fillRect(bx - 34, by + 6, 68, 6);
        // Sesame seeds
        ctx.fillStyle = '#FFF5C2';
        ctx.fillRect(bx - 26, by + 8, 6, 3);
        ctx.fillRect(bx - 6, by + 6, 6, 3);
        ctx.fillRect(bx + 14, by + 9, 6, 3);
        ctx.fillRect(bx - 14, by + 14, 6, 3);
        ctx.fillRect(bx + 24, by + 15, 6, 3);
      }
    }

    function renderChopTask(ctx) {
      var shakeX = task.boardShake > 0 ? Math.round(Math.sin(animTime * 80) * 4) : 0;

      // Wooden cutting board
      var bx = 46 + shakeX;
      var by = 228;
      var bw = 268;
      var bh = 166;
      drawBox(ctx, bx, by, bw, bh, '#A86A32', '#5C3414', '#090A14');
      // Wood grain
      ctx.fillStyle = '#915826';
      ctx.fillRect(bx + 10, by + 22, bw - 20, 4);
      ctx.fillRect(bx + 14, by + 68, bw - 28, 4);
      ctx.fillRect(bx + 10, by + 124, bw - 20, 4);
      ctx.fillStyle = '#BD7D42';
      ctx.fillRect(bx + 8, by + 8, bw - 16, 6);
      // Board handle hole
      ctx.fillStyle = '#121426';
      ctx.fillRect(bx + bw - 28, by + 70, 12, 26);

      // Draw 4 vegetable segments that split apart as cuts are completed
      var isTomato = task.veggie === 'tomato';
      var cutCount = (task.cuts[0] ? 1 : 0) + (task.cuts[1] ? 1 : 0) + (task.cuts[2] ? 1 : 0);

      var segEdges = [92, 132, 180, 228, 268];
      for (var s = 0; s < 4; s++) {
        var leftShift = 0;
        if (s === 0 && task.cuts[0]) leftShift -= 10;
        if (s === 1 && task.cuts[0]) leftShift += 2;
        if (s === 1 && task.cuts[1]) leftShift -= 4;
        if (s === 2 && task.cuts[1]) leftShift += 4;
        if (s === 2 && task.cuts[2]) leftShift -= 2;
        if (s === 3 && task.cuts[2]) leftShift += 10;

        var sx = segEdges[s] + leftShift + shakeX;
        var sw = (segEdges[s + 1] - segEdges[s]) - 2;
        var sy = 266;
        var sh = 92;

        if (isTomato) {
          // Plump pixel tomato slices
          ctx.fillStyle = '#090A14';
          ctx.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
          ctx.fillStyle = '#E01E4A';
          ctx.fillRect(sx, sy, sw, sh);
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(sx + 2, sy + 6, sw - 4, sh - 14);
          // Juicy highlight & seeds
          ctx.fillStyle = '#FF8FA8';
          ctx.fillRect(sx + 4, sy + 12, Math.max(4, sw - 12), 8);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(sx + 8, sy + 42, 4, 6);
          ctx.fillRect(sx + Math.max(10, sw - 14), sy + 58, 4, 6);
          // Green stem on center segments
          if (s === 1 || s === 2) {
            ctx.fillStyle = '#00FF9D';
            ctx.fillRect(sx + 6, sy - 8, sw - 10, 10);
          }
        } else {
          // Crisp layered pixel lettuce
          ctx.fillStyle = '#090A14';
          ctx.fillRect(sx - 2, sy - 2, sw + 4, sh + 4);
          ctx.fillStyle = '#119E59';
          ctx.fillRect(sx, sy, sw, sh);
          ctx.fillStyle = '#00FF9D';
          ctx.fillRect(sx + 2, sy + 6, sw - 4, sh - 14);
          // Leaf veins
          ctx.fillStyle = '#B8FFE3';
          ctx.fillRect(sx + Math.floor(sw / 2) - 2, sy + 14, 4, sh - 28);
          ctx.fillStyle = '#0B7A43';
          ctx.fillRect(sx + 4, sy + 28, sw - 8, 4);
          ctx.fillRect(sx + 4, sy + 60, sw - 8, 4);
        }
      }

      // Draw 3 glowing dashed cut guide lines
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 11);
      var firstUncut = -1;
      for (var c = 0; c < 3; c++) {
        var cx = task.cutXs[c] + shakeX;
        if (task.cuts[c]) {
          // Cut completed sparkle slash
          ctx.fillStyle = '#00FF9D';
          ctx.fillRect(cx - 1, 256, 2, 112);
          drawText(ctx, 'OK', cx, 246, 8, '#00FF9D', 'center', '#090A14');
        } else {
          if (firstUncut === -1) firstUncut = c;
          var isPrimary = c === firstUncut;
          ctx.fillStyle = isPrimary ? '#FFE600' : '#00F0FF';
          for (var dy = 246; dy < 372; dy += 14) {
            ctx.fillRect(cx - 2, dy, 4, 8);
          }
          // Animated downward guide chevron
          var arrowY = 244 + Math.round(((animTime * 85 + c * 30) % 108));
          ctx.fillStyle = isPrimary ? '#FFE600' : 'rgba(0,240,255,0.7)';
          ctx.fillRect(cx - 6, arrowY, 12, 3);
          ctx.fillRect(cx - 4, arrowY + 3, 8, 3);
          ctx.fillRect(cx - 2, arrowY + 6, 4, 3);
        }
      }

      // Draw crisp Bresenham pixel slash trail from finger drag
      for (var tr = 1; tr < task.slashTrail.length; tr++) {
        var p0 = task.slashTrail[tr - 1];
        var p1 = task.slashTrail[tr];
        pxDrawLine(
          ctx,
          Math.round(p0.x),
          Math.round(p0.y),
          Math.round(p1.x),
          Math.round(p1.y),
          'rgba(0, 240, 255, ' + clamp(p1.life, 0, 1).toFixed(2) + ')',
          Math.max(2, Math.round(p1.life * 6))
        );
      }

      // Pixel Chef Knife icon following drag or hovering over next cut line
      var kx = Math.round(task.activeDrag ? task.knifeX : (firstUncut >= 0 ? task.cutXs[firstUncut] + 8 : 265));
      var ky = Math.round(task.activeDrag ? task.knifeY : (214 + Math.round(pulse * 10)));
      // Handle
      ctx.fillStyle = '#090A14';
      ctx.fillRect(kx + 8, ky - 24, 18, 10);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(kx + 10, ky - 22, 14, 6);
      // Steel blade
      ctx.fillStyle = '#090A14';
      ctx.fillRect(kx - 16, ky - 16, 30, 16);
      ctx.fillStyle = task.knifeFlash > 0 ? '#FFE600' : '#E6EEFF';
      ctx.fillRect(kx - 14, ky - 14, 26, 12);
      ctx.fillStyle = '#99B0E0';
      ctx.fillRect(kx - 14, ky - 6, 26, 4);

      // Progress pill & label at bottom of stage
      var vegLabel = isTomato ? 'DOMATES' : 'MARUL';
      drawBox(ctx, 76, 424, 208, 48, '#1B1E38', cutCount >= 3 ? '#00FF9D' : '#FF3366', '#090A14');
      drawText(ctx, vegLabel + ' DOĞRA: ' + cutCount + ' / 3', 180, 442, 11, '#FFE600', 'center', '#090A14');
      drawText(ctx, 'PARMAĞINI ÇİZGİDEN KAYDIR!', 180, 459, 8, '#00F0FF', 'center', '#090A14');
    }

    function renderPanTask(ctx) {
      var cookRatio = clamp(task.shakes / task.targetShakes, 0, 1);

      // Stove grill burner underneath
      drawBox(ctx, 64, 344, 232, 48, '#1B1E38', '#3E487A', '#090A14');
      // Flickering neon pixel flames
      for (var f = 0; f < 9; f++) {
        var fx = 84 + f * 24;
        var fh = 10 + Math.round(Math.abs(Math.sin(animTime * 16 + f * 1.1)) * 12);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(fx, 356 - fh, 12, fh);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(fx + 3, 356 - Math.round(fh * 0.6), 6, Math.round(fh * 0.6));
      }

      // Frying Pan (moves horizontally with panX)
      var px = Math.round(180 + task.panX);
      var py = 324;

      // Pan handle (right side)
      ctx.fillStyle = '#090A14';
      ctx.fillRect(px + 54, py - 8, 66, 16);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(px + 68, py - 5, 48, 10);
      ctx.fillStyle = '#53629E';
      ctx.fillRect(px + 54, py - 5, 16, 10);

      // Cast-iron pan body
      ctx.fillStyle = '#090A14';
      ctx.fillRect(px - 68, py - 10, 136, 30);
      ctx.fillStyle = '#2B3252';
      ctx.fillRect(px - 64, py - 6, 128, 22);
      ctx.fillStyle = '#4A5587';
      ctx.fillRect(px - 60, py - 4, 120, 6);

      // Burger Patty (hops & flips in air, browns as cookRatio increases)
      var pattyColor = cookRatio < 0.4 ? '#B84A39' : (cookRatio < 0.8 ? '#8C3A21' : '#5E2715');
      var pattyHi = cookRatio < 0.4 ? '#E06B58' : (cookRatio < 0.8 ? '#B55736' : '#853D24');
      var ptyY = Math.round(py - 20 + task.pattyY);
      var flipScale = task.pattyFlip > 0 ? Math.abs(Math.cos(task.pattyFlip * Math.PI)) : 1;
      var ptyH = Math.max(6, Math.round(18 * flipScale));
      var ptyYAdj = ptyY + Math.round((18 - ptyH) / 2);

      ctx.fillStyle = '#090A14';
      ctx.fillRect(px - 44, ptyYAdj - 2, 88, ptyH + 4);
      ctx.fillStyle = pattyColor;
      ctx.fillRect(px - 40, ptyYAdj, 80, ptyH);
      ctx.fillStyle = pattyHi;
      ctx.fillRect(px - 36, ptyYAdj + 2, 72, Math.max(2, Math.round(ptyH * 0.35)));

      // Grill sear marks at >= 60%
      if (cookRatio >= 0.6 && ptyH >= 10) {
        ctx.fillStyle = '#2B1109';
        ctx.fillRect(px - 26, ptyYAdj + 3, 6, ptyH - 6);
        ctx.fillRect(px - 4, ptyYAdj + 3, 6, ptyH - 6);
        ctx.fillRect(px + 18, ptyYAdj + 3, 6, ptyH - 6);
      }

      // Golden cheddar melts on top when fully cooked!
      if (cookRatio >= 1) {
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(px - 36, ptyYAdj - 4, 72, 7);
        ctx.fillRect(px - 18, ptyYAdj + 2, 12, 6);
        ctx.fillRect(px + 10, ptyYAdj + 2, 10, 8);
      }

      // Animated shake arrows above pan
      var arrowShift = Math.round(Math.sin(animTime * 12) * 8);
      drawText(ctx, '<<<', 72 - arrowShift, 224, 14, '#00F0FF', 'center', '#090A14');
      drawText(ctx, '>>>', 288 + arrowShift, 224, 14, '#00F0FF', 'center', '#090A14');
      drawText(ctx, 'SALLA!', 180, 224, 14, '#FFE600', 'center', '#090A14');

      // Cook Progress Gauge + Dual-input hint box
      drawBox(ctx, 44, 412, 272, 68, '#1B1E38', cookRatio >= 1 ? '#00FF9D' : '#FF9933', '#090A14');
      drawText(ctx, 'PİŞME: ' + task.shakes + ' / ' + task.targetShakes + ' (' + Math.round(cookRatio * 100) + '%)', 180, 429, 10, '#FFE600', 'center', '#090A14');

      // Progress bar
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(60, 442, 240, 14);
      ctx.fillStyle = '#252B4D';
      ctx.fillRect(62, 444, 236, 10);
      var barW = Math.round(236 * cookRatio);
      if (barW > 0) {
        ctx.fillStyle = cookRatio >= 1 ? '#00FF9D' : (cookRatio >= 0.6 ? '#FFE600' : '#FF9933');
        ctx.fillRect(62, 444, barW, 10);
      }
      drawText(ctx, 'SÜRÜKLEYİP SALLA VEYA SERİ DOKUN!', 180, 468, 8, '#00F0FF', 'center', '#090A14');
    }

    function renderSauceTask(ctx) {
      var isKetchup = task.sauce === 'ketchup';
      var sCol = isKetchup ? '#FF3366' : '#FFE600';
      var sDark = isKetchup ? '#A8153B' : '#B59B00';
      var sLabel = isKetchup ? 'KETÇAP' : 'HARDAL';
      var st = ensurePlayerState(localPlayerId);
      var inZone = task.fill >= task.zoneMin && task.fill <= task.zoneMax;

      // Burger waiting on plate (y: 368)
      drawPixelBurger(ctx, 180, 368, task.fill > 0.08, task.sauce, st.status === 'done', task.topBunY);

      // Sauce splat mess if overflowed
      if (task.overflowed) {
        ctx.fillStyle = sCol;
        ctx.fillRect(102, 332, 156, 26);
        ctx.fillRect(120, 318, 120, 50);
        ctx.fillRect(88, 354, 24, 14);
        ctx.fillRect(248, 346, 26, 16);
      }

      // Target Ring Gauge centered around burger/pour zone (cx: 180, cy: 318, r: 82)
      var ringCx = 180;
      var ringCy = 318;
      var ringR = 82;
      var startAng = -Math.PI * 0.5;

      // Stepped pixel ring gauge (zero ctx.arc)
      pxStrokeCircle(ctx, ringCx, ringCy, ringR, '#1B1936', 12);

      // Target Green Sweet-Spot Pixel Arc (zoneMin .. zoneMax)
      pxDrawArc(
        ctx,
        ringCx,
        ringCy,
        ringR,
        startAng + task.zoneMin * Math.PI * 2,
        startAng + task.zoneMax * Math.PI * 2,
        inZone ? '#00FF9D' : 'rgba(0, 255, 157, 0.55)',
        12
      );

      // Red Danger Overfill Pixel Arc (zoneMax .. 1.0)
      pxDrawArc(
        ctx,
        ringCx,
        ringCy,
        ringR,
        startAng + task.zoneMax * Math.PI * 2,
        startAng + Math.PI * 2,
        'rgba(255, 51, 102, 0.65)',
        12
      );

      // Active Fill Pixel Arc
      if (task.fill > 0.005) {
        pxDrawArc(
          ctx,
          ringCx,
          ringCy,
          ringR,
          startAng,
          startAng + clamp(task.fill, 0, 1) * Math.PI * 2,
          task.overflowed ? '#FF3366' : (inZone ? '#00FF9D' : sCol),
          8
        );
      }

      // Upside-down Pixel Squeeze Bottle above burger
      var squash = task.squeezing ? 4 : 0;
      var bottleY = task.squeezing ? 190 : 178;
      // Bottle body
      ctx.fillStyle = '#090A14';
      ctx.fillRect(156 + squash, bottleY, 48 - squash * 2, 54);
      ctx.fillStyle = sCol;
      ctx.fillRect(160 + squash, bottleY + 4, 40 - squash * 2, 46);
      ctx.fillStyle = sDark;
      ctx.fillRect(186 - squash, bottleY + 4, 14 - squash, 46);
      // Bottle label stripe
      ctx.fillStyle = '#F4F6FF';
      ctx.fillRect(164 + squash, bottleY + 18, 32 - squash * 2, 16);
      drawText(ctx, isKetchup ? 'KET' : 'HRD', 180, bottleY + 26, 8, '#0B0C18', 'center');
      // Nozzle pointing down
      ctx.fillStyle = '#090A14';
      ctx.fillRect(172, bottleY + 54, 16, 14);
      ctx.fillStyle = sCol;
      ctx.fillRect(175, bottleY + 54, 10, 12);

      // Animated pouring sauce stream
      if (task.squeezing && st.status === 'work') {
        var wobble = Math.round(Math.sin(task.streamPhase) * 3);
        ctx.fillStyle = sCol;
        ctx.fillRect(177 + wobble, bottleY + 66, 6, 86);
      }

      // Status Callout & Big Hold Button at bottom of stage
      var btnBorder = inZone ? '#00FF9D' : (task.overflowed ? '#FF3366' : sCol);
      var btnFill = inZone ? '#123D30' : (task.squeezing ? '#2A2F57' : '#1B1E38');
      drawBox(ctx, 44, 424, 272, 56, btnFill, btnBorder, '#090A14');

      var mainTxt = inZone
        ? 'ŞİMDİ BIRAK!'
        : (task.squeezing ? (sLabel + ' SIKILIYOR... ' + Math.round(task.fill * 100) + '%') : (sLabel + ' İÇİN BASILI TUT!'));
      var mainCol = inZone ? '#00FF9D' : '#FFE600';
      drawText(ctx, mainTxt, 180, 444, 11, mainCol, 'center', '#090A14');
      drawText(ctx, 'YEŞİL HALKAYA GELİNCE PARMAĞINI ÇEK!', 180, 464, 8, '#00F0FF', 'center', '#090A14');
    }

    function renderBellTask(ctx) {
      var lightOn = task.lightOn;
      var locked = task.lockTimer > 0;

      // Overhead Order Signal Box (3 big pixel lamps)
      var boxBorder = lightOn ? '#00FF9D' : (locked ? '#FF3366' : '#FFE600');
      drawBox(ctx, 56, 152, 248, 74, '#121324', boxBorder, '#090A14');

      for (var b = 0; b < 3; b++) {
        var bx = 104 + b * 76;
        var by = 180;
        var bulbCol = lightOn ? '#00FF9D' : (locked ? '#FF3366' : (Math.floor(animTime * 4) % 3 === b ? '#FF9933' : '#3B2838'));
        // Bayer-dithered green glow halo when ready!
        if (lightOn) {
          pxDitherRadial(ctx, bx, by, 26, 'rgba(0, 255, 157, 0.34)', 0.6);
        }
        ctx.fillStyle = '#121024';
        ctx.fillRect(bx - 16, by - 16, 32, 32);
        ctx.fillStyle = bulbCol;
        ctx.fillRect(bx - 12, by - 12, 24, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx - 8, by - 8, 6, 6);
      }

      var sigText = lightOn
        ? 'SİPARİŞ HAZIR! ZİLE BAS!'
        : (locked ? ('ERKEN BASTIN! KİLİT ' + task.lockTimer.toFixed(1) + 's') : 'BEKLE... YEŞİL IŞIĞI KOLLA!');
      var sigCol = lightOn ? '#00FF9D' : (locked ? '#FF3366' : '#FFE600');
      drawText(ctx, sigText, 180, 212, 9, sigCol, 'center', '#121024');

      // Completed Burger on left side of pass counter (slides forward when rung!)
      var burgerX = 96 - Math.round(task.traySlide * 18);
      var burgerY = 304 - Math.round(task.traySlide * 10);
      ctx.save();
      ctx.translate(burgerX, burgerY);
      ctx.scale(0.68, 0.68);
      drawPixelBurger(ctx, 0, 0, true, 'ketchup', true, 0);
      ctx.restore();

      // Expanding stepped pixel-circle ring shockwaves on valid ring (zero ctx.arc)
      for (var w = 0; w < task.ringWaves.length; w++) {
        var wv = task.ringWaves[w];
        pxStrokeCircle(
          ctx,
          216,
          336,
          Math.max(4, Math.round(wv.r)),
          'rgba(0, 255, 157, ' + clamp(wv.alpha, 0, 1).toFixed(2) + ')',
          4
        );
      }

      // Classic Chrome/Gold Pixel Service Bell (right-center, huge touch target)
      var bellCx = 216;
      var bellBaseY = 374;
      var pressOffset = Math.round(task.bellPress * 8);
      var bellGlow = lightOn && !locked && !task.rung;

      pxContactShadow(ctx, bellCx, bellBaseY + 12, 66, 10);

      if (bellGlow) {
        var pulseW = Math.round(Math.sin(animTime * 14) * 5);
        pxDitherRadial(ctx, bellCx, bellBaseY - 28, 66 + pulseW, 'rgba(255, 230, 0, 0.28)', 0.55);
      }

      // Top plunger button
      ctx.fillStyle = '#090A14';
      ctx.fillRect(bellCx - 16, bellBaseY - 72 + pressOffset, 32, 16);
      ctx.fillStyle = locked ? '#FF3366' : '#00F0FF';
      ctx.fillRect(bellCx - 12, bellBaseY - 68 + pressOffset, 24, 10);

      // Dome body
      var domeMain = locked ? '#8C2D46' : (lightOn ? '#FFE600' : '#B5A848');
      var domeHi = locked ? '#C94B6B' : (lightOn ? '#FFF8B0' : '#DED37C');
      ctx.fillStyle = '#090A14';
      ctx.fillRect(bellCx - 42, bellBaseY - 58, 84, 14);
      ctx.fillRect(bellCx - 54, bellBaseY - 46, 108, 36);
      ctx.fillStyle = domeMain;
      ctx.fillRect(bellCx - 38, bellBaseY - 54, 76, 12);
      ctx.fillRect(bellCx - 50, bellBaseY - 42, 100, 30);
      // Specular pixel highlight
      ctx.fillStyle = domeHi;
      ctx.fillRect(bellCx - 34, bellBaseY - 48, 22, 8);
      ctx.fillRect(bellCx - 42, bellBaseY - 38, 12, 18);

      // Heavy dark base
      ctx.fillStyle = '#090A14';
      ctx.fillRect(bellCx - 62, bellBaseY - 12, 124, 22);
      ctx.fillStyle = '#2A3154';
      ctx.fillRect(bellCx - 58, bellBaseY - 8, 116, 14);
      ctx.fillStyle = '#53629E';
      ctx.fillRect(bellCx - 54, bellBaseY - 6, 108, 4);

      // Big Tap CTA Banner at bottom
      var ctaFill = lightOn ? '#123D30' : (locked ? '#3A1527' : '#1B1E38');
      var ctaBorder = lightOn ? '#00FF9D' : (locked ? '#FF3366' : '#3E487A');
      drawBox(ctx, 44, 418, 272, 62, ctaFill, ctaBorder, '#090A14');
      drawText(
        ctx,
        lightOn ? 'ZİLE HEMEN DOKUN!' : (locked ? 'ERKEN BASTIN!' : 'HAZIRLAN...'),
        180,
        441,
        13,
        lightOn ? '#00FF9D' : (locked ? '#FF3366' : '#FFE600'),
        'center',
        '#090A14'
      );
      drawText(
        ctx,
        lightOn ? 'NE KADAR HIZLI = +8 HIZ BONUSU!' : 'ERKEN BASARSAN ZİL KİLİTLENİR!',
        180,
        463,
        8,
        '#D4DCFA',
        'center',
        '#090A14'
      );
    }

    function renderPlayfield(ctx) {
      var spec = roundSpecs[currentRound];
      var meta = TASK_META[spec.type];
      var localSt = ensurePlayerState(localPlayerId);

      // Outer Playfield Box (y: 74..508)
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, '#121324', '#333C6B', '#090A14');

      // Task Header Strip (y: 78..112)
      drawText(ctx, meta.title, 22, 89, 12, meta.accent, 'left', '#090A14');
      drawText(ctx, taskTimeLeft.toFixed(1) + 's', 338, 89, 12, taskTimeLeft <= 1.4 ? '#FF3366' : '#FFE600', 'right', '#090A14');
      drawText(ctx, meta.instruction, 180, 106, 8, '#F4F6FF', 'center', '#090A14');

      // Thin 5-second neon round timer bar between header and stage (y: 112..116)
      var tRatio = clamp(taskTimeLeft / roundLen, 0, 1);
      var barCol = tRatio > 0.45 ? '#00FF9D' : (tRatio > 0.22 ? '#FFE600' : '#FF3366');
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(STAGE_X, 112, STAGE_W, 4);
      ctx.fillStyle = barCol;
      ctx.fillRect(STAGE_X, 112, Math.round(STAGE_W * tRatio), 4);

      // Clipped Kitchen Stage (x: 18..342, y: 116..500)
      ctx.save();
      ctx.beginPath();
      ctx.rect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      ctx.clip();

      renderKitchenBackground(ctx);

      if (spec.type === TASK_CHOP) {
        renderChopTask(ctx);
      } else if (spec.type === TASK_PAN) {
        renderPanTask(ctx);
      } else if (spec.type === TASK_SAUCE) {
        renderSauceTask(ctx);
      } else {
        renderBellTask(ctx);
      }

      // Render stage particles
      for (var i = 0; i < stageParticles.length; i++) {
        var pt = stageParticles[i];
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Local completion / fail overlay badge (compact, keeps kitchen visible!)
      if (started && localSt.status === 'done') {
        drawBox(ctx, 44, 150, 272, 74, 'rgba(18, 56, 46, 0.94)', '#00FF9D', '#090A14');
        drawText(ctx, meta.winText, 180, 173, 12, '#00FF9D', 'center', '#090A14');
        var detail = '+' + BASE_POINTS + ' TABAN';
        if (localSt.lastSpeedBonus > 0) detail += '  +' + localSt.lastSpeedBonus + ' HIZ';
        if (localSt.lastComboBonus > 0) detail += '  +' + localSt.lastComboBonus + ' KOMBO';
        drawText(ctx, detail, 180, 194, 9, '#FFE600', 'center', '#090A14');
        drawText(ctx, 'SONRAKİ GÖREV BEKLENİYOR...', 180, 211, 8, '#B8FFE3', 'center');
      } else if (started && localSt.status === 'fail') {
        drawBox(ctx, 56, 156, 248, 64, 'rgba(58, 18, 36, 0.94)', '#FF3366', '#090A14');
        drawText(ctx, meta.failText, 180, 179, 13, '#FF3366', 'center', '#090A14');
        drawText(ctx, 'KOMBO SIFIRLANDI! HAZIRLAN...', 180, 202, 8, '#FFD1DE', 'center');
      }

      // Brief New-Round transition callout
      if (started && bannerFlash > 0.08 && currentRound > 0) {
        ctx.globalAlpha = clamp(bannerFlash * 1.7, 0, 1);
        drawBox(ctx, 52, 266, 256, 60, '#1B1E38', '#FFE600', '#090A14');
        drawText(ctx, 'YENİ GÖREV! TUR ' + (currentRound + 1) + '/' + ROUND_COUNT, 180, 286, 10, '#FFE600', 'center', '#090A14');
        drawText(ctx, meta.title, 180, 308, 14, meta.accent, 'center', '#090A14');
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // Inner stage frame border
      ctx.strokeStyle = '#2E3660';
      ctx.lineWidth = 2;
      ctx.strokeRect(STAGE_X + 1, STAGE_Y + 1, STAGE_W - 2, STAGE_H - 2);
    }

    function renderBottomCards(ctx) {
      // Compute live ranking
      var sorted = players.slice().sort(function (a, b) {
        return (b.score || 0) - (a.score || 0);
      });
      var rankMap = {};
      for (var r = 0; r < sorted.length; r++) {
        rankMap[sorted[r].id] = r + 1;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP;
        var pl = players[i];
        if (!pl) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#121324', '#262D4F', '#090A14');
          drawText(ctx, 'BOŞ', cx + CARD_W / 2, CARD_Y + CARD_H / 2, 10, '#4E5888', 'center');
          continue;
        }

        var st = ensurePlayerState(pl.id);
        var rank = rankMap[pl.id] || (i + 1);
        var isDone = st.status === 'done';
        var isFail = st.status === 'fail';

        var cardBorder = pl.isLocal
          ? '#FFE600'
          : (isDone ? '#00FF9D' : (isFail ? '#FF3366' : '#3A4478'));
        var cardFill = st.cardFlash > 0.14
          ? (isFail ? '#36162A' : '#163834')
          : '#1B1E38';

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top row (y = 527 -> 13px from top border 514): Rank & Status/Delta
        var rankCol = rank === 1 ? '#FFE600' : (rank === 2 ? '#00F0FF' : '#9AA6D1');
        drawText(ctx, '#' + rank, cx + 16, CARD_Y + 13, 9, rankCol, 'center', '#090A14');

        var badgeTxt = isDone
          ? ('+' + (st.lastDelta || BASE_POINTS))
          : (isFail ? 'X' : (Math.round(st.progress * 100) + '%'));
        var badgeCol = isDone ? '#00FF9D' : (isFail ? '#FF3366' : (pl.color || '#FF9933'));
        drawText(ctx, badgeTxt, cx + 59, CARD_Y + 13, 9, badgeCol, 'center', '#090A14');

        // Avatar (26x26) via api.drawAvatar using p.avatarId
        var avSize = 26;
        var avX = Math.round(cx + (CARD_W - avSize) / 2);
        var avY = CARD_Y + 23;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, avSize);
        }

        // Live Combo Streak Pill (right of avatar when streak >= 2)
        if (st.streak >= 2) {
          drawBox(ctx, cx + 56, CARD_Y + 25, 22, 16, '#2E1E10', '#FFE600');
          drawText(ctx, 'x' + st.streak, cx + 67, CARD_Y + 33, 8, '#FFE600', 'center');
        }

        // Player Name truncated strictly to 7 chars (y = 576)
        var cleanName = String(pl.name || '').slice(0, 7);
        drawText(ctx, cleanName, cx + CARD_W / 2, CARD_Y + 62, 9, pl.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Live Score (y = 593)
        var scoreCol = st.scoreFlash > 0.1 ? '#00FF9D' : (pl.color || '#FFFFFF');
        drawText(ctx, String(pl.score || 0), cx + CARD_W / 2, CARD_Y + 79, 12, scoreCol, 'center', '#090A14');

        // Live Kitchen Progress Bar (y: 605..615, bottom margin 11px to 626)
        var pbX = cx + 7;
        var pbY = CARD_Y + 91;
        var pbW = CARD_W - 14; // 68px
        var pbH = 10;
        var fillW = Math.round((pbW - 2) * clamp(st.progress, 0, 1));
        var barCol = isDone ? '#00FF9D' : (isFail ? '#FF3366' : (pl.color || '#FFE600'));

        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(pbX, pbY, pbW, pbH);
        ctx.fillStyle = '#252B4D';
        ctx.fillRect(pbX + 1, pbY + 1, pbW - 2, pbH - 2);
        if (fillW > 0) {
          ctx.fillStyle = barCol;
          ctx.fillRect(pbX + 1, pbY + 1, fillW, pbH - 2);
        }
        // Subtle progress dividers
        ctx.fillStyle = 'rgba(11, 12, 24, 0.5)';
        ctx.fillRect(pbX + 17, pbY + 1, 1, pbH - 2);
        ctx.fillRect(pbX + 34, pbY + 1, 1, pbH - 2);
        ctx.fillRect(pbX + 51, pbY + 1, 1, pbH - 2);
      }
    }

    function render(ctx) {
      if (destroyed) return;
      enforcePixelCrisp(ctx);
      renderBackdrop(ctx);
      renderTopBanner(ctx);
      renderPlayfield(ctx);
      renderBottomCards(ctx);

      // Subtle full-screen feedback flash
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.34).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (greenFlash > 0) {
        ctx.fillStyle = 'rgba(0, 255, 157, ' + (greenFlash * 0.22).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
    }

    function destroy() {
      destroyed = true;
      pointerDown = false;
      stageParticles = [];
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
      create: createInstance
    });
  }
})();
