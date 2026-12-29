/* Lemon Interactive - Social Box
 * Mini Game 26: Kahve Tasmadan! (Mutfak - 5sn Mikro-Gorev Komedisi)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kahve-tasmadan';
  var GAME_NUMBER = '26';
  var GAME_TITLE = 'Kahve Ta\u015fmadan!';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FF9933';
  var GAME_RULE = '5 saniyelik mutfak krizlerini hatas\u0131z \u00e7\u00f6z! H\u0131z = ekstra puan!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var ROUND_COUNT = 8;
  var ROUND_SECONDS = 5.0;

  // Task type identifiers (4 rotating kitchen/office micro-tasks)
  var TASK_COFFEE = 0; // KAHVE KAPAT: Tap red stove 4 times
  var TASK_TOAST = 1;  // TOST YAKALA: Catch falling toast in mid-air
  var TASK_MILK = 2;   // SUT SIL: Drag finger to wipe 3 milk stains
  var TASK_BOSS = 3;   // EKRAN GIZLE: Swipe game screen right to reveal EXCEL

  var TASK_META = [
    {
      id: TASK_COFFEE,
      title: 'KAHVE KAPAT!',
      instruction: 'KIRMIZI OCA\u011eA 4 KEZ HIZLI DOKUN!',
      accent: '#FF3366',
      failText: 'KAHVE TA\u015eTI!',
      winText: 'KAHVE KURTULDU!'
    },
    {
      id: TASK_TOAST,
      title: 'TOST YAKALA!',
      instruction: 'TOST D\u00dc\u015eERKEN HAVADA DOKUN!',
      accent: '#FFE600',
      failText: 'TOST D\u00dc\u015eT\u00dc!',
      winText: 'NEF\u0130S YAKALAMA!'
    },
    {
      id: TASK_MILK,
      title: 'S\u00dcT S\u0130L!',
      instruction: 'PARMA\u011eINI S\u00dcR\u00dcKLEY\u0130P 3 LEKEY\u0130 S\u0130L!',
      accent: '#00F0FF',
      failText: 'TEZGAH K\u0130RL\u0130!',
      winText: 'TERTEM\u0130Z!'
    },
    {
      id: TASK_BOSS,
      title: 'EKRAN G\u0130ZLE!',
      instruction: 'EKRANI SA\u011eA KAYDIRIP EXCEL A\u00c7!',
      accent: '#00FF9D',
      failText: 'YAKALANDIN!',
      winText: 'PATRON YUTTU!'
    }
  ];

  // Bot difficulty tuning (human reaction delay, work duration, fumble chance)
  var BOT_DIFF = {
    easy: {
      delayMin: 1.05, delayMax: 1.75,
      workMin: 2.00, workMax: 3.15,
      failProb: 0.28,
      toastMin: 2.55, toastMax: 3.90
    },
    normal: {
      delayMin: 0.72, delayMax: 1.25,
      workMin: 1.45, workMax: 2.35,
      failProb: 0.14,
      toastMin: 2.20, toastMax: 3.35
    },
    hard: {
      delayMin: 0.42, delayMax: 0.80,
      workMin: 0.95, workMax: 1.70,
      failProb: 0.05,
      toastMin: 1.98, toastMax: 2.65
    }
  };

  // Layout constants (strictly inside x:[10..350], y:[8..630])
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

  function createLocalPrng(seed) {
    var s = (seed >>> 0) || 262626;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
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

    // Seeded deterministic PRNGs: one for round sequence/layouts, one for bot plans
    var baseSeed = typeof api.seed === 'number' ? api.seed : 26042026;
    var rng = typeof api.rng === 'function' ? api.rng : createLocalPrng(baseSeed);
    var botRng = createLocalPrng(baseSeed ^ 0x5A3C91E7);

    // Build deterministic 8-round schedule (Block 1 starts with KAHVE KAPAT, all 4 types twice)
    var roundSpecs = [];
    function buildRoundSchedule() {
      var block1 = [TASK_COFFEE, TASK_TOAST, TASK_MILK, TASK_BOSS];
      // Light shuffle for slots 1..3 in block 1 so round 1 is always iconic KAHVE KAPAT
      for (var i = 3; i > 1; i--) {
        var j = 1 + Math.floor(rng() * i);
        var tmp = block1[i];
        block1[i] = block1[j];
        block1[j] = tmp;
      }
      var block2 = [TASK_COFFEE, TASK_TOAST, TASK_MILK, TASK_BOSS];
      for (var a = 3; a > 0; a--) {
        var b = Math.floor(rng() * (a + 1));
        var t2 = block2[a];
        block2[a] = block2[b];
        block2[b] = t2;
      }
      // Ensure block2[0] != block1[3] so no back-to-back duplicate
      if (block2[0] === block1[3]) {
        var sw = block2[0];
        block2[0] = block2[1];
        block2[1] = sw;
      }
      var seq = block1.concat(block2);
      for (var r = 0; r < ROUND_COUNT; r++) {
        var type = seq[r];
        var mirror = rng() < 0.5;
        // Pre-compute deterministic task parameters
        var toastVx = (rng() * 2 - 1) * 34; // horizontal drift keeping toast well inside [80..280]
        var stainSpots = mirror
          ? [
              { x: Math.round(92 + rng() * 44), y: Math.round(200 + rng() * 34), rx: 38, ry: 25 },
              { x: Math.round(218 + rng() * 46), y: Math.round(296 + rng() * 34), rx: 40, ry: 26 },
              { x: Math.round(96 + rng() * 52), y: Math.round(396 + rng() * 34), rx: 38, ry: 25 }
            ]
          : [
              { x: Math.round(220 + rng() * 46), y: Math.round(200 + rng() * 34), rx: 38, ry: 25 },
              { x: Math.round(92 + rng() * 48), y: Math.round(296 + rng() * 34), rx: 40, ry: 26 },
              { x: Math.round(212 + rng() * 52), y: Math.round(396 + rng() * 34), rx: 38, ry: 25 }
            ];
        roundSpecs.push({
          index: r,
          type: type,
          toastVx: toastVx,
          stainSpots: stainSpots,
          intensity: r >= 4 ? 1.15 : 1.0
        });
      }
    }
    buildRoundSchedule();

    // Per-player live state across rounds
    var pState = {};
    for (var pi = 0; pi < players.length; pi++) {
      var pl = players[pi];
      pState[pl.id] = {
        progress: 0,      // 0..1 on current round
        status: 'work',   // 'work' | 'done' | 'fail'
        streak: 0,
        lastDelta: 0,
        lastBonus: 0,
        scoreFlash: 0,
        cardFlash: 0,
        scoredRounds: {},
        botPlan: null
      };
    }

    function ensurePlayerState(pid) {
      if (!pState[pid]) {
        pState[pid] = {
          progress: 0,
          status: 'work',
          streak: 0,
          lastDelta: 0,
          lastBonus: 0,
          scoreFlash: 0,
          cardFlash: 0,
          scoredRounds: {},
          botPlan: null
        };
      }
      return pState[pid];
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

    // Visual FX timers
    var bannerFlash = 0;
    var redFlash = 0;
    var greenFlash = 0;
    var lastUrgentTick = -1;
    var lastSyncSent = 0;
    var lastProgSent = 0;
    var lastScrubSfx = 0;
    var lastScrubBurst = 0;

    // Interactive micro-task state (for local player)
    var task = {};
    var pointerActive = false;
    var pointerX = 180;
    var pointerY = 300;
    var lastPointerX = 180;
    var lastPointerY = 300;
    var dragStartX = 0;
    var dragStartSlide = 0;

    // Decorative ambient particles inside stage (steam/suds/sparks)
    var stageParticles = [];

    function spawnStageParticle(x, y, vx, vy, size, color, life) {
      stageParticles.push({
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        size: size,
        color: color,
        life: life,
        maxLife: life
      });
      if (stageParticles.length > 48) {
        stageParticles.shift();
      }
    }

    function calcPoints(remSec) {
      var clamped = clamp(remSec, 0, roundLen);
      var speedBonus = Math.round((clamped / roundLen) * 10);
      return {
        base: 20,
        bonus: speedBonus,
        total: 20 + speedBonus
      };
    }

    function buildBotPlan(botPlayer, spec) {
      var diffKey = botPlayer.difficulty || 'normal';
      var cfg = BOT_DIFF[diffKey] || BOT_DIFF.normal;
      var willFail = botRng() < cfg.failProb;
      var startAt = lerp(cfg.delayMin, cfg.delayMax, botRng());
      var workDur = lerp(cfg.workMin, cfg.workMax, botRng());

      if (spec.type === TASK_TOAST) {
        // Toast pops at 0.65s and reaches apex around 1.92s
        var catchTime = lerp(cfg.toastMin, cfg.toastMax, botRng());
        return {
          type: TASK_TOAST,
          willFail: willFail,
          startAt: 0.72,
          finishAt: clamp(catchTime, 1.95, 4.12),
          failAt: 4.15,
          resolved: false
        };
      }

      if (spec.type === TASK_COFFEE) {
        // 4 discrete taps with human spacing
        var tapTimes = [];
        var tCur = startAt;
        var stepBase = workDur / 4;
        for (var k = 0; k < 4; k++) {
          tCur += stepBase * lerp(0.72, 1.28, botRng());
          tapTimes.push(tCur);
        }
        if (willFail) {
          // Bot only reaches 2 or 3 taps before time runs out
          tapTimes[3] = 99;
          if (botRng() < 0.45) tapTimes[2] = 99;
        } else if (tapTimes[3] > roundLen - 0.18) {
          var scale = (roundLen - 0.28 - startAt) / Math.max(0.4, tapTimes[3] - startAt);
          for (var s = 0; s < 4; s++) {
            tapTimes[s] = startAt + (tapTimes[s] - startAt) * scale;
          }
        }
        return {
          type: TASK_COFFEE,
          willFail: willFail,
          tapTimes: tapTimes,
          finishAt: tapTimes[3],
          resolved: false
        };
      }

      // TASK_MILK or TASK_BOSS: smooth progression with slight organic pauses
      var finishAt = willFail ? 99 : clamp(startAt + workDur, 1.15, roundLen - 0.18);
      var failCap = lerp(0.48, 0.84, botRng());
      return {
        type: spec.type,
        willFail: willFail,
        startAt: startAt,
        finishAt: finishAt,
        workDur: workDur,
        failCap: failCap,
        resolved: false
      };
    }

    function initRound(roundIndex) {
      currentRound = clamp(roundIndex, 0, ROUND_COUNT - 1);
      var spec = roundSpecs[currentRound];
      roundElapsed = 0;
      taskTimeLeft = roundLen;
      lastUrgentTick = -1;
      bannerFlash = 0.55;
      pointerActive = false;
      stageParticles = [];

      // Reset all players' round state and generate bot plans
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id);
        st.progress = 0;
        st.status = 'work';
        st.lastDelta = 0;
        st.lastBonus = 0;
        st.botPlan = pl.isBot ? buildBotPlan(pl, spec) : null;
      }

      // Build micro-task interactive state
      if (spec.type === TASK_COFFEE) {
        task = {
          type: TASK_COFFEE,
          taps: 0,
          targetTaps: 4,
          foamLevel: 0.18,
          knobAngle: 0,
          pressAnim: 0,
          overflowAnim: 0,
          steamTimer: 0
        };
      } else if (spec.type === TASK_TOAST) {
        task = {
          type: TASK_TOAST,
          phase: 'heat', // 'heat' | 'air' | 'caught' | 'dropped'
          launchAt: 0.65,
          toastX: 180,
          toastY: 360,
          toastVx: spec.toastVx,
          toastVy: 0,
          toastRot: 0,
          toastSpin: spec.toastVx >= 0 ? 1.55 : -1.55,
          plateY: 520,
          warnTimer: 0,
          warnText: ''
        };
      } else if (spec.type === TASK_MILK) {
        var stains = [];
        for (var m = 0; m < spec.stainSpots.length; m++) {
          var sp = spec.stainSpots[m];
          stains.push({
            x: sp.x,
            y: sp.y,
            rx: sp.rx,
            ry: sp.ry,
            clean: 0,
            done: false,
            flash: 0
          });
        }
        task = {
          type: TASK_MILK,
          stains: stains,
          cleanedCount: 0,
          spongeX: stains[0].x,
          spongeY: stains[0].y,
          hasTouched: false
        };
      } else {
        task = {
          type: TASK_BOSS,
          slide: 0,
          dragging: false,
          bossApproach: 0,
          bossMood: 'watch' // 'watch' | 'happy' | 'angry'
        };
      }
    }

    function completePlayerRound(pid, remSec, isLocalAction) {
      var st = ensurePlayerState(pid);
      if (st.status !== 'work') return;
      st.status = 'done';
      st.progress = 1;
      st.streak += 1;

      var pts = calcPoints(remSec);
      st.lastDelta = pts.total;
      st.lastBonus = pts.bonus;
      st.scoreFlash = 0.9;
      st.cardFlash = 0.9;

      var roundKey = 'r_' + currentRound;
      if (!st.scoredRounds[roundKey]) {
        st.scoredRounds[roundKey] = true;
        if (isHost || isLocalAction) {
          if (typeof api.addScore === 'function') {
            api.addScore(pid, pts.total);
          }
        }
      }

      if (isLocalAction) {
        greenFlash = 0.35;
        if (st.streak >= 2 && api.sfx && api.sfx.combo) {
          api.sfx.combo(st.streak);
        } else if (api.sfx && api.sfx.good) {
          api.sfx.good();
        }
        if (api.burst) {
          api.burst(180, 290, '#00FF9D', 22);
          api.burst(180, 290, '#FFE600', 14);
        }
        if (api.popup) {
          api.popup(180, 245, '+' + pts.total + ' PUAN!', '#00FF9D');
          if (pts.bonus > 0) {
            api.popup(180, 275, 'HIZ +' + pts.bonus, '#FFE600');
          }
        }
        if (api.shake) api.shake(5);

        if (typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'task_done',
            round: currentRound,
            remSec: Number(remSec.toFixed(2)),
            delta: pts.total
          });
        }
      } else {
        // Subtle card spark when bot/remote finishes
        var idx = -1;
        for (var i = 0; i < players.length; i++) {
          if (players[i].id === pid) {
            idx = i;
            break;
          }
        }
        if (idx >= 0 && api.burst) {
          var cx = 10 + idx * CARD_STEP + CARD_W / 2;
          var pl = players[idx];
          api.burst(cx, CARD_Y + 26, (pl && pl.color) || '#00FF9D', 7);
        }
      }
    }

    function failPlayerRound(pid, isLocalAction) {
      var st = ensurePlayerState(pid);
      if (st.status !== 'work') return;
      st.status = 'fail';
      st.streak = 0;
      st.lastDelta = 0;
      st.lastBonus = 0;
      st.cardFlash = 0.7;

      if (isLocalAction) {
        redFlash = 0.45;
        if (api.sfx && api.sfx.bad) api.sfx.bad();
        if (api.shake) api.shake(10);
        if (api.burst) api.burst(180, 300, '#FF3366', 18);
        var meta = TASK_META[task.type] || TASK_META[0];
        if (api.popup) api.popup(180, 260, meta.failText, '#FF3366');
        if (task.type === TASK_BOSS) {
          task.bossMood = 'angry';
        } else if (task.type === TASK_COFFEE) {
          task.overflowAnim = 1;
        }
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'task_fail', round: currentRound });
        }
      }
    }

    function finalizeCurrentRound() {
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensurePlayerState(pl.id);
        if (st.status === 'work') {
          failPlayerRound(pl.id, pl.id === localPlayerId);
        }
      }
    }

    function sendProgressThrottled(progress) {
      if (typeof api.sendAction !== 'function') return;
      if (animTime - lastProgSent < 0.16) return;
      lastProgSent = animTime;
      api.sendAction({
        type: 'task_prog',
        round: currentRound,
        progress: Number(clamp(progress, 0, 1).toFixed(2))
      });
    }

    // Initialize Round 0 immediately so render(ctx) looks complete during 3-2-1 countdown
    initRound(0);

    function start() {
      started = true;
      finished = false;
      elapsed = 0;
      currentTimeLeft = duration;
      initRound(0);
      if (api.sfx && api.sfx.start) api.sfx.start();
    }

    function updateBots(dt) {
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var st = ensurePlayerState(pl.id);
        var plan = st.botPlan;
        if (!plan || st.status !== 'work') continue;

        if (plan.type === TASK_TOAST) {
          if (roundElapsed < 0.65) {
            st.progress = (roundElapsed / 0.65) * 0.18;
          } else if (roundElapsed < 1.92) {
            st.progress = 0.18 + ((roundElapsed - 0.65) / 1.27) * 0.34;
          } else if (!plan.willFail && roundElapsed >= plan.finishAt) {
            completePlayerRound(pl.id, Math.max(0.05, roundLen - roundElapsed), false);
          } else if (plan.willFail && roundElapsed >= plan.failAt) {
            failPlayerRound(pl.id, false);
          } else {
            st.progress = 0.52 + clamp((roundElapsed - 1.92) / 2.2, 0, 0.35);
          }
        } else if (plan.type === TASK_COFFEE) {
          var doneTaps = 0;
          for (var t = 0; t < 4; t++) {
            if (roundElapsed >= plan.tapTimes[t]) doneTaps++;
          }
          st.progress = doneTaps / 4;
          if (!plan.willFail && doneTaps >= 4) {
            completePlayerRound(pl.id, Math.max(0.05, roundLen - roundElapsed), false);
          }
        } else {
          // TASK_MILK or TASK_BOSS
          if (roundElapsed < plan.startAt) {
            st.progress = 0;
          } else if (!plan.willFail && roundElapsed >= plan.finishAt) {
            completePlayerRound(pl.id, Math.max(0.05, roundLen - roundElapsed), false);
          } else {
            var span = Math.max(0.4, plan.workDur);
            var raw = clamp((roundElapsed - plan.startAt) / span, 0, 1);
            // Smoothstep + tiny human stutter
            var eased = raw * raw * (3 - 2 * raw);
            if (plan.willFail) {
              st.progress = Math.min(plan.failCap, eased * plan.failCap);
            } else {
              st.progress = Math.min(0.96, eased);
            }
          }
        }
      }

      // Host periodically broadcasts bot status so remote multiplayer clients stay synced
      if (isHost && typeof api.broadcastPublic === 'function' && animTime - lastSyncSent >= 0.25) {
        lastSyncSent = animTime;
        var snap = [];
        for (var k = 0; k < players.length; k++) {
          var p = players[k];
          if (!p.isBot) continue;
          var ps = ensurePlayerState(p.id);
          snap.push({
            id: p.id,
            p: Number(ps.progress.toFixed(2)),
            s: ps.status,
            d: ps.lastDelta
          });
        }
        if (snap.length > 0) {
          api.broadcastPublic({ type: 'bot_sync', round: currentRound, bots: snap });
        }
      }
    }

    function updateLocalTask(dt) {
      var localSt = ensurePlayerState(localPlayerId);

      if (task.type === TASK_COFFEE) {
        if (task.pressAnim > 0) task.pressAnim = Math.max(0, task.pressAnim - dt * 4.5);

        if (localSt.status === 'work') {
          var heatFactor = 1 - task.taps * 0.16;
          var riseRate = (0.165 + (roundElapsed / roundLen) * 0.12) * heatFactor;
          task.foamLevel = clamp(task.foamLevel + riseRate * dt, 0.14, 1.0);
          task.steamTimer -= dt;
          if (task.steamTimer <= 0) {
            task.steamTimer = lerp(0.06, 0.16, task.taps / 4);
            spawnStageParticle(
              180 + (Math.random() - 0.5) * 46,
              195 - task.foamLevel * 28,
              (Math.random() - 0.5) * 18,
              -42 - Math.random() * 28,
              5 + Math.floor(Math.random() * 5),
              task.foamLevel > 0.72 ? '#FFE600' : '#F4F6FF',
              0.55
            );
          }
        } else if (localSt.status === 'done') {
          task.foamLevel = Math.max(0.10, task.foamLevel - dt * 0.65);
        } else {
          task.foamLevel = 1.0;
          task.overflowAnim = Math.min(1, task.overflowAnim + dt * 2.4);
        }
      } else if (task.type === TASK_TOAST) {
        if (task.warnTimer > 0) task.warnTimer = Math.max(0, task.warnTimer - dt);

        if (task.phase === 'heat') {
          if (roundElapsed >= task.launchAt) {
            task.phase = 'air';
            task.toastX = 180;
            task.toastY = 355;
            task.toastVy = -275;
            if (api.sfx && api.sfx.tap) api.sfx.tap();
            if (api.burst) api.burst(180, 355, '#FFE600', 10);
            if (localSt.status === 'work') {
              localSt.progress = 0.25;
              sendProgressThrottled(0.25);
            }
          } else if (localSt.status === 'work') {
            localSt.progress = (roundElapsed / task.launchAt) * 0.2;
          }
        } else if (task.phase === 'air') {
          // Cartoon hang-time gravity: crisper rise, floatier readable fall
          var grav = task.toastVy < 0 ? 210 : 125;
          task.toastVy += grav * dt;
          task.toastX += task.toastVx * dt;
          task.toastY += task.toastVy * dt;
          task.toastRot += task.toastSpin * dt;

          // Keep toast safely inside horizontal playfield walls
          if (task.toastX < 74) {
            task.toastX = 74;
            task.toastVx = Math.abs(task.toastVx);
          } else if (task.toastX > 286) {
            task.toastX = 286;
            task.toastVx = -Math.abs(task.toastVx);
          }

          if (localSt.status === 'work') {
            if (task.toastVy >= -20) {
              localSt.progress = Math.max(localSt.progress, 0.55);
            }
          }

          // Dropped on counter floor
          if (task.toastY >= 452) {
            task.toastY = 452;
            task.phase = 'dropped';
            if (localSt.status === 'work') {
              failPlayerRound(localPlayerId, true);
            }
          }
        } else if (task.phase === 'caught') {
          task.plateY = lerp(task.plateY, task.toastY + 26, Math.min(1, dt * 14));
          task.toastRot = lerp(task.toastRot, 0, Math.min(1, dt * 10));
        }
      } else if (task.type === TASK_MILK) {
        for (var m = 0; m < task.stains.length; m++) {
          if (task.stains[m].flash > 0) {
            task.stains[m].flash = Math.max(0, task.stains[m].flash - dt * 2.5);
          }
        }
      } else if (task.type === TASK_BOSS) {
        task.bossApproach = clamp(roundElapsed / roundLen, 0, 1);
        if (localSt.status === 'done') {
          task.slide = lerp(task.slide, 1, Math.min(1, dt * 14));
          task.bossMood = 'happy';
        } else if (localSt.status === 'fail') {
          task.bossMood = 'angry';
        } else if (!task.dragging && task.slide > 0 && task.slide < 0.88) {
          // Gentle spring drift only slightly so short swipes stay forgiving
          task.slide = Math.max(0, task.slide - dt * 0.14);
          localSt.progress = task.slide;
        }
      }
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(dt, 0.1);
      animTime += safeDt;

      // Update ambient stage particles even during preview
      for (var p = stageParticles.length - 1; p >= 0; p--) {
        var sp = stageParticles[p];
        sp.x += sp.vx * safeDt;
        sp.y += sp.vy * safeDt;
        sp.life -= safeDt;
        if (sp.life <= 0) stageParticles.splice(p, 1);
      }

      if (!started || finished) return;

      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
        elapsed = clamp(duration - currentTimeLeft, 0, duration);
      } else {
        elapsed = clamp(elapsed + safeDt, 0, duration);
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      if (bannerFlash > 0) bannerFlash = Math.max(0, bannerFlash - safeDt * 1.8);
      if (redFlash > 0) redFlash = Math.max(0, redFlash - safeDt * 1.6);
      if (greenFlash > 0) greenFlash = Math.max(0, greenFlash - safeDt * 1.8);

      // Tick per-player flash timers
      for (var key in pState) {
        if (Object.prototype.hasOwnProperty.call(pState, key)) {
          var ps = pState[key];
          if (ps.scoreFlash > 0) ps.scoreFlash = Math.max(0, ps.scoreFlash - safeDt * 1.2);
          if (ps.cardFlash > 0) ps.cardFlash = Math.max(0, ps.cardFlash - safeDt * 1.4);
        }
      }

      // Check round boundary (8 exact 5-second rounds)
      if (elapsed >= duration) {
        finalizeCurrentRound();
        finished = true;
        if (api.sfx && api.sfx.win) api.sfx.win();
        if (typeof api.finish === 'function') api.finish();
        return;
      }

      var targetRound = Math.min(ROUND_COUNT - 1, Math.floor(elapsed / roundLen));
      if (targetRound !== currentRound) {
        finalizeCurrentRound();
        initRound(targetRound);
        if (api.sfx && api.sfx.tap) api.sfx.tap();
      }

      roundElapsed = clamp(elapsed - currentRound * roundLen, 0, roundLen);
      taskTimeLeft = Math.max(0, roundLen - roundElapsed);

      // Urgent countdown tick on final 1.5s if local player still working
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status === 'work' && taskTimeLeft <= 1.5 && taskTimeLeft > 0.05) {
        var tickBucket = Math.ceil(taskTimeLeft * 2);
        if (tickBucket !== lastUrgentTick) {
          lastUrgentTick = tickBucket;
          if (api.sfx && api.sfx.tick) api.sfx.tick();
        }
      }

      updateLocalTask(safeDt);
      updateBots(safeDt);
    }

    // ---- Micro-Task Input Handlers ----

    function handleCoffeeTap(x, y) {
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status !== 'work') return;

      // Huge generous touch zone covering red stove dial, burner, and cezve
      var inButton = x >= 24 && x <= 336 && y >= 220 && y <= 496;
      if (!inButton) return;

      task.taps = Math.min(task.targetTaps, task.taps + 1);
      task.knobAngle = task.taps * (Math.PI / 8);
      task.pressAnim = 1.0;
      task.foamLevel = Math.max(0.14, task.foamLevel - 0.14);

      var prog = task.taps / task.targetTaps;
      localSt.progress = prog;

      if (api.sfx && api.sfx.tap) api.sfx.tap();
      if (api.shake) api.shake(3);
      if (api.burst) api.burst(180, 408, task.taps >= 4 ? '#00FF9D' : '#FF9933', 9);
      if (api.popup && task.taps < task.targetTaps) {
        api.popup(180, 344, task.taps + '/4!', '#FFE600');
      }

      if (task.taps >= task.targetTaps) {
        completePlayerRound(localPlayerId, taskTimeLeft, true);
      } else {
        sendProgressThrottled(prog);
      }
    }

    function handleToastTap(x, y) {
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status !== 'work') return;

      if (task.phase === 'heat') {
        task.warnTimer = 0.5;
        task.warnText = 'FIRLAMASINI BEKLE!';
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        return;
      }
      if (task.phase !== 'air') return;

      // If still rising fast, warn gently instead of punishing
      if (task.toastVy < -28) {
        task.warnTimer = 0.45;
        task.warnText = 'D\u00dc\u015eERKEN DOKUN!';
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        return;
      }

      // Generous 72px hit radius (144x144 touch target!) around falling toast
      var dx = x - task.toastX;
      var dy = y - task.toastY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 76) {
        task.phase = 'caught';
        task.plateY = task.toastY + 62;
        completePlayerRound(localPlayerId, taskTimeLeft, true);
      } else {
        task.warnTimer = 0.35;
        task.warnText = 'TOSTA DOKUN!';
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        if (api.burst) api.burst(x, y, '#FF3366', 5);
      }
    }

    function scrubMilkAt(x, y, moveDist) {
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status !== 'work') return;

      task.hasTouched = true;
      task.spongeX = clamp(x, STAGE_X + 22, STAGE_X + STAGE_W - 22);
      task.spongeY = clamp(y, STAGE_Y + 22, STAGE_Y + STAGE_H - 22);

      var touchedAny = false;
      var sumClean = 0;

      for (var i = 0; i < task.stains.length; i++) {
        var st = task.stains[i];
        if (st.done) {
          sumClean += 1;
          continue;
        }
        var dx = x - st.x;
        var dy = y - st.y;
        // Generous elliptical scrub zone
        var norm = (dx * dx) / ((st.rx + 28) * (st.rx + 28)) + (dy * dy) / ((st.ry + 28) * (st.ry + 28));
        if (norm <= 1.0) {
          touchedAny = true;
          var add = moveDist <= 0 ? 0.24 : Math.min(0.45, moveDist * 0.0115);
          st.clean = clamp(st.clean + add, 0, 1);
          if (st.clean >= 1.0 && !st.done) {
            st.done = true;
            st.flash = 1.0;
            task.cleanedCount += 1;
            if (api.burst) api.burst(st.x, st.y, '#00F0FF', 12);
            if (api.popup && task.cleanedCount < 3) {
              api.popup(st.x, st.y - 16, task.cleanedCount + '/3 S\u0130L\u0130ND\u0130!', '#00F0FF');
            }
            if (task.cleanedCount < 3 && api.sfx && api.sfx.combo) {
              api.sfx.combo(task.cleanedCount);
            }
          }
        }
        sumClean += st.clean;
      }

      if (touchedAny) {
        if (animTime - lastScrubSfx > 0.11) {
          lastScrubSfx = animTime;
          if (api.sfx && api.sfx.tap) api.sfx.tap();
        }
        if (animTime - lastScrubBurst > 0.08) {
          lastScrubBurst = animTime;
          spawnStageParticle(
            task.spongeX + (Math.random() - 0.5) * 24,
            task.spongeY + (Math.random() - 0.5) * 18,
            (Math.random() - 0.5) * 40,
            -25 - Math.random() * 25,
            4 + Math.floor(Math.random() * 4),
            '#00F0FF',
            0.35
          );
        }
      }

      var prog = sumClean / task.stains.length;
      localSt.progress = prog;

      if (task.cleanedCount >= task.stains.length) {
        completePlayerRound(localPlayerId, taskTimeLeft, true);
      } else if (touchedAny) {
        sendProgressThrottled(prog);
      }
    }

    function updateBossSlide(x) {
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status !== 'work') return;
      var dx = x - dragStartX;
      var nextSlide = clamp(dragStartSlide + dx / 170, 0, 1);
      if (nextSlide > task.slide + 0.06 && animTime - lastScrubSfx > 0.12) {
        lastScrubSfx = animTime;
        if (api.sfx && api.sfx.tap) api.sfx.tap();
      }
      task.slide = nextSlide;
      localSt.progress = nextSlide;
      if (task.slide >= 0.86) {
        task.slide = 1.0;
        task.dragging = false;
        completePlayerRound(localPlayerId, taskTimeLeft, true);
      } else {
        sendProgressThrottled(nextSlide);
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || finished) return;
      if (playerId && playerId !== localPlayerId) return;

      pointerActive = true;
      pointerX = x;
      pointerY = y;
      lastPointerX = x;
      lastPointerY = y;

      if (task.type === TASK_COFFEE) {
        handleCoffeeTap(x, y);
      } else if (task.type === TASK_TOAST) {
        handleToastTap(x, y);
      } else if (task.type === TASK_MILK) {
        if (y >= FIELD_Y && y <= FIELD_Y + FIELD_H) {
          scrubMilkAt(x, y, 0);
        }
      } else if (task.type === TASK_BOSS) {
        var localSt = ensurePlayerState(localPlayerId);
        if (localSt.status === 'work' && y >= FIELD_Y && y <= FIELD_Y + FIELD_H) {
          task.dragging = true;
          dragStartX = x;
          dragStartSlide = task.slide;
        }
      }
    }

    function onPointerMove(x, y, playerId) {
      if (destroyed || !started || finished) return;
      if (playerId && playerId !== localPlayerId) return;
      if (!pointerActive) return;

      var dx = x - lastPointerX;
      var dy = y - lastPointerY;
      var dist = Math.sqrt(dx * dx + dy * dy);
      pointerX = x;
      pointerY = y;
      lastPointerX = x;
      lastPointerY = y;

      if (task.type === TASK_MILK) {
        scrubMilkAt(x, y, dist);
      } else if (task.type === TASK_BOSS && task.dragging) {
        updateBossSlide(x);
      }
    }

    function onPointerUp(x, y, playerId) {
      if (playerId && playerId !== localPlayerId) return;
      pointerActive = false;
      if (task.type === TASK_BOSS) {
        task.dragging = false;
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || finished) return;
      var k = String(key || '').toLowerCase();
      var localSt = ensurePlayerState(localPlayerId);
      if (localSt.status !== 'work') return;

      if (task.type === TASK_COFFEE && (k === ' ' || k === 'enter' || k === 'arrowdown')) {
        handleCoffeeTap(180, 410);
      } else if (task.type === TASK_TOAST && (k === ' ' || k === 'enter' || k === 'arrowup')) {
        handleToastTap(task.toastX, task.toastY);
      } else if (task.type === TASK_MILK && (k === ' ' || k === 'enter' || k === 'arrowright' || k === 'd')) {
        // Keyboard helper wipes next dirty stain cleanly
        for (var i = 0; i < task.stains.length; i++) {
          if (!task.stains[i].done) {
            scrubMilkAt(task.stains[i].x, task.stains[i].y, 46);
            break;
          }
        }
      } else if (task.type === TASK_BOSS && (k === 'arrowright' || k === 'd' || k === ' ')) {
        dragStartX = 100;
        dragStartSlide = task.slide;
        updateBossSlide(156);
      }
    }

    function onRemoteAction(playerId, action) {
      if (!action || !playerId || playerId === localPlayerId) return;
      if (typeof action.round === 'number' && action.round !== currentRound) return;

      var st = ensurePlayerState(playerId);
      if (action.type === 'task_prog') {
        if (st.status === 'work') {
          st.progress = clamp(Number(action.progress) || 0, 0, 0.99);
        }
      } else if (action.type === 'task_done') {
        var rem = typeof action.remSec === 'number' ? action.remSec : taskTimeLeft;
        completePlayerRound(playerId, rem, false);
      } else if (action.type === 'task_fail') {
        failPlayerRound(playerId, false);
      }
    }

    function onPrivateData() {
      // No secret hidden state needed for this fast-paced party game
    }

    function onPublicData(payload) {
      if (!payload || isHost) return;
      if (payload.type === 'bot_sync' && payload.round === currentRound && Array.isArray(payload.bots)) {
        for (var i = 0; i < payload.bots.length; i++) {
          var b = payload.bots[i];
          var st = ensurePlayerState(b.id);
          st.progress = clamp(Number(b.p) || 0, 0, 1);
          if (b.s === 'done' && st.status === 'work') {
            st.status = 'done';
            st.lastDelta = b.d || 20;
            st.scoreFlash = 0.7;
            st.cardFlash = 0.7;
          } else if (b.s === 'fail' && st.status === 'work') {
            st.status = 'fail';
            st.cardFlash = 0.6;
          }
        }
      }
    }

    // ---- 32-Bit Modern Pixel Art Renderers ----

    function renderBackdrop(ctx) {
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle kitchen/arcade pixel grid texture
      ctx.fillStyle = '#121324';
      for (var gy = 8; gy < LOGICAL_H; gy += 16) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }
      for (var gx = 10; gx < LOGICAL_W; gx += 16) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
    }

    function renderTopBanner(ctx) {
      var meta = TASK_META[task.type] || TASK_META[0];
      var localSt = ensurePlayerState(localPlayerId);
      var urgent = started && localSt.status === 'work' && taskTimeLeft <= 1.5;
      var pulse = urgent && Math.floor(animTime * 10) % 2 === 0;

      var borderCol = bannerFlash > 0.2
        ? '#FFE600'
        : pulse
          ? '#FF3366'
          : meta.accent;

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', borderCol, '#090A14');

      // Left: Round Counter & Streak (y: 25 & 49 -> >= 15px from borders)
      drawBox(ctx, 18, 16, 84, 20, '#121324', '#38406E');
      drawText(ctx, 'G\u00d6REV ' + (currentRound + 1) + '/' + ROUND_COUNT, 60, 26, 9, '#FFE600', 'center', '#090A14');

      var streakText = localSt.streak >= 2 ? ('SER\u0130 x' + localSt.streak) : 'MUTFAK';
      var streakCol = localSt.streak >= 2 ? '#00FF9D' : '#9AA6D1';
      drawText(ctx, streakText, 60, 50, 9, streakCol, 'center', '#090A14');

      // Center: Task Title & 5s Micro-Countdown Bar
      drawText(ctx, meta.title, 184, 26, 13, meta.accent, 'center', '#090A14');

      var barX = 112;
      var barY = 42;
      var barW = 144;
      var barH = 12;
      var ratio = clamp(taskTimeLeft / roundLen, 0, 1);
      var barCol = ratio > 0.5 ? '#00FF9D' : (ratio > 0.28 ? '#FF9933' : '#FF3366');

      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#2B3157';
      ctx.fillRect(barX + 1, barY + 1, barW - 2, barH - 2);
      ctx.fillStyle = barCol;
      ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * ratio), barH - 4);
      // Gloss strip on bar
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * ratio), 2);

      // Right: 5.0s Task Numeric Timer + Total Match Time
      var secStr = taskTimeLeft.toFixed(1) + 's';
      drawText(ctx, secStr, 304, 28, 14, pulse ? '#FF3366' : '#F4F6FF', 'center', '#090A14');
      drawText(ctx, 'TOP ' + Math.ceil(currentTimeLeft) + 's', 304, 50, 9, '#9AA6D1', 'center', '#090A14');
    }

    function renderKitchenWall(ctx, counterY) {
      // Crisp pixel tile kitchen backsplash
      ctx.fillStyle = '#181C36';
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, counterY - STAGE_Y);

      var tileW = 27;
      var tileH = 22;
      for (var ty = STAGE_Y; ty < counterY; ty += tileH) {
        var rowIdx = Math.floor((ty - STAGE_Y) / tileH);
        var offset = (rowIdx % 2) * 13;
        for (var tx = STAGE_X - offset; tx < STAGE_X + STAGE_W; tx += tileW) {
          var drawX = Math.max(STAGE_X, tx);
          var drawW = Math.min(STAGE_X + STAGE_W, tx + tileW - 2) - drawX;
          var drawH = Math.min(counterY, ty + tileH - 2) - ty;
          if (drawW > 0 && drawH > 0) {
            ctx.fillStyle = (rowIdx + Math.floor(tx / tileW)) % 2 === 0 ? '#202647' : '#1D2240';
            ctx.fillRect(drawX, ty, drawW, drawH);
          }
        }
      }

      // Warm under-cabinet neon trim
      ctx.fillStyle = '#FF9933';
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, 3);

      // Countertop ledge
      ctx.fillStyle = '#2B3157';
      ctx.fillRect(STAGE_X, counterY, STAGE_W, STAGE_Y + STAGE_H - counterY);
      ctx.fillStyle = '#4B568A';
      ctx.fillRect(STAGE_X, counterY, STAGE_W, 6);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(STAGE_X, counterY + 6, STAGE_W, 2);
    }

    // ---- TASK 0 RENDERER: KAHVE KAPAT ----
    function renderCoffeeTask(ctx) {
      var localSt = ensurePlayerState(localPlayerId);
      renderKitchenWall(ctx, 316);

      // Stove range metallic plate
      drawBox(ctx, 64, 302, 232, 28, '#232846', '#566294', '#0B0C18');

      // Dynamic burner flame (4 levels -> off at 4 taps)
      var heatLeft = Math.max(0, task.targetTaps - task.taps);
      if (heatLeft > 0) {
        var flicker = Math.sin(animTime * 26) * 3;
        var flameW = 28 + heatLeft * 18;
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (0.14 + heatLeft * 0.08).toFixed(2) + ')';
        ctx.fillRect(Math.round(180 - flameW * 0.7), 282, Math.round(flameW * 1.4), 34);

        for (var f = 0; f < heatLeft * 2 + 1; f++) {
          var fx = Math.round(180 - flameW / 2 + (f * flameW) / (heatLeft * 2 + 1));
          var fh = Math.round(10 + heatLeft * 4 + ((f % 2 === 0) ? flicker : -flicker));
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(fx, 308 - fh, 9, fh);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(fx + 2, 308 - Math.round(fh * 0.6), 5, Math.round(fh * 0.6));
        }
      } else {
        // Cooled burner glow
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(148, 308, 64, 4);
      }

      // Stove grate bars
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(112, 304, 136, 6);
      ctx.fillRect(126, 298, 12, 8);
      ctx.fillRect(222, 298, 12, 8);

      // Cezve shake when foam is high and heat is on
      var shakeX = (heatLeft > 0 && task.foamLevel > 0.45)
        ? Math.round(Math.sin(animTime * 42) * (task.foamLevel * 3.5))
        : 0;
      var cx = 180 + shakeX;
      var baseY = 298;

      // Long angled cezve handle (right side)
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(cx + 38, baseY - 62, 74, 16);
      ctx.fillStyle = '#5B321C';
      ctx.fillRect(cx + 42, baseY - 59, 66, 10);
      ctx.fillStyle = '#D97236';
      ctx.fillRect(cx + 34, baseY - 60, 20, 12);
      ctx.fillStyle = '#FFAB5E';
      ctx.fillRect(cx + 46, baseY - 58, 56, 3);

      // Copper Cezve tapered pixel body (wider bottom, narrower waist, flared rim)
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(cx - 46, baseY - 38, 92, 40);
      ctx.fillRect(cx - 38, baseY - 82, 76, 46);
      ctx.fillRect(cx - 44, baseY - 94, 88, 16);

      // Copper fill
      ctx.fillStyle = '#C9632B';
      ctx.fillRect(cx - 42, baseY - 35, 84, 34);
      ctx.fillRect(cx - 34, baseY - 79, 68, 46);
      ctx.fillRect(cx - 40, baseY - 90, 80, 12);

      // Copper specular & dark shade bands
      ctx.fillStyle = '#FFAB5E';
      ctx.fillRect(cx - 32, baseY - 88, 12, 84);
      ctx.fillStyle = '#FFE0B5';
      ctx.fillRect(cx - 28, baseY - 86, 4, 78);
      ctx.fillStyle = '#8C3B14';
      ctx.fillRect(cx + 18, baseY - 88, 16, 84);
      // Decorative brass ring
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(cx - 34, baseY - 50, 68, 4);

      // Rising Turkish Coffee Foam Dome!
      var foamH = Math.round(8 + task.foamLevel * 54);
      var foamTop = baseY - 90 - foamH + 14;
      var bub = Math.round(Math.sin(animTime * 18) * 3);

      ctx.fillStyle = '#4A2511';
      ctx.fillRect(cx - 38, foamTop + 6, 76, foamH);
      ctx.fillStyle = '#8B5028';
      ctx.fillRect(cx - 34, foamTop + 2, 68, Math.max(8, foamH - 6));
      ctx.fillStyle = '#D9A773';
      ctx.fillRect(cx - 26 + bub, foamTop - 4, 52, 12);
      ctx.fillRect(cx - 18 - bub, foamTop - 8, 36, 10);
      // Foam bubbles
      ctx.fillStyle = '#F5DFC2';
      ctx.fillRect(cx - 14 + bub, foamTop - 4, 8, 4);
      ctx.fillRect(cx + 8 - bub, foamTop - 2, 6, 4);

      // Overflow spill streams on fail
      if (task.overflowAnim > 0) {
        var spillH = Math.round(task.overflowAnim * 92);
        ctx.fillStyle = '#4A2511';
        ctx.fillRect(cx - 46, baseY - 88, 10, spillH);
        ctx.fillRect(cx + 36, baseY - 88, 10, spillH);
        ctx.fillStyle = '#D9A773';
        ctx.fillRect(cx - 44, baseY - 88, 4, Math.min(spillH, 28));
        ctx.fillRect(cx + 38, baseY - 88, 4, Math.min(spillH, 28));
      }

      // Urgency warning callout next to rising foam
      if (localSt.status === 'work' && task.foamLevel > 0.52) {
        var warnBlink = Math.floor(animTime * 12) % 2 === 0;
        drawBox(ctx, 30, 140, 86, 28, warnBlink ? '#FF3366' : '#801530', '#FFE600');
        drawText(ctx, 'TA\u015eIYOR!!', 73, 154, 10, '#FFFFFF', 'center', '#090A14');
      }

      // BIG RED STOVE TAP BUTTON (x: 56..304, y: 342..486 -> massive mobile touch zone!)
      var pressOff = Math.round(task.pressAnim * 5);
      var btnDone = localSt.status === 'done';
      var btnFill = btnDone ? '#0F5C3F' : (task.pressAnim > 0.2 ? '#FF5580' : '#CC1D48');
      var btnBorder = btnDone ? '#00FF9D' : '#FFE600';

      drawBox(ctx, 56, 344 + pressOff, 248, 134 - pressOff, btnFill, btnBorder, '#090A14');

      // Pixel rotary stove knob icon on left side of button
      var kx = 104;
      var ky = 398 + pressOff;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(kx - 24, ky - 24, 48, 48);
      ctx.fillStyle = btnDone ? '#00FF9D' : '#F4F6FF';
      ctx.fillRect(kx - 20, ky - 20, 40, 40);
      ctx.fillStyle = '#1B1E38';
      ctx.fillRect(kx - 14, ky - 14, 28, 28);
      // Knob indicator pointer rotating as taps increase
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(-Math.PI / 2 + task.knobAngle * 2);
      ctx.fillStyle = btnDone ? '#00FF9D' : '#FF3366';
      ctx.fillRect(-4, -18, 8, 20);
      ctx.restore();

      // Tap label & counter
      var btnMainText = btnDone ? 'OCAK KAPALI!' : 'OCA\u011eA DOKUN!';
      drawText(ctx, btnMainText, 212, 382 + pressOff, 13, '#FFFFFF', 'center', '#090A14');
      drawText(ctx, task.taps + ' / ' + task.targetTaps + ' DOKUNU\u015e', 212, 410 + pressOff, 11, '#FFE600', 'center', '#090A14');

      // 4 chunky pixel LED pips showing tap progress
      for (var led = 0; led < 4; led++) {
        var lx = 148 + led * 34;
        var ly = 436 + pressOff;
        var lit = led < task.taps;
        drawBox(ctx, lx, ly, 26, 16, lit ? '#00FF9D' : '#121324', lit ? '#FFFFFF' : '#566294');
      }
    }

    // ---- TASK 1 RENDERER: TOST YAKALA ----
    function renderToastTask(ctx) {
      var localSt = ensurePlayerState(localPlayerId);
      renderKitchenWall(ctx, 418);

      // Toaster rattling during heat phase
      var rattleX = task.phase === 'heat' ? Math.round(Math.sin(animTime * 55) * 4) : 0;
      var rattleY = task.phase === 'heat' ? Math.round(Math.cos(animTime * 48) * 2) : 0;
      var tx = 180 + rattleX;
      var ty = 408 + rattleY;

      // Retro Pixel Chrome Toaster
      drawBox(ctx, tx - 56, ty - 42, 112, 74, '#8E99C7', '#0B0C18', '#090A14');
      // Metallic highlight & shading bands
      ctx.fillStyle = '#C7D1F5';
      ctx.fillRect(tx - 50, ty - 36, 18, 60);
      ctx.fillStyle = '#F4F6FF';
      ctx.fillRect(tx - 46, ty - 34, 6, 56);
      ctx.fillStyle = '#566294';
      ctx.fillRect(tx + 22, ty - 36, 28, 60);
      // Top bread slot glowing orange when heating
      ctx.fillStyle = task.phase === 'heat' ? '#FF6600' : '#0B0C18';
      ctx.fillRect(tx - 38, ty - 44, 76, 8);
      if (task.phase === 'heat') {
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(tx - 30, ty - 42, 60, 4);
      }
      // Lever on right side
      var leverY = task.phase === 'heat' ? ty + 6 : ty - 26;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(tx + 54, ty - 28, 8, 42);
      drawBox(ctx, tx + 52, leverY, 18, 12, '#FF3366', '#FFE600');
      // Toaster feet
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(tx - 46, ty + 32, 18, 8);
      ctx.fillRect(tx + 28, ty + 32, 18, 8);
      // Toaster front badge
      drawText(ctx, 'TOST', tx, ty - 2, 10, '#121324', 'center');

      // Status pill above toaster during heat-up
      if (task.phase === 'heat') {
        var blink = Math.floor(animTime * 10) % 2 === 0;
        drawBox(ctx, 108, 250, 144, 34, '#1B1E38', blink ? '#FF9933' : '#FFE600', '#090A14');
        drawText(ctx, 'FIRLAMAK \u00dcZERE!', 180, 267, 11, '#FFE600', 'center', '#090A14');
      }

      // Draw Flying / Caught / Dropped Toast
      if (task.phase !== 'heat') {
        var bx = Math.round(task.toastX);
        var by = Math.round(task.toastY);
        var isCatchable = task.phase === 'air' && task.toastVy >= -28;

        // Pulsing Catch Target Reticle when toast is falling!
        if (isCatchable && localSt.status === 'work') {
          var pulseSz = 50 + Math.round(Math.sin(animTime * 18) * 5);
          ctx.save();
          ctx.strokeStyle = '#00FF9D';
          ctx.lineWidth = 3;
          ctx.strokeRect(bx - pulseSz, by - pulseSz, pulseSz * 2, pulseSz * 2);
          // Corner bracket accents
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(bx - pulseSz - 3, by - pulseSz - 3, 14, 4);
          ctx.fillRect(bx + pulseSz - 11, by - pulseSz - 3, 14, 4);
          ctx.fillRect(bx - pulseSz - 3, by + pulseSz - 1, 14, 4);
          ctx.fillRect(bx + pulseSz - 11, by + pulseSz - 1, 14, 4);
          ctx.restore();
          drawText(ctx, 'YAKALA!', bx, by - pulseSz - 14, 12, '#00FF9D', 'center', '#090A14');
        } else if (task.phase === 'air' && localSt.status === 'work') {
          drawText(ctx, 'Y\u00dcKSEL\u0130YOR...', bx, by - 46, 10, '#FFE600', 'center', '#090A14');
        }

        // Pixel plate swooping under caught toast
        if (task.phase === 'caught') {
          var py = Math.round(task.plateY);
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(bx - 54, py - 4, 108, 16);
          ctx.fillStyle = '#F4F6FF';
          ctx.fillRect(bx - 50, py - 2, 100, 10);
          ctx.fillStyle = '#00F0FF';
          ctx.fillRect(bx - 36, py + 2, 72, 4);
        }

        // Golden Crispy Pixel Toast Slice
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(task.toastRot);
        // Dark pixel outline
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(-32, -26, 64, 54);
        ctx.fillRect(-36, -22, 72, 22);
        // Crispy crust
        ctx.fillStyle = '#A86424';
        ctx.fillRect(-28, -22, 56, 46);
        ctx.fillRect(-32, -18, 64, 16);
        // Warm toasted bread center
        ctx.fillStyle = '#F2B84B';
        ctx.fillRect(-22, -16, 44, 34);
        ctx.fillRect(-26, -12, 52, 12);
        // Melting pixel butter pat
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(-10, -8, 20, 16);
        ctx.fillStyle = '#FFF9C4';
        ctx.fillRect(-6, -6, 10, 6);
        // Cute pixel face on toast
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(-14, 10, 4, 4);
        ctx.fillRect(10, 10, 4, 4);
        ctx.fillRect(-4, 14, 8, 3);
        ctx.restore();
      }

      // Gentle warning toast popup (e.g., tapped too early)
      if (task.warnTimer > 0 && task.warnText) {
        drawBox(ctx, 84, 140, 192, 30, '#1B1E38', '#FF9933', '#090A14');
        drawText(ctx, task.warnText, 180, 155, 11, '#FFE600', 'center', '#090A14');
      }
    }

    // ---- TASK 2 RENDERER: SUT SIL ----
    function renderMilkTask(ctx) {
      var localSt = ensurePlayerState(localPlayerId);

      // Top-down dark granite kitchen countertop
      ctx.fillStyle = '#1E233D';
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      // Granite pixel speckles & tile seams
      ctx.fillStyle = '#262D4F';
      for (var sy = STAGE_Y; sy < STAGE_Y + STAGE_H; sy += 48) {
        ctx.fillRect(STAGE_X, sy, STAGE_W, 2);
      }
      for (var sx = STAGE_X; sx < STAGE_X + STAGE_W; sx += 54) {
        ctx.fillRect(sx, STAGE_Y, 2, STAGE_H);
      }
      ctx.fillStyle = '#333C68';
      for (var sp = 0; sp < 18; sp++) {
        var dx = STAGE_X + ((sp * 67 + 19) % (STAGE_W - 12));
        var dy = STAGE_Y + ((sp * 83 + 27) % (STAGE_H - 12));
        ctx.fillRect(dx, dy, 4, 4);
      }

      // Tipped-over pixel Milk Carton in top-left corner
      drawBox(ctx, 30, 128, 72, 42, '#F4F6FF', '#0B0C18', '#090A14');
      ctx.fillStyle = '#00A8FF';
      ctx.fillRect(34, 132, 64, 14);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(98, 138, 12, 22);
      ctx.fillStyle = '#DCE6FF';
      ctx.fillRect(100, 140, 8, 18);
      drawText(ctx, 'S\u00dcT', 64, 155, 10, '#121324', 'center');

      // Counter pill showing wiped count (top-right inside stage)
      drawBox(ctx, 214, 128, 118, 32, '#121324', '#00F0FF', '#090A14');
      drawText(ctx, 'S\u0130L\u0130NEN: ' + task.cleanedCount + '/3', 273, 144, 10, '#00FF9D', 'center', '#090A14');

      // Draw 3 Spilled Milk Puddles
      for (var i = 0; i < task.stains.length; i++) {
        var st = task.stains[i];
        var rem = 1 - st.clean;
        if (!st.done && rem > 0.02) {
          var scale = 0.35 + rem * 0.65;
          var rx = Math.round(st.rx * scale);
          var ry = Math.round(st.ry * scale);

          // Stepped pixel blob puddle (outer shadow, milk body, bright specular)
          ctx.fillStyle = 'rgba(11, 12, 24, 0.45)';
          ctx.fillRect(st.x - rx + 3, st.y - ry + 6, rx * 2, ry * 2 - 6);

          ctx.fillStyle = '#DCE6FF';
          ctx.fillRect(st.x - rx, st.y - Math.round(ry * 0.65), rx * 2, Math.round(ry * 1.3));
          ctx.fillRect(st.x - Math.round(rx * 0.72), st.y - ry, Math.round(rx * 1.44), ry * 2);

          ctx.fillStyle = '#F4F6FF';
          ctx.fillRect(st.x - Math.round(rx * 0.85), st.y - Math.round(ry * 0.5), Math.round(rx * 1.7), Math.round(ry * 1.0));
          ctx.fillRect(st.x - Math.round(rx * 0.55), st.y - Math.round(ry * 0.8), Math.round(rx * 1.1), Math.round(ry * 1.6));

          // Glossy highlight pixel
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(st.x - Math.round(rx * 0.45), st.y - Math.round(ry * 0.45), Math.max(6, Math.round(rx * 0.35)), 6);

          // Mini scrub bar under puddle when partially wiped
          if (st.clean > 0.04) {
            var pbW = 52;
            ctx.fillStyle = '#0B0C18';
            ctx.fillRect(st.x - pbW / 2, st.y + st.ry + 6, pbW, 8);
            ctx.fillStyle = '#00F0FF';
            ctx.fillRect(st.x - pbW / 2 + 1, st.y + st.ry + 7, Math.round((pbW - 2) * st.clean), 6);
          }
        } else {
          // Sparkling clean spot!
          var spSize = 8 + Math.round(Math.sin(animTime * 10 + i) * 2);
          ctx.fillStyle = '#00FF9D';
          ctx.fillRect(st.x - spSize, st.y - 2, spSize * 2, 4);
          ctx.fillRect(st.x - 2, st.y - spSize, 4, spSize * 2);
          drawText(ctx, 'TEM\u0130Z!', st.x, st.y + 18, 9, '#00FF9D', 'center', '#090A14');
        }
      }

      // Animated Pixel Kitchen Sponge (follows finger, or sweeps ghost hint before first touch)
      if (localSt.status === 'work') {
        var spX = task.spongeX;
        var spY = task.spongeY;
        var isHint = !task.hasTouched;
        if (isHint && task.stains[0]) {
          spX = task.stains[0].x + Math.sin(animTime * 7) * 34;
          spY = task.stains[0].y + Math.cos(animTime * 7) * 14;
        }
        ctx.save();
        if (isHint) ctx.globalAlpha = 0.78;
        var rbx = Math.round(spX - 24);
        var rby = Math.round(spY - 16);
        // Green scrub pad top + yellow foam body
        drawBox(ctx, rbx, rby, 48, 32, '#FFE600', '#0B0C18', '#090A14');
        ctx.fillStyle = '#00C878';
        ctx.fillRect(rbx + 2, rby + 2, 44, 10);
        // Sponge pores
        ctx.fillStyle = '#D4A800';
        ctx.fillRect(rbx + 8, rby + 16, 5, 5);
        ctx.fillRect(rbx + 22, rby + 20, 6, 4);
        ctx.fillRect(rbx + 34, rby + 15, 5, 5);
        if (isHint) {
          drawText(ctx, 'S\u00dcR\u00dcKLE!', Math.round(spX), Math.round(spY) + 28, 10, '#FFE600', 'center', '#090A14');
        }
        ctx.restore();
      }
    }

    // ---- TASK 3 RENDERER: EKRAN GIZLE ----
    function renderBossTask(ctx) {
      var localSt = ensurePlayerState(localPlayerId);

      // Office wall & desk surface
      ctx.fillStyle = '#181D36';
      ctx.fillRect(STAGE_X, STAGE_Y, STAGE_W, 336);
      ctx.fillStyle = '#2B3157';
      ctx.fillRect(STAGE_X, 452, STAGE_W, 48);
      ctx.fillStyle = '#4B568A';
      ctx.fillRect(STAGE_X, 452, STAGE_W, 5);

      // Left warning beacon: PATRON GELIYOR!
      var alarmBlink = localSt.status === 'work' && Math.floor(animTime * (5 + task.bossApproach * 8)) % 2 === 0;
      var alarmCol = localSt.status === 'done'
        ? '#00FF9D'
        : (alarmBlink ? '#FF3366' : '#FF9933');
      drawBox(ctx, 28, 126, 178, 56, '#121324', alarmCol, '#090A14');
      var statusLabel = localSt.status === 'done'
        ? 'EXCEL A\u00c7IK!'
        : (localSt.status === 'fail' ? 'YAKALANDIN!' : 'PATRON GEL\u0130YOR!');
      drawText(ctx, statusLabel, 117, 145, 11, alarmCol, 'center', '#090A14');
      // Boss distance meter bar
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(40, 160, 154, 12);
      ctx.fillStyle = localSt.status === 'done' ? '#00FF9D' : '#FF3366';
      ctx.fillRect(42, 162, Math.round(150 * task.bossApproach), 8);

      // Right office doorway glass window with approaching Pixel Boss!
      var winX = 216;
      var winY = 122;
      var winW = 114;
      var winH = 64;
      drawBox(ctx, winX, winY, winW, winH, '#0F152A', '#566294', '#090A14');

      ctx.save();
      ctx.beginPath();
      ctx.rect(winX + 3, winY + 3, winW - 6, winH - 6);
      ctx.clip();
      // Corridor glow
      ctx.fillStyle = '#252E52';
      ctx.fillRect(winX + 3, winY + 3, winW - 6, winH - 6);

      // Boss figure grows closer as round progresses
      var bScale = 0.65 + task.bossApproach * 0.55;
      var bCx = winX + winW / 2;
      var bCy = winY + winH - 8 + Math.round(Math.sin(animTime * 14) * (localSt.status === 'work' ? 2 : 0));
      ctx.translate(bCx, bCy);
      ctx.scale(bScale, bScale);
      // Dark suit & red tie
      ctx.fillStyle = '#121324';
      ctx.fillRect(-24, -18, 48, 26);
      ctx.fillStyle = '#F4F6FF';
      ctx.fillRect(-8, -18, 16, 16);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(-3, -16, 6, 18);
      // Boss head
      ctx.fillStyle = '#FFCC99';
      ctx.fillRect(-14, -44, 28, 26);
      // Hair
      ctx.fillStyle = '#3B3F5C';
      ctx.fillRect(-16, -48, 32, 8);
      // Glasses
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(-12, -34, 10, 7);
      ctx.fillRect(2, -34, 10, 7);
      ctx.fillRect(-2, -32, 4, 2);
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(-10, -32, 6, 3);
      ctx.fillRect(4, -32, 6, 3);
      // Mood mouth / eyebrows
      if (task.bossMood === 'happy') {
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(-6, -23, 12, 4);
      } else if (task.bossMood === 'angry') {
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(-8, -24, 16, 5);
        ctx.fillRect(-12, -38, 10, 3);
        ctx.fillRect(2, -38, 10, 3);
      } else {
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(-6, -23, 12, 3);
      }
      ctx.restore();

      // Retro Pixel Computer Monitor Frame
      var monX = 28;
      var monY = 194;
      var monW = 304;
      var monH = 246;
      drawBox(ctx, monX, monY, monW, monH, '#2B3157', '#6E7CB8', '#090A14');
      // Monitor stand
      ctx.fillStyle = '#1B1E38';
      ctx.fillRect(154, 440, 52, 18);
      drawBox(ctx, 118, 456, 124, 14, '#394270', '#0B0C18');
      // Monitor power LED
      ctx.fillStyle = localSt.status === 'done' ? '#00FF9D' : '#FFE600';
      ctx.fillRect(308, 426, 10, 6);

      // Monitor Inner Viewport (clipped)
      var sx = monX + 12;
      var sy = monY + 12;
      var sw = monW - 24;
      var sh = monH - 32;

      ctx.save();
      ctx.beginPath();
      ctx.rect(sx, sy, sw, sh);
      ctx.clip();

      // --- UNDERNEATH LAYER: EXCEL SPREADSHEET ---
      ctx.fillStyle = '#E8F8EE';
      ctx.fillRect(sx, sy, sw, sh);
      // Excel green title bar
      ctx.fillStyle = '#1D8A4E';
      ctx.fillRect(sx, sy, sw, 26);
      drawText(ctx, 'EXCEL - B\u00dcT\u00c7E_2026.XLS', sx + sw / 2, sy + 13, 10, '#FFFFFF', 'center', '#0D4A28');
      // Column header bar
      ctx.fillStyle = '#C6EBD5';
      ctx.fillRect(sx, sy + 26, sw, 18);
      // Spreadsheet grid lines
      ctx.fillStyle = '#99CEB0';
      for (var gx = sx; gx <= sx + sw; gx += 56) {
        ctx.fillRect(gx, sy + 26, 2, sh - 26);
      }
      for (var gy = sy + 44; gy <= sy + sh; gy += 26) {
        ctx.fillRect(sx, gy, sw, 2);
      }
      // Fake columns & numbers
      var cols = ['A', 'B', 'C', 'D', 'E'];
      for (var ci = 0; ci < 5; ci++) {
        drawText(ctx, cols[ci], sx + 28 + ci * 56, sy + 35, 9, '#145A32', 'center');
      }
      var rows = [
        ['Q1', '1420', '980', '+14%', 'OK'],
        ['Q2', '1850', '1120', '+22%', 'OK'],
        ['Q3', '2190', '1310', '+19%', 'OK'],
        ['Q4', '2640', '1490', '+31%', 'OK']
      ];
      for (var ri = 0; ri < rows.length; ri++) {
        var ry = sy + 57 + ri * 26;
        for (var cj = 0; cj < 5; cj++) {
          drawText(ctx, rows[ri][cj], sx + 28 + cj * 56, ry, 9, cj === 3 ? '#1D8A4E' : '#1B2E24', 'center');
        }
      }
      // Mini green financial bar chart at bottom of Excel
      ctx.fillStyle = '#1D8A4E';
      ctx.fillRect(sx + 18, sy + 168, 22, 26);
      ctx.fillStyle = '#24B463';
      ctx.fillRect(sx + 48, sy + 158, 22, 36);
      ctx.fillStyle = '#1D8A4E';
      ctx.fillRect(sx + 78, sy + 150, 22, 44);
      ctx.fillStyle = '#00C878';
      ctx.fillRect(sx + 108, sy + 142, 22, 52);
      drawText(ctx, 'RAPOR HAZIR', sx + 206, sy + 174, 10, '#145A32', 'center');

      // --- TOP SLIDING LAYER: NEON ARCADE GAME ---
      var slideOffset = Math.round(task.slide * sw);
      if (slideOffset < sw) {
        var gx0 = sx + slideOffset;
        ctx.fillStyle = '#0E0B26';
        ctx.fillRect(gx0, sy, sw, sh);

        // Starfield
        ctx.fillStyle = '#FFE600';
        for (var stIdx = 0; stIdx < 16; stIdx++) {
          var starX = gx0 + ((stIdx * 53 + Math.floor(animTime * 40)) % sw);
          var starY = sy + 28 + ((stIdx * 37) % (sh - 56));
          ctx.fillRect(starX, starY, 3, 3);
        }

        // Fake Arcade HUD
        ctx.fillStyle = '#B366FF';
        ctx.fillRect(gx0, sy, sw, 24);
        drawText(ctx, 'UZAY L\u0130MONU 3000 - SKOR 9999', gx0 + sw / 2, sy + 12, 9, '#FFE600', 'center', '#090A14');

        // Fake pixel spaceship & enemy
        var shipY = sy + 104 + Math.round(Math.sin(animTime * 7) * 14);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(gx0 + 54, shipY - 8, 26, 16);
        ctx.fillRect(gx0 + 80, shipY - 4, 12, 8);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(gx0 + 106, shipY - 2, 24, 4);
        ctx.fillRect(gx0 + 150, shipY - 2, 24, 4);
        // Boss alien lemon
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(gx0 + 206, sy + 88, 36, 36);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(gx0 + 214, sy + 98, 6, 6);
        ctx.fillRect(gx0 + 228, sy + 98, 6, 6);

        // Glowing Left Drag Handle + Pulsing Rightward Swipe Arrows!
        ctx.fillStyle = '#FF9933';
        ctx.fillRect(gx0, sy, 14, sh);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(gx0 + 4, sy + sh / 2 - 22, 6, 44);

        var arrowShift = Math.round((animTime * 48) % 24);
        drawBox(ctx, gx0 + 42, sy + 148, 196, 38, 'rgba(11,12,24,0.88)', '#FFE600');
        drawText(ctx, '>>> SA\u011eA KAYDIR >>>', gx0 + 140 + Math.round(arrowShift * 0.25), sy + 167, 11, '#00FF9D', 'center', '#090A14');
      }

      ctx.restore();

      // Bottom swipe progress hint bar under monitor stand
      var pct = Math.round(task.slide * 100);
      drawText(
        ctx,
        localSt.status === 'done' ? 'B\u00dcT\u00c7E RAPORU G\u00d6R\u00dcNT\u00dcLEN\u0130YOR' : ('EXCEL GE\u00c7\u0130\u015e\u0130: %' + pct),
        180,
        486,
        10,
        localSt.status === 'done' ? '#00FF9D' : '#FFE600',
        'center',
        '#090A14'
      );
    }

    function renderPlayfield(ctx) {
      var meta = TASK_META[task.type] || TASK_META[0];
      var localSt = ensurePlayerState(localPlayerId);

      // Playfield outer container (y: 74..508)
      var fieldBorder = localSt.status === 'done'
        ? '#00FF9D'
        : localSt.status === 'fail'
          ? '#FF3366'
          : '#38406E';
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, '#121324', fieldBorder, '#090A14');

      // Top instruction banner inside playfield (y: 80..110, text center y: 95)
      drawBox(ctx, 18, 80, 324, 30, '#1B1E38', meta.accent);
      drawText(ctx, meta.instruction, 180, 95, 10, '#F4F6FF', 'center', '#090A14');

      // Clipped interactive stage (x: 18..342, y: 116..500)
      ctx.save();
      ctx.beginPath();
      ctx.rect(STAGE_X, STAGE_Y, STAGE_W, STAGE_H);
      ctx.clip();

      if (task.type === TASK_COFFEE) {
        renderCoffeeTask(ctx);
      } else if (task.type === TASK_TOAST) {
        renderToastTask(ctx);
      } else if (task.type === TASK_MILK) {
        renderMilkTask(ctx);
      } else {
        renderBossTask(ctx);
      }

      // Render ambient stage pixel particles
      for (var i = 0; i < stageParticles.length; i++) {
        var sp = stageParticles[i];
        var alpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(Math.round(sp.x - sp.size / 2), Math.round(sp.y - sp.size / 2), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      // Result stamp overlay if local player already completed or failed current 5s task
      if (started && localSt.status !== 'work') {
        var isWin = localSt.status === 'done';
        var ovY = 128;
        var ovBorder = isWin ? '#00FF9D' : '#FF3366';
        drawBox(ctx, 36, ovY, 288, 66, 'rgba(11, 12, 24, 0.92)', ovBorder, '#090A14');
        drawText(
          ctx,
          isWin ? meta.winText : meta.failText,
          180,
          ovY + 21,
          14,
          ovBorder,
          'center',
          '#090A14'
        );
        var subLine = isWin
          ? ('+' + localSt.lastDelta + ' PUAN (HIZ +' + localSt.lastBonus + ')  |  SONRAK\u0130: ' + taskTimeLeft.toFixed(1) + 's')
          : ('0 PUAN  |  SONRAK\u0130 KR\u0130Z: ' + taskTimeLeft.toFixed(1) + 's');
        drawText(ctx, subLine, 180, ovY + 46, 9, '#F4F6FF', 'center', '#090A14');
      }

      // New Round transition flash banner
      if (started && bannerFlash > 0.08 && currentRound > 0) {
        ctx.globalAlpha = clamp(bannerFlash * 1.8, 0, 1);
        drawBox(ctx, 56, 274, 248, 56, '#1B1E38', '#FFE600', '#090A14');
        drawText(ctx, 'YEN\u0130 KR\u0130Z! ' + (currentRound + 1) + '/' + ROUND_COUNT, 180, 293, 11, '#FFE600', 'center', '#090A14');
        drawText(ctx, meta.title, 180, 313, 14, meta.accent, 'center', '#090A14');
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // Crisp inner stage frame border
      ctx.strokeStyle = '#2B3157';
      ctx.lineWidth = 2;
      ctx.strokeRect(STAGE_X + 1, STAGE_Y + 1, STAGE_W - 2, STAGE_H - 2);
    }

    function renderBottomCards(ctx) {
      // Compute live ranks by score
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
          drawText(ctx, 'BO\u015e', cx + CARD_W / 2, CARD_Y + CARD_H / 2, 10, '#4E5888', 'center');
          continue;
        }

        var st = ensurePlayerState(pl.id);
        var rank = rankMap[pl.id] || (i + 1);
        var isDone = st.status === 'done';
        var isFail = st.status === 'fail';

        var cardBorder = pl.isLocal
          ? '#FFE600'
          : isDone
            ? '#00FF9D'
            : isFail
              ? '#FF3366'
              : '#3A4478';
        var cardFill = st.cardFlash > 0.15
          ? (isFail ? '#331528' : '#183635')
          : '#1B1E38';

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top row (y: 527 -> 13px from top border 514): Rank + Live Status
        var rankCol = rank === 1 ? '#FFE600' : (rank === 2 ? '#00F0FF' : '#9AA6D1');
        drawText(ctx, '#' + rank, cx + 16, CARD_Y + 13, 9, rankCol, 'center', '#090A14');

        var badgeTxt = isDone
          ? ('+' + (st.lastDelta || 20))
          : isFail
            ? 'X'
            : (Math.round(st.progress * 100) + '%');
        var badgeCol = isDone ? '#00FF9D' : (isFail ? '#FF3366' : (pl.color || '#FF9933'));
        drawText(ctx, badgeTxt, cx + 60, CARD_Y + 13, 9, badgeCol, 'center', '#090A14');

        // Avatar (26x26) using api.drawAvatar with p.avatarId
        var avSize = 26;
        var avX = Math.round(cx + (CARD_W - avSize) / 2);
        var avY = CARD_Y + 24;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, avSize);
        }

        // Player Name truncated strictly to 7 chars (y: 576)
        var cleanName = String(pl.name || '').slice(0, 7);
        drawText(ctx, cleanName, cx + CARD_W / 2, CARD_Y + 62, 9, pl.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Player Score (y: 593)
        var scoreCol = st.scoreFlash > 0.1 ? '#00FF9D' : (pl.color || '#FFFFFF');
        drawText(ctx, String(pl.score || 0), cx + CARD_W / 2, CARD_Y + 79, 12, scoreCol, 'center', '#090A14');

        // Live 5s Micro-Task Progress Bar (y: 605..615, bottom margin 11px to 626)
        var pbX = cx + 7;
        var pbY = CARD_Y + 91;
        var pbW = CARD_W - 14; // 68px
        var pbH = 10;
        var fillW = Math.round((pbW - 2) * clamp(st.progress, 0, 1));
        var barCol = isDone ? '#00FF9D' : (isFail ? '#FF3366' : (pl.color || '#FF9933'));

        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(pbX, pbY, pbW, pbH);
        ctx.fillStyle = '#252B4D';
        ctx.fillRect(pbX + 1, pbY + 1, pbW - 2, pbH - 2);
        if (fillW > 0) {
          ctx.fillStyle = barCol;
          ctx.fillRect(pbX + 1, pbY + 1, fillW, pbH - 2);
        }
        // Subtle quarter tick dividers
        ctx.fillStyle = 'rgba(11,12,24,0.5)';
        ctx.fillRect(pbX + 17, pbY + 1, 1, pbH - 2);
        ctx.fillRect(pbX + 34, pbY + 1, 1, pbH - 2);
        ctx.fillRect(pbX + 51, pbY + 1, 1, pbH - 2);
      }
    }

    function render(ctx) {
      if (destroyed) return;
      renderBackdrop(ctx);
      renderTopBanner(ctx);
      renderPlayfield(ctx);
      renderBottomCards(ctx);

      // Subtle screen edge feedback flashes
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.35).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (greenFlash > 0) {
        ctx.fillStyle = 'rgba(0, 255, 157, ' + (greenFlash * 0.22).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
    }

    function destroy() {
      destroyed = true;
      pointerActive = false;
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
