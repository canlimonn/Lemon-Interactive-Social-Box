/* Lemon Interactive - Social Box
 * Mini-Game #32: Yazıcı Sıkıştı! (Parti)
 * Visual Mini-Theme: Açık Ofis (5sn Mikro-Görev Komedisi)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'yazici-sikisti';
  var GAME_NUMBER = '32';
  var GAME_TITLE = 'Yazıcı Sıkıştı!';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = '5sn ofis krizlerini çöz: kâğıt çek, spam kapat, dosya yakala, fiş tak!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var TOTAL_TASKS = 9;
  var TASK_DURATION = 5.0;
  var BASE_POINTS = 18;
  var MAX_SPEED_BONUS = 8;

  // Strict layout geometry inside x:[10..350], y:[8..630]
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58; // y: 10..68

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434; // y: 74..508

  var ARENA_X = 18;
  var ARENA_Y = 112;
  var ARENA_W = 324;
  var ARENA_H = 364; // y: 112..476

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112; // y: 514..626
  var CARD_STEP = 86; // x: 10, 96, 182, 268 -> max right = 350

  var PAL = {
    bgDark: '#0B0C18',
    bgPanel: '#121324',
    bgCard: '#1B1E38',
    bgCardHi: '#24294A',
    wall: '#15182E',
    wallGrid: '#1E2340',
    deskTop: '#242947',
    deskFront: '#1A1E36',
    yellow: '#FFE600',
    cyan: '#00F0FF',
    pink: '#FF3366',
    green: '#00FF9D',
    purple: '#B366FF',
    orange: '#FF9933',
    white: '#F4F6FF',
    muted: '#8E97C2',
    border: '#3A4270',
    shadow: '#090A14',
    paper: '#F4F6FF',
    paperShade: '#CFD6F2'
  };

  var SEAT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  var TASK_META = {
    paper: {
      title: 'KÂĞIDI ÇEK!',
      hint: 'PARMAKLA AŞAĞI SÜRÜKLE!',
      accent: '#FFE600',
      winText: 'YAZICI KURTULDU!'
    },
    spam: {
      title: 'SPAMLARI KAPAT!',
      hint: "4 KIRMIZI 'X' BUTONUNA DOKUN!",
      accent: '#FF3366',
      winText: 'EKRAN TERTEMİZ!'
    },
    file: {
      title: 'DOSYAYI YAKALA!',
      hint: "UÇAN 'RAPOR.PDF'YE DOKUN!",
      accent: '#00F0FF',
      winText: 'RAPOR KURTARILDI!'
    },
    plug: {
      title: 'FİŞİ TAK!',
      hint: 'MODEM FİŞİNİ PRİZE SÜRÜKLE!',
      accent: '#00FF9D',
      winText: 'İNTERNET GELDİ!'
    }
  };

  var SPAM_TEMPLATES = [
    { title: 'BEDAVA KAHVE!', body: 'TIKLA KAZAN!', accent: '#FFE600', icon: 'cup' },
    { title: 'TOPLANTI +3S', body: 'HEMEN KATIL!', accent: '#FF3366', icon: 'clock' },
    { title: 'LİMON COİN', body: '%9999 ARTIŞ!', accent: '#00FF9D', icon: 'coin' },
    { title: 'GÜNCELLEME', body: 'YENİDEN BAŞLAT', accent: '#FF9933', icon: 'warn' },
    { title: 'YAZICI HATASI', body: 'TONER %0.01', accent: '#00F0FF', icon: 'warn' },
    { title: 'MAAŞ ZAMMI?', body: 'SÜRPRİZ LİNK!', accent: '#B366FF', icon: 'coin' },
    { title: 'MÜDÜR ARIYOR', body: 'MESAİYE KAL!', accent: '#FF3366', icon: 'clock' },
    { title: 'TATİL İZNİ', body: 'REDDEDİLDİ :(', accent: '#FFE600', icon: 'cup' }
  ];

  // Safe wrappers for window.LemonBox drawing helpers
  function getLB() {
    return window.LemonBox || {};
  }

  function drawPixelBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var ix = Math.round(x);
    var iy = Math.round(y);
    var iw = Math.round(w);
    var ih = Math.round(h);
    ctx.fillStyle = shadow || '#090A14';
    ctx.fillRect(ix + 2, iy + 2, iw, ih);
    ctx.fillStyle = border || '#3A4270';
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(ix + 2, iy + 2, Math.max(0, iw - 4), Math.max(0, ih - 4));
  }

  function drawPixelText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size || 12) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline !== false) {
      ctx.fillStyle = typeof outline === 'string' ? outline : '#090A14';
      ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, mn, mx) {
    return v < mn ? mn : (v > mx ? mx : v);
  }

  function randRange(rng, mn, mx) {
    return mn + rng() * (mx - mn);
  }

  function randInt(rng, mn, mx) {
    return Math.floor(mn + rng() * (mx - mn + 1));
  }

  function dist(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // Deterministic 9-task schedule ensuring all 4 mechanics appear & never back-to-back
  function buildTaskSchedule(rng) {
    var baseTypes = ['paper', 'spam', 'file', 'plug'];
    var sequence = [];

    // First 4 tasks: shuffled permutation of all 4 types
    var firstBlock = baseTypes.slice();
    for (var i = firstBlock.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = firstBlock[i];
      firstBlock[i] = firstBlock[j];
      firstBlock[j] = tmp;
    }
    for (var a = 0; a < firstBlock.length; a++) {
      sequence.push(firstBlock[a]);
    }

    // Next 4 tasks: shuffled permutation avoiding immediate repeat of sequence[3]
    var secondBlock = baseTypes.slice();
    for (var k = secondBlock.length - 1; k > 0; k--) {
      var m = Math.floor(rng() * (k + 1));
      var tmp2 = secondBlock[k];
      secondBlock[k] = secondBlock[m];
      secondBlock[m] = tmp2;
    }
    if (secondBlock[0] === sequence[sequence.length - 1]) {
      var swapVal = secondBlock[0];
      secondBlock[0] = secondBlock[1];
      secondBlock[1] = swapVal;
    }
    for (var b = 0; b < secondBlock.length; b++) {
      sequence.push(secondBlock[b]);
    }

    // 9th finale task: random type different from 8th (prefer paper/plug/spam/file variety)
    var finaleCandidates = [];
    for (var c = 0; c < baseTypes.length; c++) {
      if (baseTypes[c] !== sequence[sequence.length - 1]) {
        finaleCandidates.push(baseTypes[c]);
      }
    }
    sequence.push(finaleCandidates[Math.floor(rng() * finaleCandidates.length)]);

    // Build per-task deterministic config
    var tasks = [];
    for (var idx = 0; idx < TOTAL_TASKS; idx++) {
      var tType = sequence[idx];
      var cfg = {
        index: idx,
        type: tType,
        seedVal: rng()
      };

      if (tType === 'paper') {
        cfg.paperStamp = idx % 2 === 0 ? 'ACİL!' : 'GİZLİ';
        cfg.pullDistNeeded = 132 + (idx >= 5 ? 10 : 0);
        cfg.jamSkew = (rng() - 0.5) * 8;
      } else if (tType === 'spam') {
        // Pick 4 distinct spam templates
        var pool = SPAM_TEMPLATES.slice();
        for (var s = pool.length - 1; s > 0; s--) {
          var r = Math.floor(rng() * (s + 1));
          var tp = pool[s];
          pool[s] = pool[r];
          pool[r] = tp;
        }
        var slots = [
          { bx: 30, by: 132 },
          { bx: 184, by: 146 },
          { bx: 32, by: 280 },
          { bx: 184, by: 296 }
        ];
        cfg.popups = [];
        for (var p = 0; p < 4; p++) {
          cfg.popups.push({
            id: p,
            x: Math.round(slots[p].bx + randRange(rng, -3, 3)),
            y: Math.round(slots[p].by + randRange(rng, -6, 6)),
            w: 146,
            h: 114,
            title: pool[p].title,
            body: pool[p].body,
            accent: pool[p].accent,
            icon: pool[p].icon
          });
        }
      } else if (tType === 'file') {
        var speedBase = 148 + idx * 5;
        var angle = randRange(rng, 0.35, 0.95);
        var dirX = rng() < 0.5 ? 1 : -1;
        var dirY = rng() < 0.5 ? 1 : -1;
        cfg.startX = Math.round(randRange(rng, 100, 260));
        cfg.startY = Math.round(randRange(rng, 175, 360));
        cfg.vx = Math.cos(angle) * speedBase * dirX;
        cfg.vy = Math.sin(angle) * speedBase * dirY;
        cfg.fanSide = rng() < 0.5 ? 'left' : 'right';
        cfg.docName = idx >= 6 ? 'BÜTÇE.PDF' : 'RAPOR.PDF';
      } else if (tType === 'plug') {
        var presets = [
          { sx: 278, sy: 204, px: 102, py: 282 },
          { sx: 274, sy: 292, px: 100, py: 214 },
          { sx: 262, sy: 184, px: 116, py: 306 }
        ];
        var chosen = presets[Math.floor(rng() * presets.length)];
        cfg.socketX = chosen.sx;
        cfg.socketY = chosen.sy;
        cfg.plugStartX = chosen.px;
        cfg.plugStartY = chosen.py;
      }

      tasks.push(cfg);
    }

    return tasks;
  }

  function computeSpeedBonus(taskTimeLeft) {
    // Full +8 if finished with >= 3.85s left (within 1.15s); scales down cleanly to +1
    var ratio = clamp(taskTimeLeft / 3.85, 0, 1);
    return Math.max(0, Math.min(MAX_SPEED_BONUS, Math.round(ratio * MAX_SPEED_BONUS)));
  }

  function createGame(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = !!api.isHost;
    var totalDuration = Number(api.duration) || GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var schedule = buildTaskSchedule(rng);

    // Core match state
    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTaskIndex = 0;
    var taskElapsed = 0;
    var taskTimeLeft = TASK_DURATION;
    var taskIntroTimer = 0;
    var lastTickSecond = -1;
    var syncTimer = 0;
    var clientProgTimer = 0;
    var failFlashTimer = 0;
    var winFlashTimer = 0;
    var missRipples = [];

    // Per-player live state map
    var pStates = {};
    for (var i = 0; i < players.length; i++) {
      var pl = players[i];
      pStates[pl.id] = {
        id: pl.id,
        progress: 0,
        done: false,
        success: false,
        earned: 0,
        speedBonus: 0,
        streak: 0,
        solvedCount: 0,
        botPlan: null
      };
    }

    // Active local interactive task state
    var localTask = {
      type: 'paper',
      dragging: false,
      lastPointerX: 0,
      lastPointerY: 0,
      // Paper mechanic
      pullProgress: 0,
      lastMilestone: 0,
      paperExitY: 0,
      // Spam mechanic
      popups: [],
      closedCount: 0,
      // File mechanic
      fileX: 180,
      fileY: 270,
      fileVx: 150,
      fileVy: 110,
      fileCaught: false,
      fileStampScale: 0,
      fileWobblePhase: 0,
      // Plug mechanic
      plugX: 100,
      plugY: 280,
      socketX: 276,
      socketY: 204,
      pluggedIn: false,
      plugNear: false,
      sparkTimer: 0
    };

    function getLocalState() {
      return pStates[localId] || null;
    }

    function buildBotPlan(player, taskCfg) {
      var diff = player.difficulty || 'normal';
      var successRate = 0.78;
      var minTime = 1.85;
      var maxTime = 3.65;

      if (diff === 'easy') {
        successRate = 0.56;
        minTime = 2.85;
        maxTime = 4.65;
      } else if (diff === 'hard') {
        successRate = 0.93;
        minTime = 1.15;
        maxTime = 2.55;
      }

      var willSucceed = rng() < successRate;
      var finishAt = willSucceed ? randRange(rng, minTime, maxTime) : TASK_DURATION + 1.0;
      var startDelay = randRange(rng, diff === 'hard' ? 0.18 : 0.35, diff === 'easy' ? 0.95 : 0.62);
      var failPeak = randRange(rng, 0.42, 0.84);

      // Click checkpoints for 'spam' bot realism
      var clickTimes = [];
      if (taskCfg.type === 'spam') {
        var span = Math.max(0.6, (willSucceed ? finishAt : 4.7) - startDelay);
        var count = willSucceed ? 4 : randInt(rng, 1, 3);
        for (var c = 1; c <= count; c++) {
          var frac = c / count;
          var jitter = c === count && willSucceed ? 0 : randRange(rng, -0.18, 0.18);
          clickTimes.push(clamp(startDelay + span * frac + jitter, startDelay + 0.12, willSucceed ? finishAt : 4.8));
        }
        clickTimes.sort(function (a, b) { return a - b; });
        if (willSucceed && clickTimes.length === 4) {
          clickTimes[3] = finishAt;
        }
      }

      return {
        willSucceed: willSucceed,
        finishAt: finishAt,
        startDelay: startDelay,
        failPeak: failPeak,
        clickTimes: clickTimes,
        wobbleSeed: rng() * 6.28
      };
    }

    function initTask(idx) {
      currentTaskIndex = clamp(idx, 0, TOTAL_TASKS - 1);
      taskElapsed = 0;
      taskTimeLeft = TASK_DURATION;
      taskIntroTimer = 0.55;
      lastTickSecond = -1;
      failFlashTimer = 0;
      winFlashTimer = 0;
      missRipples = [];

      var cfg = schedule[currentTaskIndex];
      localTask.type = cfg.type;
      localTask.dragging = false;
      localTask.lastPointerX = 0;
      localTask.lastPointerY = 0;

      // Reset mechanic-specific fields
      localTask.pullProgress = 0;
      localTask.lastMilestone = 0;
      localTask.paperExitY = 0;

      localTask.popups = [];
      localTask.closedCount = 0;
      if (cfg.type === 'spam' && cfg.popups) {
        for (var s = 0; s < cfg.popups.length; s++) {
          var src = cfg.popups[s];
          localTask.popups.push({
            id: src.id,
            x: src.x,
            y: src.y,
            w: src.w,
            h: src.h,
            title: src.title,
            body: src.body,
            accent: src.accent,
            icon: src.icon,
            closed: false,
            wiggle: 0
          });
        }
      }

      localTask.fileX = cfg.startX || 180;
      localTask.fileY = cfg.startY || 260;
      localTask.fileVx = cfg.vx || 155;
      localTask.fileVy = cfg.vy || 115;
      localTask.fileCaught = false;
      localTask.fileStampScale = 0;
      localTask.fileWobblePhase = cfg.seedVal * 6.28;

      localTask.socketX = cfg.socketX || 276;
      localTask.socketY = cfg.socketY || 204;
      localTask.plugX = cfg.plugStartX || 104;
      localTask.plugY = cfg.plugStartY || 280;
      localTask.pluggedIn = false;
      localTask.plugNear = false;
      localTask.sparkTimer = 0;

      // Reset per-player round states
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        var st = pStates[pl.id];
        st.progress = 0;
        st.done = false;
        st.success = false;
        st.earned = 0;
        st.speedBonus = 0;
        st.botPlan = (isHost && pl.isBot) ? buildBotPlan(pl, cfg) : null;
      }
    }

    function broadcastSnapshot() {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      var list = [];
      for (var i = 0; i < players.length; i++) {
        var st = pStates[players[i].id];
        list.push({
          id: st.id,
          progress: Math.round(st.progress * 100) / 100,
          done: st.done,
          success: st.success,
          earned: st.earned,
          speedBonus: st.speedBonus,
          streak: st.streak,
          solvedCount: st.solvedCount
        });
      }
      api.broadcastPublic({
        taskIndex: currentTaskIndex,
        players: list
      });
    }

    function awardPlayerSuccess(pid, remainingSec, triggerLocalFx) {
      var st = pStates[pid];
      if (!st || st.done) return;

      var bonus = computeSpeedBonus(remainingSec);
      var totalPts = BASE_POINTS + bonus;

      st.progress = 1;
      st.done = true;
      st.success = true;
      st.earned = totalPts;
      st.speedBonus = bonus;
      st.streak += 1;
      st.solvedCount += 1;

      if (isHost) {
        api.addScore(pid, totalPts);
      }

      if (triggerLocalFx) {
        winFlashTimer = 0.55;
        var cfg = schedule[currentTaskIndex];
        var meta = TASK_META[cfg.type];
        if (st.streak >= 2 && api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(st.streak);
        } else if (api.sfx && typeof api.sfx.good === 'function') {
          api.sfx.good();
        }
        api.burst(180, 270, meta.accent, 18);
        api.burst(180, 270, PAL.green, 12);
        var label = bonus > 0 ? ('+' + BASE_POINTS + ' +' + bonus + ' HIZ!') : ('+' + BASE_POINTS + ' PT!');
        api.popup(180, 232, label, PAL.green);
        api.shake(5);
      }

      if (isHost) {
        broadcastSnapshot();
      }
    }

    function completeLocalTask() {
      var st = getLocalState();
      if (!st || st.done || !started) return;

      if (isHost) {
        awardPlayerSuccess(localId, taskTimeLeft, true);
      } else {
        // Optimistic immediate local celebration + notify host
        var bonus = computeSpeedBonus(taskTimeLeft);
        var totalPts = BASE_POINTS + bonus;
        st.progress = 1;
        st.done = true;
        st.success = true;
        st.earned = totalPts;
        st.speedBonus = bonus;
        st.streak += 1;
        st.solvedCount += 1;
        winFlashTimer = 0.55;

        var cfg = schedule[currentTaskIndex];
        var meta = TASK_META[cfg.type];
        if (st.streak >= 2 && api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(st.streak);
        } else if (api.sfx && typeof api.sfx.good === 'function') {
          api.sfx.good();
        }
        api.burst(180, 270, meta.accent, 18);
        api.burst(180, 270, PAL.green, 12);
        var label = bonus > 0 ? ('+' + BASE_POINTS + ' +' + bonus + ' HIZ!') : ('+' + BASE_POINTS + ' PT!');
        api.popup(180, 232, label, PAL.green);
        api.shake(5);

        api.sendAction({
          type: 'TASK_COMPLETE',
          taskIndex: currentTaskIndex,
          taskTimeLeft: taskTimeLeft
        });
      }
    }

    function finalizeUnfinishedTask() {
      var localFailed = false;
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = pStates[pl.id];
        if (!st.done) {
          st.done = true;
          st.success = false;
          st.earned = 0;
          st.speedBonus = 0;
          st.streak = 0;
          if (pl.id === localId) {
            localFailed = true;
          }
        }
      }

      if (localFailed) {
        failFlashTimer = 0.5;
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        api.shake(7);
        api.popup(180, 250, 'KRİZ! 0 PT', PAL.pink);
      }
    }

    function updateBots(dt) {
      if (!isHost) return;
      var cfg = schedule[currentTaskIndex];
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var st = pStates[pl.id];
        if (!st || st.done || !st.botPlan) continue;

        var plan = st.botPlan;
        if (taskElapsed < plan.startDelay) {
          st.progress = 0;
          continue;
        }

        if (plan.willSucceed && taskElapsed >= plan.finishAt) {
          var rem = Math.max(0.05, TASK_DURATION - plan.finishAt);
          awardPlayerSuccess(pl.id, rem, false);
          continue;
        }

        // Mechanic-specific realistic progress curve
        if (cfg.type === 'spam') {
          var hits = 0;
          for (var c = 0; c < plan.clickTimes.length; c++) {
            if (taskElapsed >= plan.clickTimes[c]) hits++;
          }
          st.progress = clamp(hits / 4, 0, 0.95);
        } else if (cfg.type === 'file') {
          // Chasing progress fluctuates low until instant catch
          var chaseSpan = Math.max(0.5, (plan.willSucceed ? plan.finishAt : 4.8) - plan.startDelay);
          var chaseT = clamp((taskElapsed - plan.startDelay) / chaseSpan, 0, 1);
          var osc = 0.08 * Math.sin(taskElapsed * 5.2 + plan.wobbleSeed);
          st.progress = clamp(0.14 + chaseT * (plan.willSucceed ? 0.55 : plan.failPeak * 0.65) + osc, 0.08, 0.72);
        } else if (cfg.type === 'paper') {
          // Tugging bursts with subtle resistance
          var durP = Math.max(0.5, (plan.willSucceed ? plan.finishAt : 4.85) - plan.startDelay);
          var rawP = clamp((taskElapsed - plan.startDelay) / durP, 0, 1);
          var tug = Math.sin(rawP * Math.PI * 4 + plan.wobbleSeed) * 0.045;
          var peakP = plan.willSucceed ? 0.96 : plan.failPeak;
          st.progress = clamp(rawP * peakP + tug, 0, 0.96);
        } else {
          // Plug drag: smooth S-curve toward socket
          var durPl = Math.max(0.5, (plan.willSucceed ? plan.finishAt : 4.85) - plan.startDelay);
          var rawPl = clamp((taskElapsed - plan.startDelay) / durPl, 0, 1);
          var smooth = rawPl * rawPl * (3 - 2 * rawPl);
          var peakPl = plan.willSucceed ? 0.96 : plan.failPeak;
          st.progress = clamp(smooth * peakPl, 0, 0.96);
        }
      }
      // dt used indirectly via taskElapsed
      void dt;
    }

    function updateLocalTaskPhysics(dt) {
      var cfg = schedule[currentTaskIndex];
      var st = getLocalState();
      var done = st ? st.done : false;

      if (cfg.type === 'paper') {
        if (done && st.success) {
          localTask.paperExitY = Math.min(180, localTask.paperExitY + 340 * dt);
        } else if (!localTask.dragging && localTask.pullProgress > 0 && !done) {
          // Slight rubbery jam retraction when finger lifts early
          localTask.pullProgress = Math.max(0, localTask.pullProgress - 0.16 * dt);
          if (st) st.progress = localTask.pullProgress;
        }
      } else if (cfg.type === 'spam') {
        for (var i = 0; i < localTask.popups.length; i++) {
          if (localTask.popups[i].wiggle > 0) {
            localTask.popups[i].wiggle = Math.max(0, localTask.popups[i].wiggle - dt);
          }
        }
      } else if (cfg.type === 'file') {
        localTask.fileWobblePhase += dt * 7.5;
        if (localTask.fileCaught) {
          localTask.fileStampScale = Math.min(1, localTask.fileStampScale + dt * 6.5);
        } else if (started && !done) {
          // Fluttering flight inside safe arena bounds
          var minX = ARENA_X + 42;
          var maxX = ARENA_X + ARENA_W - 42;
          var minY = ARENA_Y + 52;
          var maxY = ARENA_Y + ARENA_H - 48;

          var gustY = Math.sin(localTask.fileWobblePhase) * 46;
          localTask.fileX += localTask.fileVx * dt;
          localTask.fileY += (localTask.fileVy + gustY) * dt;

          if (localTask.fileX < minX) {
            localTask.fileX = minX;
            localTask.fileVx = Math.abs(localTask.fileVx);
          } else if (localTask.fileX > maxX) {
            localTask.fileX = maxX;
            localTask.fileVx = -Math.abs(localTask.fileVx);
          }

          if (localTask.fileY < minY) {
            localTask.fileY = minY;
            localTask.fileVy = Math.abs(localTask.fileVy);
          } else if (localTask.fileY > maxY) {
            localTask.fileY = maxY;
            localTask.fileVy = -Math.abs(localTask.fileVy);
          }
        }
      } else if (cfg.type === 'plug') {
        localTask.sparkTimer += dt;
        if (!localTask.pluggedIn && !localTask.dragging && !done) {
          // Gentle gravity sag when dangling loose
          var maxHangY = 330;
          if (localTask.plugY < maxHangY) {
            localTask.plugY = Math.min(maxHangY, localTask.plugY + 18 * dt);
          }
        }
        var dSock = dist(localTask.plugX, localTask.plugY, localTask.socketX, localTask.socketY);
        localTask.plugNear = !localTask.pluggedIn && dSock < 76;
      }

      // Update miss ripples
      for (var r = missRipples.length - 1; r >= 0; r--) {
        missRipples[r].life -= dt;
        if (missRipples[r].life <= 0) {
          missRipples.splice(r, 1);
        }
      }
    }

    function sendClientProgress(force) {
      if (isHost) return;
      var st = getLocalState();
      if (!st || st.done) return;
      if (force || clientProgTimer >= 0.22) {
        clientProgTimer = 0;
        api.sendAction({
          type: 'TASK_PROGRESS',
          taskIndex: currentTaskIndex,
          progress: st.progress
        });
      }
    }

    // Initialize Task #0 immediately so render() before start() shows a full crisp preview
    initTask(0);

    // =========================================================================
    // INPUT HANDLERS (MOBILE-FIRST TOUCH TARGETS >= 44x44px)
    // =========================================================================
    function handlePointerDown(x, y, playerId) {
      if (!started || destroyed) return;
      if (playerId && playerId !== localId) return;
      var st = getLocalState();
      if (!st || st.done) return;

      var cfg = schedule[currentTaskIndex];

      if (cfg.type === 'paper') {
        var paperTop = 248;
        var paperH = 98 + localTask.pullProgress * 124;
        var paperLeft = 114;
        var paperW = 132;
        // Generous hit area around jammed paper (+28px all sides)
        if (x >= paperLeft - 30 && x <= paperLeft + paperW + 30 &&
            y >= paperTop - 24 && y <= paperTop + paperH + 38) {
          localTask.dragging = true;
          localTask.lastPointerX = x;
          localTask.lastPointerY = y;
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        }
      } else if (cfg.type === 'spam') {
        var hitX = false;
        var hitBody = null;
        // Check in reverse paint order (topmost first)
        for (var i = localTask.popups.length - 1; i >= 0; i--) {
          var pop = localTask.popups[i];
          if (pop.closed) continue;
          // Big 48x48 touch hitbox centered on red X button
          var btnCx = pop.x + pop.w - 18;
          var btnCy = pop.y + 15;
          if (Math.abs(x - btnCx) <= 25 && Math.abs(y - btnCy) <= 25) {
            pop.closed = true;
            localTask.closedCount += 1;
            st.progress = localTask.closedCount / 4;
            api.burst(btnCx, btnCy, pop.accent, 10);
            if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
            sendClientProgress(true);
            hitX = true;
            if (localTask.closedCount >= 4) {
              completeLocalTask();
            }
            break;
          }
          if (!hitBody && x >= pop.x && x <= pop.x + pop.w && y >= pop.y && y <= pop.y + pop.h) {
            hitBody = pop;
          }
        }
        if (!hitX && hitBody) {
          hitBody.wiggle = 0.28;
          api.popup(x, y - 10, "X'E BAS!", PAL.yellow);
          api.shake(3);
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        }
      } else if (cfg.type === 'file') {
        // Generous 90x98px tap target centered on flying RAPOR.PDF
        if (Math.abs(x - localTask.fileX) <= 46 && Math.abs(y - localTask.fileY) <= 50) {
          localTask.fileCaught = true;
          localTask.fileStampScale = 0.1;
          api.burst(localTask.fileX, localTask.fileY, PAL.cyan, 16);
          completeLocalTask();
        } else if (x >= ARENA_X && x <= ARENA_X + ARENA_W && y >= ARENA_Y && y <= ARENA_Y + ARENA_H) {
          missRipples.push({ x: x, y: y, life: 0.32, maxLife: 0.32 });
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        }
      } else if (cfg.type === 'plug') {
        // Generous 80x80 touch target centered on loose plug
        if (dist(x, y, localTask.plugX, localTask.plugY) <= 44) {
          localTask.dragging = true;
          localTask.lastPointerX = x;
          localTask.lastPointerY = y;
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        }
      }
    }

    function handlePointerMove(x, y, playerId) {
      if (!started || destroyed) return;
      if (playerId && playerId !== localId) return;
      var st = getLocalState();
      if (!st || st.done || !localTask.dragging) return;

      var cfg = schedule[currentTaskIndex];

      if (cfg.type === 'paper') {
        var dy = y - localTask.lastPointerY;
        localTask.lastPointerX = x;
        localTask.lastPointerY = y;
        if (dy > 0) {
          var needed = cfg.pullDistNeeded || 132;
          localTask.pullProgress = clamp(localTask.pullProgress + dy / needed, 0, 1);
          st.progress = localTask.pullProgress;
          var milestone = Math.floor(localTask.pullProgress * 4);
          if (milestone > localTask.lastMilestone && milestone < 4) {
            localTask.lastMilestone = milestone;
            api.burst(180, 260, PAL.paper, 6);
            if (api.sfx && typeof api.sfx.tick === 'function') api.sfx.tick();
          }
          sendClientProgress(false);
          if (localTask.pullProgress >= 1) {
            localTask.dragging = false;
            completeLocalTask();
          }
        }
      } else if (cfg.type === 'plug') {
        localTask.plugX = clamp(x, ARENA_X + 26, ARENA_X + ARENA_W - 26);
        localTask.plugY = clamp(y, ARENA_Y + 26, ARENA_Y + ARENA_H - 26);

        var startDist = Math.max(60, dist(cfg.plugStartX, cfg.plugStartY, localTask.socketX, localTask.socketY));
        var curDist = dist(localTask.plugX, localTask.plugY, localTask.socketX, localTask.socketY);
        st.progress = clamp(1 - curDist / startDist, 0, 0.94);
        sendClientProgress(false);

        if (curDist <= 42) {
          localTask.plugX = localTask.socketX;
          localTask.plugY = localTask.socketY;
          localTask.pluggedIn = true;
          localTask.dragging = false;
          api.burst(localTask.socketX, localTask.socketY, PAL.cyan, 16);
          api.burst(localTask.socketX, localTask.socketY, PAL.yellow, 10);
          completeLocalTask();
        }
      }
    }

    function handlePointerUp(x, y, playerId) {
      if (playerId && playerId !== localId) return;
      if (!localTask.dragging) return;
      localTask.dragging = false;

      var st = getLocalState();
      if (!started || !st || st.done) return;

      var cfg = schedule[currentTaskIndex];
      if (cfg.type === 'plug' && !localTask.pluggedIn) {
        // Magnetic snap forgiveness on release near socket
        if (dist(localTask.plugX, localTask.plugY, localTask.socketX, localTask.socketY) <= 58) {
          localTask.plugX = localTask.socketX;
          localTask.plugY = localTask.socketY;
          localTask.pluggedIn = true;
          api.burst(localTask.socketX, localTask.socketY, PAL.cyan, 16);
          completeLocalTask();
        }
      }
      void x;
      void y;
    }

    function handleKeyDown(key) {
      if (!started || destroyed) return;
      var st = getLocalState();
      if (!st || st.done) return;

      var k = String(key || '').toLowerCase();
      var cfg = schedule[currentTaskIndex];

      if (cfg.type === 'paper') {
        if (k === 'arrowdown' || k === 's' || k === ' ' || k === 'enter') {
          localTask.pullProgress = clamp(localTask.pullProgress + 0.26, 0, 1);
          st.progress = localTask.pullProgress;
          api.burst(180, 260, PAL.paper, 6);
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
          sendClientProgress(true);
          if (localTask.pullProgress >= 1) completeLocalTask();
        }
      } else if (cfg.type === 'spam') {
        if (k === ' ' || k === 'enter' || k === '1' || k === '2' || k === '3' || k === '4') {
          for (var i = 0; i < localTask.popups.length; i++) {
            if (!localTask.popups[i].closed) {
              var p = localTask.popups[i];
              p.closed = true;
              localTask.closedCount += 1;
              st.progress = localTask.closedCount / 4;
              api.burst(p.x + p.w - 18, p.y + 15, p.accent, 10);
              if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
              sendClientProgress(true);
              if (localTask.closedCount >= 4) completeLocalTask();
              break;
            }
          }
        }
      } else if (cfg.type === 'file') {
        if (k === ' ' || k === 'enter') {
          localTask.fileCaught = true;
          localTask.fileStampScale = 0.1;
          api.burst(localTask.fileX, localTask.fileY, PAL.cyan, 16);
          completeLocalTask();
        }
      } else if (cfg.type === 'plug') {
        if (k === ' ' || k === 'enter' || k === 'arrowright' || k === 'd') {
          var dx = localTask.socketX - localTask.plugX;
          var dy = localTask.socketY - localTask.plugY;
          localTask.plugX += dx * 0.38;
          localTask.plugY += dy * 0.38;
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
          if (dist(localTask.plugX, localTask.plugY, localTask.socketX, localTask.socketY) <= 44) {
            localTask.plugX = localTask.socketX;
            localTask.plugY = localTask.socketY;
            localTask.pluggedIn = true;
            api.burst(localTask.socketX, localTask.socketY, PAL.cyan, 16);
            completeLocalTask();
          } else {
            var startD = Math.max(60, dist(cfg.plugStartX, cfg.plugStartY, localTask.socketX, localTask.socketY));
            st.progress = clamp(1 - dist(localTask.plugX, localTask.plugY, localTask.socketX, localTask.socketY) / startD, 0, 0.94);
            sendClientProgress(true);
          }
        }
      }
    }

    // =========================================================================
    // PIXEL ART RENDERERS
    // =========================================================================
    function renderTopBanner(ctx) {
      var cfg = schedule[currentTaskIndex];
      var meta = TASK_META[cfg.type];
      var st = getLocalState();
      var urgent = started && st && !st.done && taskTimeLeft <= 1.5;

      var borderCol = urgent && (Math.floor(animTime * 10) % 2 === 0) ? PAL.pink : meta.accent;
      drawPixelBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, PAL.bgCard, borderCol, PAL.shadow);

      // Left task counter pill (x: 16..94, y: 16..46)
      drawPixelBox(ctx, 16, 16, 78, 30, PAL.bgPanel, PAL.border, PAL.shadow);
      drawPixelText(ctx, 'GÖREV', 55, 24, 8, PAL.muted, 'center', PAL.shadow);
      drawPixelText(ctx, (currentTaskIndex + 1) + '/' + TOTAL_TASKS, 55, 37, 11, PAL.yellow, 'center', PAL.shadow);

      // Center task command headline
      var headline = meta.title;
      var headColor = meta.accent;
      if (st && st.done) {
        headline = st.success ? 'GÖREV TAMAM!' : 'SÜRE BİTTİ!';
        headColor = st.success ? PAL.green : PAL.pink;
      }
      drawPixelText(ctx, headline, 192, 31, 14.5, headColor, 'center', PAL.shadow);

      // Right 5s task countdown box (x: 290..344, y: 16..46)
      var timerBg = urgent ? '#3B1122' : PAL.bgPanel;
      var timerCol = urgent ? PAL.pink : (taskTimeLeft <= 2.5 ? PAL.yellow : PAL.cyan);
      drawPixelBox(ctx, 290, 16, 54, 30, timerBg, urgent ? PAL.pink : PAL.border, PAL.shadow);
      drawPixelText(ctx, taskTimeLeft.toFixed(1) + 's', 317, 31, 12, timerCol, 'center', PAL.shadow);

      // Micro-task 5-second bar inside bottom of banner (y: 52..61)
      var barX = 16;
      var barY = 52;
      var barW = 328;
      var barH = 9;
      ctx.fillStyle = PAL.bgDark;
      ctx.fillRect(barX, barY, barW, barH);
      var ratio = clamp(taskTimeLeft / TASK_DURATION, 0, 1);
      var fillW = Math.round((barW - 2) * ratio);
      var fillCol = ratio > 0.5 ? PAL.green : (ratio > 0.28 ? PAL.yellow : PAL.pink);
      if (fillW > 0) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(barX + 1, barY + 1, fillW, barH - 2);
        // Highlight pixel edge
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(barX + 1, barY + 1, fillW, 2);
      }
    }

    function renderOfficeBackdrop(ctx) {
      var cfg = schedule[currentTaskIndex];
      var meta = TASK_META[cfg.type];
      var st = getLocalState();
      var urgent = started && st && !st.done && taskTimeLeft <= 1.5;

      var frameCol = PAL.border;
      if (winFlashTimer > 0) frameCol = PAL.green;
      else if (failFlashTimer > 0 || (urgent && Math.floor(animTime * 10) % 2 === 0)) frameCol = PAL.pink;

      drawPixelBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, PAL.wall, frameCol, PAL.shadow);

      // Subtle Open-Office cubicle wall panels & pixel window blinds
      ctx.fillStyle = PAL.wallGrid;
      for (var gx = FIELD_X + 36; gx < FIELD_X + FIELD_W - 10; gx += 48) {
        ctx.fillRect(gx, FIELD_Y + 38, 2, FIELD_H - 94);
      }
      // Office blind slats at upper wall
      ctx.fillStyle = '#191D38';
      ctx.fillRect(FIELD_X + 8, FIELD_Y + 40, FIELD_W - 16, 46);
      ctx.fillStyle = '#202648';
      for (var by = FIELD_Y + 46; by < FIELD_Y + 84; by += 8) {
        ctx.fillRect(FIELD_X + 14, by, FIELD_W - 28, 3);
      }

      // Desk surface band near lower portion of arena (for paper & file & plug)
      if (cfg.type !== 'spam') {
        ctx.fillStyle = PAL.deskTop;
        ctx.fillRect(FIELD_X + 4, 412, FIELD_W - 8, 66);
        ctx.fillStyle = '#323962';
        ctx.fillRect(FIELD_X + 4, 412, FIELD_W - 8, 4);
        ctx.fillStyle = PAL.deskFront;
        ctx.fillRect(FIELD_X + 4, 456, FIELD_W - 8, 22);

        // Decorative pixel coffee mug on right desk corner (subtle background prop)
        ctx.fillStyle = '#2F3660';
        ctx.fillRect(314, 396, 16, 18);
        ctx.fillRect(330, 400, 5, 10);
        ctx.fillStyle = '#4B558A';
        ctx.fillRect(316, 398, 4, 12);
      }

      // Instruction strip at top of playfield (y: 80..106)
      drawPixelBox(ctx, 18, 80, 324, 26, PAL.bgPanel, meta.accent, PAL.shadow);
      drawPixelText(ctx, meta.hint, 180, 93, 10, PAL.white, 'center', PAL.shadow);

      // Local progress bar at bottom of playfield (y: 482..502)
      var prog = st ? clamp(st.progress, 0, 1) : 0;
      drawPixelBox(ctx, 18, 482, 324, 20, PAL.bgDark, PAL.border, PAL.shadow);
      var pw = Math.round(318 * prog);
      if (pw > 0) {
        ctx.fillStyle = (st && st.done && st.success) ? PAL.green : meta.accent;
        ctx.fillRect(21, 485, pw, 14);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(21, 485, pw, 3);
      }
      var progLabel = (st && st.done)
        ? (st.success ? (meta.winText + ' (+' + st.earned + ')') : 'BAŞARISIZ (0 PT)')
        : ('İLERLEME: %' + Math.round(prog * 100));
      drawPixelText(ctx, progLabel, 180, 492, 9.5, PAL.white, 'center', PAL.shadow);
    }

    // -------------------------------------------------------------------------
    // TASK 1 RENDER: KÂĞIT ÇEK (Printer Jam)
    // -------------------------------------------------------------------------
    function renderPaperTask(ctx, cfg) {
      var st = getLocalState();
      var solved = st && st.done && st.success;

      // Printer rattle jitter while jammed
      var jx = 0;
      var jy = 0;
      if (!solved && started) {
        var shakeAmp = localTask.dragging ? 2.5 : 1.2;
        jx = Math.round(Math.sin(animTime * 42) * shakeAmp);
        jy = Math.round(Math.cos(animTime * 36) * (shakeAmp * 0.6));
      }

      var px = 54 + jx;
      var py = 132 + jy;
      var pw = 252;
      var ph = 134;

      // Steam puffs from angry jammed printer
      if (!solved) {
        for (var sm = 0; sm < 3; sm++) {
          var cycle = (animTime * 1.4 + sm * 0.33) % 1;
          var sx = 104 + sm * 76 + Math.sin(cycle * 6) * 6;
          var sy = 128 - cycle * 22;
          var sz = Math.round(6 + cycle * 6);
          ctx.save();
          ctx.globalAlpha = (1 - cycle) * 0.55;
          ctx.fillStyle = PAL.pink;
          ctx.fillRect(Math.round(sx - sz / 2), Math.round(sy - sz / 2), sz, sz);
          ctx.restore();
        }
      }

      // Top paper input tray
      drawPixelBox(ctx, px + 44, py - 18, 164, 24, '#2A3054', PAL.shadow, PAL.shadow);
      ctx.fillStyle = '#D7DDF5';
      ctx.fillRect(px + 54, py - 14, 144, 16);
      ctx.fillStyle = '#A6B0DA';
      ctx.fillRect(px + 54, py - 10, 144, 2);
      ctx.fillRect(px + 54, py - 6, 144, 2);

      // Printer main body
      drawPixelBox(ctx, px, py, pw, ph, '#3B446E', '#6774AB', PAL.shadow);
      // Top bevel highlight
      ctx.fillStyle = '#525E94';
      ctx.fillRect(px + 4, py + 4, pw - 8, 14);
      // Lower front bezel
      ctx.fillStyle = '#262C4D';
      ctx.fillRect(px + 10, py + 74, pw - 20, 52);

      // Printer LCD panel
      var lcdFill = solved ? '#0D3828' : '#331120';
      var lcdBorder = solved ? PAL.green : PAL.pink;
      drawPixelBox(ctx, px + 18, py + 24, 138, 36, lcdFill, lcdBorder, PAL.shadow);
      var blinkErr = Math.floor(animTime * 6) % 2 === 0;
      var lcdText = solved ? 'HAZIR! :D' : (blinkErr ? 'SIKIŞTI! E04' : 'KAĞIT ÇEK!');
      drawPixelText(ctx, lcdText, px + 87, py + 42, 10.5, solved ? PAL.green : (blinkErr ? PAL.pink : PAL.yellow), 'center', PAL.shadow);

      // Control LEDs & buttons on right side of printer
      var led1 = solved ? PAL.green : (blinkErr ? PAL.pink : '#5E1A2E');
      var led2 = solved ? PAL.cyan : (blinkErr ? '#5E5314' : PAL.yellow);
      ctx.fillStyle = PAL.shadow;
      ctx.fillRect(px + 170, py + 26, 16, 16);
      ctx.fillStyle = led1;
      ctx.fillRect(px + 172, py + 28, 12, 12);

      ctx.fillStyle = PAL.shadow;
      ctx.fillRect(px + 194, py + 26, 16, 16);
      ctx.fillStyle = led2;
      ctx.fillRect(px + 196, py + 28, 12, 12);

      // Decorative keypad buttons
      ctx.fillStyle = '#1E2340';
      ctx.fillRect(px + 170, py + 48, 62, 12);
      ctx.fillStyle = '#7E8BC2';
      ctx.fillRect(px + 174, py + 51, 14, 6);
      ctx.fillRect(px + 194, py + 51, 14, 6);
      ctx.fillRect(px + 214, py + 51, 14, 6);

      // Dark output slot
      ctx.fillStyle = PAL.bgDark;
      ctx.fillRect(px + 32, py + 104, pw - 64, 18);
      ctx.fillStyle = '#181C34';
      ctx.fillRect(px + 36, py + 106, pw - 72, 6);

      // Jammed Paper Sheet coming out of slot
      var pullOffset = Math.round(localTask.pullProgress * 116 + localTask.paperExitY);
      var paperW = 132;
      var paperH = 104;
      var paperX = Math.round(180 - paperW / 2 + (localTask.dragging ? Math.sin(animTime * 48) * 2 : 0));
      var paperTopY = Math.round(py + 112 + pullOffset * 0.72);
      var paperBottomY = Math.min(472, paperTopY + paperH);
      var drawH = paperBottomY - paperTopY;

      if (drawH > 8) {
        // Drop shadow
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(paperX + 4, paperTopY + 4, paperW, drawH);

        // Paper border & white body
        ctx.fillStyle = localTask.dragging ? PAL.yellow : '#8D98C8';
        ctx.fillRect(paperX - 2, paperTopY - 2, paperW + 4, drawH + 4);
        ctx.fillStyle = PAL.paper;
        ctx.fillRect(paperX, paperTopY, paperW, drawH);

        // Wrinkle fold shading bands
        ctx.fillStyle = PAL.paperShade;
        ctx.fillRect(paperX, paperTopY, paperW, 10);
        if (drawH > 46) {
          ctx.fillRect(paperX + 8, paperTopY + 26, paperW - 16, 4);
          ctx.fillRect(paperX + 8, paperTopY + 38, paperW - 34, 4);
          ctx.fillRect(paperX + 8, paperTopY + 50, paperW - 22, 4);
        }

        // Red office stamp on paper
        if (drawH > 62) {
          drawPixelBox(ctx, paperX + 26, paperTopY + 14, 80, 22, '#FFF0F4', PAL.pink, 'transparent');
          drawPixelText(ctx, cfg.paperStamp || 'ACİL!', paperX + 66, paperTopY + 25, 10, PAL.pink, 'center', false);
        }

        // Grab handle zone at bottom of paper
        if (!solved && drawH > 76) {
          var handleY = paperBottomY - 26;
          ctx.fillStyle = localTask.dragging ? PAL.yellow : '#E1E7FF';
          ctx.fillRect(paperX + 12, handleY, paperW - 24, 18);
          drawPixelText(ctx, 'TUT & ÇEK', paperX + paperW / 2, handleY + 9, 9, PAL.bgDark, 'center', false);
        }
      }

      // Animated downward guide arrows below paper
      if (!solved) {
        var bounce = Math.round(Math.sin(animTime * 9) * 5);
        var arrowBaseY = Math.min(448, paperBottomY + 20 + bounce);
        for (var a = 0; a < 3; a++) {
          var ax = 136 + a * 44;
          var ay = arrowBaseY + (a === 1 ? 6 : 0);
          ctx.fillStyle = PAL.shadow;
          ctx.fillRect(ax - 8, ay - 4, 16, 6);
          ctx.fillRect(ax - 4, ay + 2, 8, 6);
          ctx.fillStyle = PAL.yellow;
          ctx.fillRect(ax - 7, ay - 5, 14, 5);
          ctx.fillRect(ax - 3, ay, 6, 5);
        }
      }
    }

    // -------------------------------------------------------------------------
    // TASK 2 RENDER: SPAM KAPAT (4 Popup Windows)
    // -------------------------------------------------------------------------
    function renderSpamIcon(ctx, iconType, cx, cy, accent) {
      var x = Math.round(cx - 12);
      var y = Math.round(cy - 12);
      if (iconType === 'cup') {
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(x + 2, y + 6, 18, 16);
        ctx.fillStyle = accent;
        ctx.fillRect(x + 4, y + 8, 14, 12);
        ctx.fillStyle = PAL.white;
        ctx.fillRect(x + 18, y + 10, 4, 8);
        ctx.fillRect(x + 7, y + 2, 2, 4);
        ctx.fillRect(x + 13, y + 2, 2, 4);
      } else if (iconType === 'clock') {
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(x + 2, y + 2, 20, 20);
        ctx.fillStyle = PAL.white;
        ctx.fillRect(x + 4, y + 4, 16, 16);
        ctx.fillStyle = PAL.pink;
        ctx.fillRect(x + 11, y + 6, 2, 7);
        ctx.fillRect(x + 11, y + 11, 6, 2);
      } else if (iconType === 'coin') {
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(x + 4, y + 2, 16, 20);
        ctx.fillStyle = PAL.yellow;
        ctx.fillRect(x + 6, y + 4, 12, 16);
        ctx.fillStyle = '#FFF7A8';
        ctx.fillRect(x + 8, y + 6, 4, 12);
      } else {
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(x + 2, y + 4, 20, 18);
        ctx.fillStyle = accent;
        ctx.fillRect(x + 4, y + 6, 16, 14);
        ctx.fillStyle = PAL.bgDark;
        ctx.fillRect(x + 11, y + 8, 2, 6);
        ctx.fillRect(x + 11, y + 16, 2, 2);
      }
    }

    function renderSpamTask(ctx) {
      var st = getLocalState();
      var solved = st && st.done && st.success;

      // Retro Office Monitor Bezel (x: 18..342, y: 112..474)
      drawPixelBox(ctx, 18, 112, 324, 362, '#1A203C', '#566399', PAL.shadow);
      // Desktop Screen inner area
      ctx.fillStyle = solved ? '#10342A' : '#132040';
      ctx.fillRect(24, 118, 312, 324);

      // Subtle desktop wallpaper pixel grid
      ctx.fillStyle = solved ? '#154738' : '#192A52';
      for (var wy = 132; wy < 436; wy += 24) {
        ctx.fillRect(24, wy, 312, 1);
      }

      // Desktop taskbar at bottom of monitor
      ctx.fillStyle = '#2B345E';
      ctx.fillRect(24, 442, 312, 26);
      ctx.fillStyle = '#475591';
      ctx.fillRect(24, 442, 312, 2);
      drawPixelBox(ctx, 28, 446, 74, 18, PAL.green, PAL.shadow, 'transparent');
      drawPixelText(ctx, 'OFİS-OS', 65, 455, 8.5, PAL.bgDark, 'center', false);
      drawPixelText(ctx, 'KAPATILAN: ' + localTask.closedCount + '/4', 248, 455, 9, PAL.white, 'center', PAL.shadow);

      // Clean screen message when all 4 closed
      if (solved) {
        drawPixelBox(ctx, 74, 212, 212, 126, '#143E31', PAL.green, PAL.shadow);
        drawPixelText(ctx, '0 SPAM!', 180, 250, 20, PAL.green, 'center', PAL.shadow);
        drawPixelText(ctx, 'SİSTEM TERTEMİZ :)', 180, 286, 11, PAL.white, 'center', PAL.shadow);
        drawPixelText(ctx, 'VERİMLİLİK %100', 180, 312, 9.5, PAL.yellow, 'center', PAL.shadow);
        return;
      }

      // Render open spam popup windows
      for (var i = 0; i < localTask.popups.length; i++) {
        var pop = localTask.popups[i];
        if (pop.closed) continue;

        var wx = pop.x;
        var wy2 = pop.y;
        if (pop.wiggle > 0) {
          wx += Math.round(Math.sin(animTime * 60) * 5);
        }

        // Window frame
        drawPixelBox(ctx, wx, wy2, pop.w, pop.h, '#1C2242', pop.accent, PAL.shadow);

        // Titlebar
        ctx.fillStyle = pop.accent;
        ctx.fillRect(wx + 2, wy2 + 2, pop.w - 4, 26);

        // Title text (left-aligned, clear of X button)
        drawPixelText(ctx, pop.title.slice(0, 11), wx + 8, wy2 + 15, 8.5, PAL.bgDark, 'left', false);

        // Big crisp red 'X' close button (30x24 visual, 48x48 touch hitbox!)
        var bx = wx + pop.w - 33;
        var by = wy2 + 3;
        var pulseX = Math.floor(animTime * 6 + i) % 2 === 0;
        drawPixelBox(ctx, bx, by, 30, 24, pulseX ? PAL.pink : '#D91E4D', PAL.white, PAL.shadow);
        drawPixelText(ctx, 'X', bx + 15, by + 12, 13, PAL.white, 'center', PAL.shadow);

        // Popup interior content
        renderSpamIcon(ctx, pop.icon, wx + 26, wy2 + 66, pop.accent);
        drawPixelText(ctx, pop.body, wx + 88, wy2 + 58, 9, PAL.white, 'center', PAL.shadow);

        // Fake decoy button inside body (visual gag)
        drawPixelBox(ctx, wx + 48, wy2 + 76, 86, 24, '#2A335C', PAL.border, PAL.shadow);
        drawPixelText(ctx, 'TAMAM', wx + 91, wy2 + 88, 8.5, PAL.muted, 'center', PAL.shadow);
      }
    }

    // -------------------------------------------------------------------------
    // TASK 3 RENDER: DOSYA YAKALA (Flying RAPOR.PDF)
    // -------------------------------------------------------------------------
    function renderFileTask(ctx, cfg) {
      var st = getLocalState();
      var solved = st && st.done && st.success;

      // Desk Fan blowing wind streaks from left or right edge
      var fanLeft = cfg.fanSide !== 'right';
      var fanX = fanLeft ? 28 : 300;
      var fanY = 342;

      // Wind streaks across open office
      ctx.save();
      for (var w = 0; w < 6; w++) {
        var speed = 130 + w * 24;
        var phase = (animTime * speed + w * 73) % 300;
        var wx = fanLeft ? (38 + phase) : (322 - phase);
        var wy = 148 + w * 46 + Math.sin(animTime * 4 + w) * 8;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.18)';
        ctx.fillRect(Math.round(wx), Math.round(wy), 34, 3);
      }
      ctx.restore();

      // Decorative faded background sticky notes (clearly muted, non-target)
      ctx.save();
      ctx.globalAlpha = 0.25;
      var note1X = 64 + Math.round(Math.sin(animTime * 1.8) * 14);
      var note1Y = 176 + Math.round(Math.cos(animTime * 2.1) * 10);
      ctx.fillStyle = '#4A4E82';
      ctx.fillRect(note1X, note1Y, 18, 18);
      var note2X = 276 + Math.round(Math.cos(animTime * 1.6) * 12);
      var note2Y = 324 + Math.round(Math.sin(animTime * 2.3) * 10);
      ctx.fillRect(note2X, note2Y, 16, 16);
      ctx.restore();

      // Pixel art oscillating desk fan
      drawPixelBox(ctx, fanX, fanY, 32, 68, '#2C345E', '#5B68A6', PAL.shadow);
      ctx.fillStyle = '#181C36';
      ctx.fillRect(fanX + 4, fanY + 4, 24, 42);
      // Spinning fan blades
      var bladeFrame = Math.floor(animTime * 18) % 2;
      ctx.fillStyle = PAL.cyan;
      if (bladeFrame === 0) {
        ctx.fillRect(fanX + 13, fanY + 8, 6, 34);
        ctx.fillRect(fanX + 7, fanY + 22, 18, 6);
      } else {
        ctx.fillRect(fanX + 8, fanY + 12, 16, 6);
        ctx.fillRect(fanX + 8, fanY + 32, 16, 6);
      }
      // Fan stand base
      ctx.fillStyle = '#444F85';
      ctx.fillRect(fanX + 6, fanY + 56, 20, 8);

      // Miss tap ripple feedback
      for (var r = 0; r < missRipples.length; r++) {
        var rp = missRipples[r];
        var progR = 1 - rp.life / rp.maxLife;
        var rad = Math.round(8 + progR * 22);
        ctx.save();
        ctx.globalAlpha = rp.life / rp.maxLife;
        ctx.strokeStyle = PAL.yellow;
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(rp.x - rad), Math.round(rp.y - rad), rad * 2, rad * 2);
        ctx.restore();
      }

      // Flying RAPOR.PDF Document Sprite
      var fx = Math.round(localTask.fileX);
      var fy = Math.round(localTask.fileY);
      var docW = 68;
      var docH = 78;
      var dx = fx - Math.round(docW / 2);
      var dy = fy - Math.round(docH / 2);

      // Animated pixel wings flapping beside the flying PDF
      if (!localTask.fileCaught) {
        var flap = Math.round(Math.sin(animTime * 22) * 7);
        ctx.fillStyle = PAL.cyan;
        ctx.fillRect(dx - 14, dy + 22 + flap, 14, 8);
        ctx.fillRect(dx - 10, dy + 30 + flap, 10, 5);
        ctx.fillRect(dx + docW, dy + 22 - flap, 14, 8);
        ctx.fillRect(dx + docW, dy + 30 - flap, 10, 5);

        // Pulsing neon target brackets around RAPOR.PDF
        var pulse = Math.round(Math.sin(animTime * 10) * 3);
        var bCol = PAL.yellow;
        ctx.fillStyle = bCol;
        // Top-left bracket
        ctx.fillRect(dx - 8 - pulse, dy - 8 - pulse, 12, 3);
        ctx.fillRect(dx - 8 - pulse, dy - 8 - pulse, 3, 12);
        // Top-right bracket
        ctx.fillRect(dx + docW - 4 + pulse, dy - 8 - pulse, 12, 3);
        ctx.fillRect(dx + docW + 5 + pulse, dy - 8 - pulse, 3, 12);
        // Bottom-left bracket
        ctx.fillRect(dx - 8 - pulse, dy + docH + 5 + pulse, 12, 3);
        ctx.fillRect(dx - 8 - pulse, dy + docH - 4 + pulse, 3, 12);
        // Bottom-right bracket
        ctx.fillRect(dx + docW - 4 + pulse, dy + docH + 5 + pulse, 12, 3);
        ctx.fillRect(dx + docW + 5 + pulse, dy + docH - 4 + pulse, 3, 12);
      }

      // Shadow + Paper sheet body
      ctx.fillStyle = PAL.shadow;
      ctx.fillRect(dx + 4, dy + 4, docW, docH);
      ctx.fillStyle = localTask.fileCaught ? PAL.green : PAL.cyan;
      ctx.fillRect(dx - 2, dy - 2, docW + 4, docH + 4);
      ctx.fillStyle = PAL.paper;
      ctx.fillRect(dx, dy, docW, docH);

      // Folded corner dog-ear
      ctx.fillStyle = '#B8C3EB';
      ctx.fillRect(dx + docW - 14, dy, 14, 14);
      ctx.fillStyle = PAL.wall;
      ctx.fillRect(dx + docW - 10, dy, 10, 10);

      // Bright red PDF header ribbon
      ctx.fillStyle = PAL.pink;
      ctx.fillRect(dx + 4, dy + 10, docW - 16, 20);
      drawPixelText(ctx, 'PDF', dx + 28, dy + 20, 11, PAL.white, 'center', PAL.shadow);

      // Document filename & tiny pixel chart
      drawPixelText(ctx, (cfg.docName || 'RAPOR.PDF').split('.')[0], fx, dy + 44, 9.5, PAL.bgDark, 'center', false);
      ctx.fillStyle = '#6D7BB5';
      ctx.fillRect(dx + 10, dy + 54, 48, 4);
      ctx.fillStyle = PAL.cyan;
      ctx.fillRect(dx + 10, dy + 62, 14, 8);
      ctx.fillStyle = PAL.yellow;
      ctx.fillRect(dx + 28, dy + 58, 12, 12);
      ctx.fillStyle = PAL.green;
      ctx.fillRect(dx + 44, dy + 64, 14, 6);

      // Caught green stamp overlay
      if (solved || localTask.fileCaught) {
        drawPixelBox(ctx, fx - 64, fy - 18, 128, 36, '#0E3828', PAL.green, PAL.shadow);
        drawPixelText(ctx, 'YAKALANDI!', fx, fy, 13, PAL.green, 'center', PAL.shadow);
      }
    }

    // -------------------------------------------------------------------------
    // TASK 4 RENDER: FİŞ TAK (Modem Power Plug -> Wall Outlet)
    // -------------------------------------------------------------------------
    function renderPlugTask(ctx) {
      var st = getLocalState();
      var solved = (st && st.done && st.success) || localTask.pluggedIn;

      // Wall baseboard & outlet wall panel
      ctx.fillStyle = '#1D2240';
      ctx.fillRect(20, 122, 320, 290);
      // Tile grout lines
      ctx.fillStyle = '#252C50';
      for (var ty = 162; ty < 410; ty += 48) {
        ctx.fillRect(20, ty, 320, 2);
      }

      // Modem / Wi-Fi Router anchored at bottom-left (x: 28..154, y: 344..444)
      var mx = 28;
      var my = 352;
      var mw = 128;
      var mh = 84;

      // Antennas
      ctx.fillStyle = PAL.shadow;
      ctx.fillRect(mx + 22, my - 36, 8, 38);
      ctx.fillRect(mx + 98, my - 36, 8, 38);
      ctx.fillStyle = '#5B679E';
      ctx.fillRect(mx + 24, my - 34, 4, 34);
      ctx.fillRect(mx + 100, my - 34, 4, 34);

      // Wi-Fi waves when plugged in, or red X when unplugged
      if (solved) {
        var wavePulse = Math.floor(animTime * 6) % 3;
        for (var wv = 0; wv < 3; wv++) {
          var rad = 10 + wv * 10;
          ctx.fillStyle = wv <= wavePulse ? PAL.green : '#1E4A3A';
          ctx.fillRect(mx + 64 - rad, my - 24 - wv * 8, rad * 2, 4);
        }
      } else {
        var redBlink = Math.floor(animTime * 6) % 2 === 0;
        drawPixelText(ctx, redBlink ? 'NET YOK!' : '404 HATA', mx + 64, my - 18, 10, PAL.pink, 'center', PAL.shadow);
      }

      // Router box
      drawPixelBox(ctx, mx, my, mw, mh, '#283054', solved ? PAL.green : '#5A679C', PAL.shadow);
      ctx.fillStyle = '#181C34';
      ctx.fillRect(mx + 10, my + 12, mw - 20, 32);
      drawPixelText(ctx, solved ? 'WIFI FULL' : 'MODEM OFF', mx + 64, my + 28, 10, solved ? PAL.green : PAL.pink, 'center', PAL.shadow);

      // Router LEDs
      for (var ld = 0; ld < 4; ld++) {
        var lCol = solved ? (ld % 2 === 0 ? PAL.green : PAL.cyan) : (ld === 0 && Math.floor(animTime * 8) % 2 === 0 ? PAL.pink : '#3B2030');
        ctx.fillStyle = lCol;
        ctx.fillRect(mx + 18 + ld * 26, my + 56, 12, 10);
      }

      // Wall Outlet Socket (PRİZ)
      var sx = Math.round(localTask.socketX);
      var sy = Math.round(localTask.socketY);
      var sockGlow = solved ? PAL.green : (localTask.plugNear ? PAL.green : (Math.floor(animTime * 5) % 2 === 0 ? PAL.yellow : PAL.cyan));

      // Outer pulsing ring around socket
      if (!solved) {
        var ringPad = localTask.plugNear ? 6 : Math.round(3 + Math.sin(animTime * 8) * 3);
        ctx.fillStyle = sockGlow;
        ctx.fillRect(sx - 36 - ringPad, sy - 36 - ringPad, 72 + ringPad * 2, 72 + ringPad * 2);
      }

      drawPixelBox(ctx, sx - 34, sy - 34, 68, 68, '#E4E8FA', sockGlow, PAL.shadow);
      // Recessed circular-ish pixel socket dish
      drawPixelBox(ctx, sx - 22, sy - 22, 44, 44, '#BCC5E8', '#7985B8', 'transparent');
      // Two prong holes
      ctx.fillStyle = PAL.bgDark;
      ctx.fillRect(sx - 12, sy - 6, 8, 12);
      ctx.fillRect(sx + 4, sy - 6, 8, 12);
      // Socket label above
      drawPixelBox(ctx, sx - 28, sy - 58, 56, 20, PAL.bgPanel, sockGlow, PAL.shadow);
      drawPixelText(ctx, 'PRİZ', sx, sy - 48, 10, sockGlow, 'center', PAL.shadow);

      // Animated dashed guide path from plug to socket while unplugged
      if (!solved) {
        var steps = 6;
        for (var g = 1; g < steps; g++) {
          var t = ((g / steps) + (animTime * 0.65) % (1 / steps));
          var gx = Math.round(localTask.plugX + (sx - localTask.plugX) * t);
          var gy = Math.round(localTask.plugY + (sy - localTask.plugY) * t);
          ctx.fillStyle = PAL.yellow;
          ctx.fillRect(gx - 3, gy - 3, 6, 6);
        }
      }

      // Segmented Pixel Power Cable (from router side port to plug)
      var portX = mx + mw - 4;
      var portY = my + 48;
      var px = Math.round(localTask.plugX);
      var py = Math.round(localTask.plugY);
      var ctrlX = Math.round((portX + px) * 0.5);
      var ctrlY = Math.min(460, Math.round(Math.max(portY, py) + 48));

      var segs = 14;
      for (var c = 0; c <= segs; c++) {
        var u = c / segs;
        var inv = 1 - u;
        var cx = Math.round(inv * inv * portX + 2 * inv * u * ctrlX + u * u * px);
        var cy = Math.round(inv * inv * portY + 2 * inv * u * ctrlY + u * u * py);
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(cx - 5, cy - 5, 10, 10);
        ctx.fillStyle = solved ? PAL.cyan : '#4E5A8A';
        ctx.fillRect(cx - 3, cy - 3, 6, 6);
      }

      // Chunky 2-Prong Power Plug
      if (!solved) {
        // Metallic prongs pointing right toward socket
        ctx.fillStyle = PAL.shadow;
        ctx.fillRect(px + 14, py - 12, 16, 8);
        ctx.fillRect(px + 14, py + 4, 16, 8);
        ctx.fillStyle = '#E4EAFF';
        ctx.fillRect(px + 14, py - 10, 14, 4);
        ctx.fillRect(px + 14, py + 6, 14, 4);

        // Grab highlight ring
        if (!localTask.dragging) {
          var hPad = Math.round(2 + Math.sin(animTime * 9) * 2);
          ctx.fillStyle = PAL.yellow;
          ctx.fillRect(px - 22 - hPad, py - 22 - hPad, 44 + hPad * 2, 44 + hPad * 2);
        }
        drawPixelBox(ctx, px - 20, py - 20, 40, 40, '#2B3560', localTask.dragging ? PAL.green : PAL.yellow, PAL.shadow);
        // Grip stripes on plug
        ctx.fillStyle = '#6A78B5';
        ctx.fillRect(px - 12, py - 10, 4, 20);
        ctx.fillRect(px - 4, py - 10, 4, 20);
        drawPixelText(ctx, 'FİŞ', px + 4, py, 8.5, PAL.white, 'center', PAL.shadow);
      } else {
        // Plug seated cleanly inside socket
        drawPixelBox(ctx, sx - 20, sy - 20, 40, 40, '#1B4A3A', PAL.green, PAL.shadow);
        drawPixelText(ctx, 'OK!', sx, sy, 11, PAL.green, 'center', PAL.shadow);
      }
    }

    function renderTaskIntroBanner(ctx) {
      if (taskIntroTimer <= 0 || !started) return;
      var cfg = schedule[currentTaskIndex];
      var meta = TASK_META[cfg.type];
      var alpha = clamp(taskIntroTimer / 0.25, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha * 0.94;
      drawPixelBox(ctx, 42, 236, 276, 86, PAL.bgDark, meta.accent, PAL.shadow);
      drawPixelText(ctx, 'GÖREV ' + (currentTaskIndex + 1) + '/' + TOTAL_TASKS, 180, 260, 11, PAL.yellow, 'center', PAL.shadow);
      drawPixelText(ctx, meta.title, 180, 290, 18, meta.accent, 'center', PAL.shadow);
      ctx.restore();
    }

    // -------------------------------------------------------------------------
    // BOTTOM 4-PLAYER LIVE SCOREBOARD CARDS (y: 514..626)
    // -------------------------------------------------------------------------
    function renderScoreboardCards(ctx) {
      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP; // 10, 96, 182, 268
        var cy = CARD_Y;             // 514
        var pl = players[i];

        if (!pl) {
          drawPixelBox(ctx, cx, cy, CARD_W, CARD_H, '#101222', '#232847', PAL.shadow);
          drawPixelText(ctx, 'BOŞ', cx + CARD_W / 2, cy + CARD_H / 2, 10, '#3C446E', 'center', false);
          continue;
        }

        var st = pStates[pl.id];
        var seatCol = pl.color || SEAT_COLORS[i % 4];
        var isLocal = pl.id === localId;
        var cardBorder = seatCol;
        var cardFill = isLocal ? PAL.bgCardHi : PAL.bgCard;

        if (st && st.done) {
          cardBorder = st.success ? PAL.green : PAL.pink;
        }

        drawPixelBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, PAL.shadow);

        // Local corner marker bar
        if (isLocal) {
          ctx.fillStyle = seatCol;
          ctx.fillRect(cx + 4, cy + 4, CARD_W - 8, 3);
        }

        // Player name (truncated to 7 chars, y = 528 -> 14px from top >= 12px)
        var displayName = String(pl.name || ('P' + (i + 1))).slice(0, 7);
        drawPixelText(ctx, displayName, cx + CARD_W / 2, cy + 15, 9.5, isLocal ? PAL.yellow : PAL.white, 'center', PAL.shadow);

        // Avatar frame + sprite (ALWAYS pl.avatarId!)
        var avSize = 32;
        var avX = cx + Math.round((CARD_W - avSize) / 2);
        var avY = cy + 25;
        ctx.fillStyle = PAL.bgDark;
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, avSize);
        }

        // Small streak flame badge if streak >= 2
        if (st && st.streak >= 2) {
          drawPixelBox(ctx, cx + CARD_W - 24, cy + 23, 20, 14, PAL.orange, PAL.shadow, 'transparent');
          drawPixelText(ctx, 'x' + st.streak, cx + CARD_W - 14, cy + 30, 8, PAL.bgDark, 'center', false);
        }

        // Live Score (y = 584)
        var scoreVal = Math.round(Number(pl.score) || 0);
        drawPixelText(ctx, String(scoreVal), cx + CARD_W / 2, cy + 70, 13, PAL.white, 'center', PAL.shadow);

        // Live Task Progress Bar (y = 595..604)
        var pbX = cx + 8;
        var pbY = cy + 81;
        var pbW = CARD_W - 16;
        var pbH = 9;
        ctx.fillStyle = PAL.bgDark;
        ctx.fillRect(pbX, pbY, pbW, pbH);
        var pRatio = st ? clamp(st.progress, 0, 1) : 0;
        var pFillW = Math.round((pbW - 2) * pRatio);
        if (pFillW > 0) {
          var pCol = seatCol;
          if (st && st.done) pCol = st.success ? PAL.green : PAL.pink;
          ctx.fillStyle = pCol;
          ctx.fillRect(pbX + 1, pbY + 1, pFillW, pbH - 2);
        }

        // Bottom status line (y = 613 -> 13px from bottom 626 >= 12px)
        var statusTxt = 'HAZIR';
        var statusCol = PAL.muted;
        if (started && st) {
          if (st.done) {
            if (st.success) {
              statusTxt = '+' + st.earned + ' OK';
              statusCol = PAL.green;
            } else {
              statusTxt = '0 PT!';
              statusCol = PAL.pink;
            }
          } else {
            statusTxt = '%' + Math.round(pRatio * 100);
            statusCol = seatCol;
          }
        }
        drawPixelText(ctx, statusTxt, cx + CARD_W / 2, cy + 99, 8.5, statusCol, 'center', PAL.shadow);
      }
    }

    // =========================================================================
    // INSTANCE LIFECYCLE METHODS
    // =========================================================================
    return {
      start: function () {
        started = true;
        elapsed = 0;
        initTask(0);
        if (isHost) {
          broadcastSnapshot();
        }
      },

      update: function (dt, timeLeft) {
        if (destroyed) return;
        animTime += dt;
        if (!started) return;

        if (taskIntroTimer > 0) taskIntroTimer = Math.max(0, taskIntroTimer - dt);
        if (failFlashTimer > 0) failFlashTimer = Math.max(0, failFlashTimer - dt);
        if (winFlashTimer > 0) winFlashTimer = Math.max(0, winFlashTimer - dt);

        // Keep task schedule monotonically locked to the 45s match clock
        var fromClock = totalDuration - Math.max(0, Number(timeLeft) || 0);
        elapsed = Math.max(elapsed + dt, fromClock);
        if (elapsed > totalDuration) elapsed = totalDuration;

        var targetIdx = Math.min(TOTAL_TASKS - 1, Math.floor(elapsed / TASK_DURATION));

        if (targetIdx > currentTaskIndex) {
          // Close out previous 5s task and step into next
          finalizeUnfinishedTask();
          initTask(targetIdx);
          if (api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
          if (isHost) {
            broadcastSnapshot();
          }
        }

        taskElapsed = Math.max(0, elapsed - currentTaskIndex * TASK_DURATION);
        taskTimeLeft = Math.max(0, TASK_DURATION - taskElapsed);

        // Urgent countdown tick at 1s remaining if local player hasn't solved yet
        var st = getLocalState();
        if (st && !st.done && taskTimeLeft <= 1.5 && taskTimeLeft > 0.1) {
          var secMark = Math.ceil(taskTimeLeft);
          if (secMark !== lastTickSecond) {
            lastTickSecond = secMark;
            if (api.sfx && typeof api.sfx.tick === 'function') {
              api.sfx.tick();
            }
          }
        }

        // Update bots (host authoritative)
        updateBots(dt);

        // Update local interactive task physics
        updateLocalTaskPhysics(dt);

        // Finalize last task right before 0s
        if (currentTaskIndex === TOTAL_TASKS - 1 && taskTimeLeft <= 0.04) {
          finalizeUnfinishedTask();
        }

        // Periodic multiplayer sync
        if (isHost) {
          syncTimer += dt;
          if (syncTimer >= 0.20) {
            syncTimer = 0;
            broadcastSnapshot();
          }
        } else {
          clientProgTimer += dt;
        }
      },

      render: function (ctx) {
        if (destroyed || !ctx) return;

        // Clear logical viewport background
        ctx.fillStyle = PAL.bgDark;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 1. Top status/phase banner (y: 10..68)
        renderTopBanner(ctx);

        // 2. Main interactive playfield (y: 74..508)
        renderOfficeBackdrop(ctx);

        var cfg = schedule[currentTaskIndex];
        if (cfg.type === 'paper') {
          renderPaperTask(ctx, cfg);
        } else if (cfg.type === 'spam') {
          renderSpamTask(ctx);
        } else if (cfg.type === 'file') {
          renderFileTask(ctx, cfg);
        } else if (cfg.type === 'plug') {
          renderPlugTask(ctx);
        }

        // Brief non-blocking task intro banner
        renderTaskIntroBanner(ctx);

        // 3. Bottom 4-player live scoreboard cards (y: 514..626)
        renderScoreboardCards(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        handlePointerDown(x, y, playerId);
      },

      onPointerMove: function (x, y, playerId) {
        handlePointerMove(x, y, playerId);
      },

      onPointerUp: function (x, y, playerId) {
        handlePointerUp(x, y, playerId);
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !started || !action) return;
        var st = pStates[playerId];
        if (!st || st.done) return;
        if (Number(action.taskIndex) !== currentTaskIndex) return;

        if (action.type === 'TASK_PROGRESS') {
          var pVal = clamp(Number(action.progress) || 0, 0, 0.99);
          if (pVal > st.progress) {
            st.progress = pVal;
          }
        } else if (action.type === 'TASK_COMPLETE') {
          // Fair latency tolerance (+0.35s max above host clock)
          var reported = Number(action.taskTimeLeft);
          var rem = taskTimeLeft;
          if (!isNaN(reported) && reported > rem) {
            rem = Math.min(TASK_DURATION, Math.min(reported, taskTimeLeft + 0.35));
          }
          awardPlayerSuccess(playerId, rem, false);
        }
      },

      onPrivateData: function (payload) {
        void payload;
      },

      onPublicData: function (payload) {
        if (isHost || !payload || !Array.isArray(payload.players)) return;
        if (typeof payload.taskIndex === 'number' && payload.taskIndex !== currentTaskIndex) {
          var target = clamp(payload.taskIndex, 0, TOTAL_TASKS - 1);
          if (target > currentTaskIndex) {
            finalizeUnfinishedTask();
            initTask(target);
          }
        }
        for (var i = 0; i < payload.players.length; i++) {
          var rp = payload.players[i];
          var st = pStates[rp.id];
          if (!st) continue;
          if (rp.id === localId) {
            // Keep local interactive progress smooth; accept authoritative completion
            if (rp.done && !st.done) {
              st.done = true;
              st.success = !!rp.success;
              st.earned = Number(rp.earned) || 0;
              st.speedBonus = Number(rp.speedBonus) || 0;
              st.progress = st.success ? 1 : st.progress;
            }
            st.streak = Number(rp.streak) || st.streak;
            st.solvedCount = Number(rp.solvedCount) || st.solvedCount;
          } else {
            st.progress = clamp(Number(rp.progress) || 0, 0, 1);
            st.done = !!rp.done;
            st.success = !!rp.success;
            st.earned = Number(rp.earned) || 0;
            st.speedBonus = Number(rp.speedBonus) || 0;
            st.streak = Number(rp.streak) || 0;
            st.solvedCount = Number(rp.solvedCount) || 0;
          }
        }
      },

      onKeyDown: function (key) {
        handleKeyDown(key);
      },

      destroy: function () {
        destroyed = true;
        started = false;
        localTask.dragging = false;
        missRipples = [];
      }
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
      create: createGame
    });
  }
})();
