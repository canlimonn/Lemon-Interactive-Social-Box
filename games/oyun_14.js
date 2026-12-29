/* Lemon Interactive - Social Box
 * Mini Game 14: Ritim Nabzi (Zamanlama)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'ritim-nabzi';
  var GAME_NUMBER = '14';
  var GAME_TITLE = 'Ritim Nabz\u0131';
  var GAME_GENRE = 'Zamanlama';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = 'Daralan neon halka merkez \u00e7er\u00e7eveyle \u00e7ak\u0131\u015f\u0131nca dokun!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Rhythm ring & scoring constants
  var CORE_CX = 180;
  var CORE_CY = 244;
  var R_TARGET = 52;
  var R_BAND_HALF = 10;
  var R_START = 144;
  var PERFECT_WINDOW = 9;
  var GOOD_WINDOW = 22;
  var R_MISS_LIMIT = R_TARGET - GOOD_WINDOW; // 30px

  var SHRINK_DUR_START = 1.15;
  var SHRINK_DUR_END = 0.74;
  var GOLDEN_EVERY = 4;

  var PTS_PERFECT = 20;
  var PTS_GOOD = 10;
  var PTS_MISS = -5;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var ARENA_X = 16;
  var ARENA_Y = 84;
  var ARENA_W = 328;
  var ARENA_H = 324;

  var BTN_X = 20;
  var BTN_Y = 416;
  var BTN_W = 320;
  var BTN_H = 88;

  var CARDS_Y = 514;
  var CARD_H = 112;
  var CARD_START_X = 11;
  var CARD_W = 80;
  var CARD_GAP = 6;

  // Bot difficulty accuracy profiles (per ring)
  var BOT_PROFILES = {
    easy: { perfect: 0.25, good: 0.50, miss: 0.25 },
    normal: { perfect: 0.46, good: 0.40, miss: 0.14 },
    hard: { perfect: 0.66, good: 0.27, miss: 0.07 }
  };

  var PLAYER_FALLBACK_COLORS = ['#B366FF', '#00F0FF', '#00FF9D', '#FF9933'];

  // 12x12 Pixel Art: Neon Synth Music Note Core
  var SPRITE_NOTE = {
    palette: {
      K: '#0B0C18',
      P: '#B366FF',
      C: '#00F0FF',
      H: '#FFFFFF',
      D: '#5A28A8'
    },
    rows: [
      '.....KKKKKK.',
      '....KCHHHHCK',
      '....KCPPPPCK',
      '....KPKKKPPK',
      '....KPK..KPK',
      '....KPK..KPK',
      '..KKKPK.KKPK',
      '.KCHPPKKCHPK',
      'KCHPPPKCHPPK',
      'KCPDDPKCPDDK',
      '.KKKKK..KKK.',
      '............'
    ]
  };

  // 12x12 Pixel Art: Golden Pulse Note Core
  var SPRITE_NOTE_GOLD = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      O: '#FF9933',
      H: '#FFFCE0',
      D: '#B86200'
    },
    rows: [
      '.....KKKKKK.',
      '....KYHHHHYK',
      '....KYYYYYYK',
      '....KYKKKYYK',
      '....KYK..KYK',
      '....KYK..KYK',
      '..KKKYK.KKYK',
      '.KHYOOKKHYOK',
      'KHYOOOKHYOOK',
      'KYODDDKYODDK',
      '.KKKKK..KKK.',
      '............'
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

  // 7x7 Pixel Art: Golden Sparkle Star
  var SPRITE_STAR = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFFFFF',
      O: '#FF9933'
    },
    rows: [
      '...K...',
      '..KYK..',
      '.KYHYK.',
      'KYHHHYK',
      '.KOYOK.',
      '..KOK..',
      '...K...'
    ]
  };

  // 7x8 Pixel Art: Combo Streak Flame
  var SPRITE_FLAME = {
    palette: {
      K: '#0B0C18',
      R: '#FF3366',
      O: '#FF9933',
      Y: '#FFE600',
      H: '#FFFFFF'
    },
    rows: [
      '...K...',
      '..KRK..',
      '.KROOK.',
      'KROYYRK',
      'KOYHYOK',
      'KOYHYOK',
      '.KOYYK.',
      '..KKK..'
    ]
  };

  // Safe LemonBox drawing wrappers with fallbacks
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
      ctx.fillRect(rx + 2, ry + 3, rw, rh);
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
    ctx.font = 'bold ' + Math.round(size) + 'px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    var tx = Math.round(x);
    var ty = Math.round(y);
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      ctx.fillText(text, tx - 1, ty);
      ctx.fillText(text, tx + 1, ty);
      ctx.fillText(text, tx, ty - 1);
      ctx.fillText(text, tx, ty + 1);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(text, tx, ty);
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

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function getMultiplier(streak) {
    if (streak >= 10) return 4;
    if (streak >= 6) return 3;
    if (streak >= 3) return 2;
    return 1;
  }

  function getMultiplierColor(mult) {
    if (mult >= 4) return '#FF3366';
    if (mult === 3) return '#FFE600';
    if (mult === 2) return '#00FF9D';
    return '#00F0FF';
  }

  function getShortName(name, fallback) {
    var raw = (name && String(name).trim()) || fallback || 'OYUNCU';
    if (raw.length > 7) return raw.slice(0, 7);
    return raw;
  }

  function getPlayerColor(pl, idx) {
    if (pl && pl.color) return pl.color;
    return PLAYER_FALLBACK_COLORS[idx % PLAYER_FALLBACK_COLORS.length];
  }

  // Crisp 32-bit symmetric pixel-stepped circle renderer (zero gaps, sharp retro edges)
  function drawPixelCircle(ctx, cx, cy, radius, blockSize, color) {
    var r = Math.round(radius);
    if (r <= 1) return;
    var step = 2;
    var rGrid = Math.max(1, Math.round(r / step));
    var b = blockSize || 4;
    var halfB = Math.floor(b / 2);
    var icx = Math.round(cx);
    var icy = Math.round(cy);

    ctx.fillStyle = color;
    var x = 0;
    var y = rGrid;
    var d = 1 - rGrid;

    while (x <= y) {
      var px = x * step;
      var py = y * step;
      ctx.fillRect(icx + px - halfB, icy + py - halfB, b, b);
      ctx.fillRect(icx - px - halfB, icy + py - halfB, b, b);
      ctx.fillRect(icx + px - halfB, icy - py - halfB, b, b);
      ctx.fillRect(icx - px - halfB, icy - py - halfB, b, b);
      if (x !== y) {
        ctx.fillRect(icx + py - halfB, icy + px - halfB, b, b);
        ctx.fillRect(icx - py - halfB, icy + px - halfB, b, b);
        ctx.fillRect(icx + py - halfB, icy - px - halfB, b, b);
        ctx.fillRect(icx - py - halfB, icy - px - halfB, b, b);
      }
      x += 1;
      if (d < 0) {
        d += 2 * x + 1;
      } else {
        y -= 1;
        d += 2 * (x - y) + 1;
      }
    }
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = !!api.isHost;
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var destroyed = false;
    var started = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;
    var lastLocalInputTime = -1;

    // Local active rhythm ring state
    var localRingCount = 0;
    var activeRing = null;

    // Visual feedback state
    var lastGrade = 'ready'; // 'ready' | 'perfect' | 'good' | 'miss'
    var lastGradeText = 'HAZIR!';
    var lastGradeSub = 'DOKUN & YAKALA';
    var lastGradeColor = '#00F0FF';
    var gradeFlash = 0;

    var screenFlash = 0;
    var screenFlashColor = '#FF3366';
    var corePulse = 0;
    var coreFlashColor = '#B366FF';
    var buttonPress = 0;
    var calloutText = '';
    var calloutColor = '#00FF9D';
    var calloutTimer = 0;
    var calloutMax = 0.55;

    // Stage particles, shockwaves & live EQ
    var shockRings = [];
    var sparks = [];
    var bgStars = [];
    var eqBars = [];
    var EQ_COUNT = 16;

    for (var s = 0; s < 26; s++) {
      bgStars.push({
        x: Math.floor(rng() * LOGICAL_W),
        y: Math.floor(rng() * LOGICAL_H),
        size: rng() > 0.72 ? 3 : 2,
        speed: 10 + rng() * 20,
        phase: rng() * Math.PI * 2,
        color: s % 3 === 0 ? '#B366FF' : (s % 3 === 1 ? '#00F0FF' : '#FFE600')
      });
    }

    for (var e = 0; e < EQ_COUNT; e++) {
      eqBars.push({
        level: 0.18 + rng() * 0.25,
        peak: 0.25,
        phase: e * 0.48
      });
    }

    // Per-player state map
    var states = {};

    function getShrinkDuration(t) {
      var progress = clamp((t || 0) / duration, 0, 1);
      return SHRINK_DUR_START - (SHRINK_DUR_START - SHRINK_DUR_END) * progress;
    }

    function createPlayerState(pl, idx) {
      var diffKey = (pl && pl.difficulty && BOT_PROFILES[pl.difficulty]) ? pl.difficulty : 'normal';
      return {
        id: pl.id,
        slotIndex: idx,
        isBot: !!pl.isBot,
        difficulty: diffKey,
        score: Number(pl.score) || 0,
        lastSeenApiScore: Number(pl.score) || 0,
        streak: 0,
        bestStreak: 0,
        mult: 1,
        ringCount: 0,
        perfects: 0,
        goods: 0,
        misses: 0,
        hitFlash: 0,
        hitFlashColor: '#00FF9D',
        scoreFlash: 0,
        scoreFlashColor: '#00FF9D',
        eqEnergy: 0.25,
        miniEq: [0.25, 0.4, 0.3, 0.45, 0.2],
        botTimer: 0.65 + rng() * 0.55
      };
    }

    function ensureState(playerId) {
      if (!playerId) return null;
      if (states[playerId]) return states[playerId];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          states[playerId] = createPlayerState(players[i], i);
          return states[playerId];
        }
      }
      return null;
    }

    function getLocalState() {
      var st = ensureState(localId);
      if (!st && players.length > 0) {
        st = ensureState(players[0].id);
      }
      return st;
    }

    function spawnNextRing() {
      localRingCount += 1;
      var isGolden = (localRingCount % GOLDEN_EVERY === 0);
      var shrinkDur = getShrinkDuration(elapsed);
      var speed = (R_START - R_TARGET) / shrinkDur;
      activeRing = {
        index: localRingCount,
        r: R_START,
        prevR: R_START,
        speed: speed,
        shrinkDur: shrinkDur,
        isGolden: isGolden,
        colorIndex: localRingCount % 2,
        age: 0
      };
    }

    function spawnShockRing(rStart, rEnd, color, thick, dur) {
      shockRings.push({
        r: rStart,
        rStart: rStart,
        rEnd: rEnd,
        color: color,
        thick: thick || 4,
        life: dur || 0.36,
        maxLife: dur || 0.36
      });
      if (shockRings.length > 10) shockRings.shift();
    }

    function spawnRingSparks(radius, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count + rng() * 0.35;
        var spd = 48 + rng() * 110;
        sparks.push({
          x: CORE_CX + Math.cos(ang) * radius,
          y: CORE_CY + Math.sin(ang) * radius,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: rng() > 0.45 ? 4 : 3,
          color: color,
          life: 0.24 + rng() * 0.24,
          maxLife: 0.48
        });
      }
      if (sparks.length > 70) {
        sparks.splice(0, sparks.length - 70);
      }
    }

    function boostEqualizer(strength, isMiss) {
      for (var i = 0; i < eqBars.length; i++) {
        var centerDist = Math.abs(i - (EQ_COUNT - 1) / 2) / ((EQ_COUNT - 1) / 2);
        var boost = strength * (1.0 - centerDist * 0.45) + rng() * 0.28;
        if (isMiss) {
          eqBars[i].level = Math.max(0.08, eqBars[i].level * 0.35);
        } else {
          eqBars[i].level = clamp(Math.max(eqBars[i].level, boost), 0.12, 1.0);
          if (eqBars[i].level > eqBars[i].peak) {
            eqBars[i].peak = eqBars[i].level;
          }
        }
      }
    }

    function syncPlayerScoreFromApi(playerId, st) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          st.score = Number(players[i].score) || 0;
          st.lastSeenApiScore = st.score;
          return;
        }
      }
    }

    function triggerLocalBeatFeedback(grade, pts, isGolden, st, hitRadius) {
      var popText = '';
      var popColor = '#00FF9D';

      if (grade === 'perfect') {
        lastGrade = 'perfect';
        lastGradeText = 'KUSURSUZ!';
        lastGradeColor = isGolden ? '#FFE600' : '#00FF9D';
        lastGradeSub = '+' + pts + (isGolden ? ' ALTIN!' : ' PUAN');
        gradeFlash = 1.0;

        corePulse = 1.0;
        coreFlashColor = lastGradeColor;
        calloutText = isGolden ? 'ALTIN KUSURSUZ!' : 'KUSURSUZ!';
        calloutColor = lastGradeColor;
        calloutTimer = calloutMax;

        screenFlash = isGolden ? 0.55 : 0.26;
        screenFlashColor = lastGradeColor;

        spawnShockRing(R_TARGET, R_TARGET + 66, lastGradeColor, 6, 0.38);
        if (isGolden) {
          spawnShockRing(R_TARGET - 6, R_TARGET + 96, '#FF9933', 4, 0.48);
        }
        spawnRingSparks(R_TARGET, lastGradeColor, isGolden ? 20 : 14);
        boostEqualizer(isGolden ? 1.0 : 0.88, false);

        popText = '+' + pts;
        popColor = lastGradeColor;

        if (typeof api.burst === 'function') {
          api.burst(CORE_CX, CORE_CY, lastGradeColor, isGolden ? 18 : 12);
        }
        if (typeof api.shake === 'function') {
          api.shake(isGolden ? 3.5 : 2.0);
        }
        if (api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(Math.max(1, st.streak));
        }
      } else if (grade === 'good') {
        lastGrade = 'good';
        lastGradeText = '\u0130Y\u0130!';
        lastGradeColor = isGolden ? '#FFE600' : '#00F0FF';
        lastGradeSub = '+' + pts + (isGolden ? ' ALTIN!' : ' PUAN');
        gradeFlash = 0.85;

        corePulse = 0.78;
        coreFlashColor = lastGradeColor;
        calloutText = isGolden ? 'ALTIN \u0130Y\u0130!' : '\u0130Y\u0130!';
        calloutColor = lastGradeColor;
        calloutTimer = calloutMax;

        screenFlash = 0.16;
        screenFlashColor = lastGradeColor;

        spawnShockRing(hitRadius || R_TARGET, (hitRadius || R_TARGET) + 46, lastGradeColor, 4, 0.32);
        spawnRingSparks(hitRadius || R_TARGET, lastGradeColor, isGolden ? 14 : 9);
        boostEqualizer(0.72, false);

        popText = '+' + pts;
        popColor = lastGradeColor;

        if (typeof api.burst === 'function') {
          api.burst(CORE_CX, CORE_CY, lastGradeColor, 8);
        }
        if (api.sfx && typeof api.sfx.good === 'function') {
          api.sfx.good();
        }
      } else {
        lastGrade = 'miss';
        lastGradeText = 'KA\u00c7TI!';
        lastGradeColor = '#FF3366';
        lastGradeSub = '-5 PUAN';
        gradeFlash = 1.0;

        corePulse = 0.65;
        coreFlashColor = '#FF3366';
        calloutText = 'KA\u00c7TI!';
        calloutColor = '#FF3366';
        calloutTimer = calloutMax;

        screenFlash = 0.65;
        screenFlashColor = '#FF3366';

        spawnShockRing(Math.max(24, hitRadius || R_TARGET), Math.max(10, (hitRadius || R_TARGET) - 18), '#FF3366', 4, 0.28);
        spawnRingSparks(Math.max(28, hitRadius || R_TARGET), '#FF3366', 8);
        boostEqualizer(0.2, true);

        popText = '-5';
        popColor = '#FF3366';

        if (typeof api.shake === 'function') {
          api.shake(5);
        }
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
      }

      if (typeof api.popup === 'function' && popText) {
        api.popup(CORE_CX, CORE_CY - 44, popText, popColor);
      }
    }

    function applyPlayerCardFX(st, grade, isGolden) {
      if (!st) return;
      if (grade === 'perfect') {
        st.hitFlash = 0.34;
        st.hitFlashColor = isGolden ? '#FFE600' : '#00FF9D';
        st.scoreFlash = 0.34;
        st.scoreFlashColor = st.hitFlashColor;
        st.eqEnergy = 1.0;
      } else if (grade === 'good') {
        st.hitFlash = 0.26;
        st.hitFlashColor = isGolden ? '#FFE600' : '#00F0FF';
        st.scoreFlash = 0.26;
        st.scoreFlashColor = st.hitFlashColor;
        st.eqEnergy = 0.78;
      } else {
        st.hitFlash = 0.34;
        st.hitFlashColor = '#FF3366';
        st.scoreFlash = 0.34;
        st.scoreFlashColor = '#FF3366';
        st.eqEnergy = 0.14;
      }
    }

    function resolveLocalBeat(grade, isGolden, hitRadius) {
      var st = getLocalState();
      if (!st) return;

      st.ringCount += 1;
      var pts = 0;

      if (grade === 'perfect') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.perfects += 1;
        pts = PTS_PERFECT * st.mult * (isGolden ? 2 : 1);
      } else if (grade === 'good') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.goods += 1;
        pts = PTS_GOOD * st.mult * (isGolden ? 2 : 1);
      } else {
        st.streak = 0;
        st.mult = 1;
        st.misses += 1;
        pts = PTS_MISS;
      }

      applyPlayerCardFX(st, grade, isGolden);
      triggerLocalBeatFeedback(grade, pts, isGolden, st, hitRadius);

      if (isHost) {
        if (typeof api.addScore === 'function') {
          api.addScore(localId, pts);
        }
        syncPlayerScoreFromApi(localId, st);
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'beat', grade: grade, pts: pts });
        }
      } else {
        // Guest: report beat result to Host for authoritative scoring
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'beat', grade: grade, pts: pts });
        }
      }

      // Immediately spawn the next shrinking ring
      spawnNextRing();
    }

    function handleLocalTap() {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!activeRing) return;
      // Guard against duplicate hardware pointer/touch events within 70ms
      if (elapsed - lastLocalInputTime < 0.07) return;
      lastLocalInputTime = elapsed;

      buttonPress = 1.0;

      var r = activeRing.r;
      var dist = Math.abs(r - R_TARGET);
      var isGolden = activeRing.isGolden;

      if (dist <= PERFECT_WINDOW) {
        resolveLocalBeat('perfect', isGolden, r);
      } else if (dist <= GOOD_WINDOW) {
        resolveLocalBeat('good', isGolden, r);
      } else {
        // Too early tap -> -5 KACTI!
        resolveLocalBeat('miss', isGolden, r);
      }
    }

    function stepBotBeat(pl, st) {
      st.ringCount += 1;
      var isGolden = (st.ringCount % GOLDEN_EVERY === 0);
      var cfg = BOT_PROFILES[st.difficulty] || BOT_PROFILES.normal;
      var roll = rng();

      var grade = 'miss';
      var pts = PTS_MISS;

      if (roll < cfg.perfect) {
        grade = 'perfect';
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.perfects += 1;
        pts = PTS_PERFECT * st.mult * (isGolden ? 2 : 1);
      } else if (roll < cfg.perfect + cfg.good) {
        grade = 'good';
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.goods += 1;
        pts = PTS_GOOD * st.mult * (isGolden ? 2 : 1);
      } else {
        grade = 'miss';
        st.streak = 0;
        st.mult = 1;
        st.misses += 1;
        pts = PTS_MISS;
      }

      if (typeof api.addScore === 'function') {
        api.addScore(pl.id, pts);
      }
      syncPlayerScoreFromApi(pl.id, st);
      applyPlayerCardFX(st, grade, isGolden);
    }

    function isInsideTouchZone(x, y) {
      return x >= 10 && x <= 350 && y >= 80 && y <= 508;
    }

    // ==================== LIFECYCLE ====================

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      lastLocalInputTime = -1;
      localRingCount = 0;
      lastGrade = 'ready';
      lastGradeText = 'HAZIR!';
      lastGradeSub = 'DOKUN & YAKALA';
      lastGradeColor = '#00F0FF';
      gradeFlash = 0;
      screenFlash = 0;
      corePulse = 0;
      buttonPress = 0;
      calloutTimer = 0;
      shockRings = [];
      sparks = [];

      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }

      spawnNextRing();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient pixel stars
      for (var b = 0; b < bgStars.length; b++) {
        var star = bgStars[b];
        star.y -= star.speed * safeDt;
        if (star.y < -4) {
          star.y = LOGICAL_H + 4;
          star.x = Math.floor(rng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay visual timers
      if (buttonPress > 0) buttonPress = Math.max(0, buttonPress - safeDt * 7.2);
      if (gradeFlash > 0) gradeFlash = Math.max(0, gradeFlash - safeDt * 2.6);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 2.2);
      if (corePulse > 0) corePulse = Math.max(0, corePulse - safeDt * 3.4);
      if (calloutTimer > 0) calloutTimer = Math.max(0, calloutTimer - safeDt);

      // Update active shrinking ring
      if (currentTimeLeft > 0 && activeRing) {
        activeRing.prevR = activeRing.r;
        activeRing.age += safeDt;
        activeRing.r -= activeRing.speed * safeDt;

        // Passed through center target window without tap -> miss
        if (activeRing.r < R_MISS_LIMIT) {
          resolveLocalBeat('miss', activeRing.isGolden, activeRing.r);
        }
      }

      // Update equalizer bars
      var beatOsc = 0.5 + 0.5 * Math.sin(animTime * 8.5);
      for (var e = 0; e < eqBars.length; e++) {
        var bar = eqBars[e];
        var idleTarget = 0.14 + 0.18 * (0.5 + 0.5 * Math.sin(animTime * 5.2 + bar.phase)) * (0.7 + 0.3 * beatOsc);
        if (bar.level > idleTarget) {
          bar.level = Math.max(idleTarget, bar.level - safeDt * 1.9);
        } else {
          bar.level += (idleTarget - bar.level) * Math.min(1, safeDt * 10);
        }
        if (bar.peak > bar.level) {
          bar.peak = Math.max(bar.level, bar.peak - safeDt * 0.75);
        } else {
          bar.peak = bar.level;
        }
      }

      // Update expanding shock rings
      for (var r = shockRings.length - 1; r >= 0; r--) {
        var sr = shockRings[r];
        sr.life -= safeDt;
        var prog = 1 - Math.max(0, sr.life / sr.maxLife);
        sr.r = sr.rStart + (sr.rEnd - sr.rStart) * prog;
        if (sr.life <= 0) shockRings.splice(r, 1);
      }

      // Update sparks
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var pt = sparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        if (pt.life <= 0) sparks.splice(sp, 1);
      }

      // Update all players (score sync, mini-EQ animation, bot AI on Host)
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;
        st.slotIndex = i;

        // Reconcile score from authoritative api.players
        var apiScore = Number(pl.score) || 0;
        if (apiScore !== st.lastSeenApiScore) {
          var diff = apiScore - st.lastSeenApiScore;
          st.score = apiScore;
          if (!isHost && pl.id !== localId) {
            if (diff > 0) {
              if (st.hitFlash <= 0.05) {
                st.streak += 1;
                if (st.streak > st.bestStreak) st.bestStreak = st.streak;
                st.mult = getMultiplier(st.streak);
                applyPlayerCardFX(st, diff >= 20 ? 'perfect' : 'good', diff >= 40);
              }
            } else if (diff < 0) {
              st.streak = 0;
              st.mult = 1;
              applyPlayerCardFX(st, 'miss', false);
            }
          }
          st.lastSeenApiScore = apiScore;
        }

        // Decay card flashes & animate mini-EQ bars
        if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - safeDt);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);
        if (st.eqEnergy > 0.22) {
          st.eqEnergy = Math.max(0.22, st.eqEnergy - safeDt * 1.65);
        }
        for (var m = 0; m < st.miniEq.length; m++) {
          var wave = 0.5 + 0.5 * Math.sin(animTime * (7 + m * 1.3) + i * 1.7 + m);
          var targetMini = clamp(st.eqEnergy * (0.45 + 0.55 * wave), 0.12, 1.0);
          st.miniEq[m] += (targetMini - st.miniEq[m]) * Math.min(1, safeDt * 14);
        }

        // Bot AI execution (Host authoritative)
        if (isHost && pl.isBot && currentTimeLeft > 0) {
          st.botTimer -= safeDt;
          if (st.botTimer <= 0) {
            stepBotBeat(pl, st);
            var cycle = getShrinkDuration(elapsed);
            st.botTimer += cycle + (rng() * 0.10 - 0.03);
            if (st.botTimer < 0.35) st.botTimer = cycle;
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      if (isInsideTouchZone(x, y)) {
        handleLocalTap();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!action || action.type !== 'beat') return;
      if (!playerId || playerId === localId) return;

      var st = ensureState(playerId);
      if (!st) return;

      var grade = action.grade === 'perfect'
        ? 'perfect'
        : (action.grade === 'good' ? 'good' : 'miss');

      st.ringCount += 1;
      var isGolden = (st.ringCount % GOLDEN_EVERY === 0);

      if (grade === 'perfect') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.perfects += 1;
      } else if (grade === 'good') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.goods += 1;
      } else {
        st.streak = 0;
        st.mult = 1;
        st.misses += 1;
      }

      applyPlayerCardFX(st, grade, isGolden);

      if (isHost) {
        var pts;
        if (typeof action.pts === 'number' && isFinite(action.pts)) {
          pts = Math.round(clamp(action.pts, PTS_MISS, PTS_PERFECT * 4 * 2));
        } else if (grade === 'perfect') {
          pts = PTS_PERFECT * st.mult * (isGolden ? 2 : 1);
        } else if (grade === 'good') {
          pts = PTS_GOOD * st.mult * (isGolden ? 2 : 1);
        } else {
          pts = PTS_MISS;
        }

        if (typeof api.addScore === 'function') {
          api.addScore(playerId, pts);
        }
        syncPlayerScoreFromApi(playerId, st);
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        handleLocalTap();
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx, isGoldenActive) {
      var grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      if (isGoldenActive) {
        grad.addColorStop(0, '#1D1730');
        grad.addColorStop(0.5, '#191936');
        grad.addColorStop(1, '#121324');
      } else {
        grad.addColorStop(0, '#121324');
        grad.addColorStop(0.5, '#181B36');
        grad.addColorStop(1, '#101222');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle retro pixel grid lines
      ctx.fillStyle = 'rgba(179, 102, 255, 0.045)';
      for (var gx = 20; gx < LOGICAL_W; gx += 24) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 20; gy < LOGICAL_H; gy += 24) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Floating neon pixel stars
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(animTime * 3.4 + st.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
        ctx.restore();
      }
    }

    function renderTopBand(ctx, localSt) {
      var mult = localSt ? localSt.mult : 1;
      var streak = localSt ? localSt.streak : 0;
      var multCol = getMultiplierColor(mult);

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#161932', '#3B4275', '#090A14');

      // Sub-panel 1: Multiplier (x1 -> x2 -> x3 -> x4)
      var mX = 18;
      var mY = 16;
      var mW = 94;
      var mH = 52;
      drawBox(ctx, mX, mY, mW, mH, '#101226', mult > 1 ? multCol : '#2E345E', null);
      drawText(ctx, '\u00c7ARPAN', mX + mW / 2, mY + 5, 9, '#9AA6D6', 'center', '#0B0C18');
      drawText(ctx, 'x' + mult, mX + mW / 2, mY + 18, 20, multCol, 'center', '#0B0C18');

      // Progress pips for next multiplier tier (3, 6, 10)
      var nextNeed = mult === 1 ? 3 : (mult === 2 ? 3 : (mult === 3 ? 4 : 4));
      var curInTier = mult === 1 ? streak : (mult === 2 ? streak - 3 : (mult === 3 ? streak - 6 : 4));
      var pipW = Math.floor((mW - 18 - (nextNeed - 1) * 4) / nextNeed);
      var pipStartX = mX + 9;
      for (var p = 0; p < nextNeed; p++) {
        var filled = mult >= 4 || p < curInTier;
        ctx.fillStyle = filled ? multCol : '#252B4D';
        ctx.fillRect(pipStartX + p * (pipW + 4), mY + 42, pipW, 5);
      }

      // Sub-panel 2: Last Hit Grade (KUSURSUZ! / IYI! / KACTI!)
      var gX = 118;
      var gY = 16;
      var gW = 124;
      var gH = 52;
      var gradeFill = gradeFlash > 0.25 ? '#231F44' : '#101226';
      var gradeBorder = lastGrade === 'ready' ? '#4C3E7A' : lastGradeColor;
      drawBox(ctx, gX, gY, gW, gH, gradeFill, gradeBorder, null);
      drawText(ctx, 'SON VURU\u015e', gX + gW / 2, gY + 5, 9, '#9AA6D6', 'center', '#0B0C18');

      var gSize = gradeFlash > 0.5 ? 14 : 13;
      drawText(ctx, lastGradeText, gX + gW / 2, gY + 19, gSize, lastGradeColor, 'center', '#0B0C18');
      drawText(ctx, lastGradeSub, gX + gW / 2, gY + 37, 9, '#D8E0FF', 'center', '#0B0C18');

      // Sub-panel 3: Streak (SERI)
      var sX = 248;
      var sY = 16;
      var sW = 94;
      var sH = 52;
      var streakCol = streak >= 10 ? '#FF3366' : (streak >= 6 ? '#FFE600' : (streak >= 3 ? '#00FF9D' : '#00F0FF'));
      drawBox(ctx, sX, sY, sW, sH, '#101226', streak >= 3 ? streakCol : '#2E345E', null);
      drawText(ctx, 'SER\u0130', sX + sW / 2, sY + 5, 9, '#9AA6D6', 'center', '#0B0C18');

      if (streak >= 3) {
        drawSprite(ctx, SPRITE_FLAME, sX + 10, sY + 19, 2);
      }
      drawText(
        ctx,
        String(streak),
        streak >= 3 ? sX + sW / 2 + 6 : sX + sW / 2,
        sY + 18,
        20,
        streakCol,
        'center',
        '#0B0C18'
      );
      var bestVal = localSt ? localSt.bestStreak : 0;
      drawText(ctx, 'EN \u0130Y\u0130:' + bestVal, sX + sW / 2, sY + 41, 8, '#8E99C7', 'center', '#0B0C18');
    }

    function renderEqualizer(ctx) {
      var barW = 14;
      var barGap = 6;
      var totalW = EQ_COUNT * barW + (EQ_COUNT - 1) * barGap;
      var startX = Math.round(CORE_CX - totalW / 2);
      var baseY = ARENA_Y + ARENA_H - 6;
      var maxH = 38;
      var segH = 4;
      var segGap = 2;

      for (var i = 0; i < EQ_COUNT; i++) {
        var bx = startX + i * (barW + barGap);
        var bar = eqBars[i];
        var hPx = Math.round(bar.level * maxH);
        var segCount = Math.max(1, Math.floor(hPx / (segH + segGap)));
        var maxSegs = Math.floor(maxH / (segH + segGap));

        for (var s = 0; s < segCount; s++) {
          var sy = baseY - (s + 1) * (segH + segGap);
          var ratio = s / Math.max(1, maxSegs - 1);
          var segColor = '#B366FF';
          if (screenFlash > 0.25 && screenFlashColor === '#FF3366') {
            segColor = '#FF3366';
          } else if (activeRing && activeRing.isGolden) {
            segColor = ratio > 0.65 ? '#FFFCE0' : (ratio > 0.35 ? '#FFE600' : '#FF9933');
          } else if (ratio > 0.7) {
            segColor = '#00FF9D';
          } else if (ratio > 0.35) {
            segColor = '#00F0FF';
          }
          ctx.fillStyle = segColor;
          ctx.fillRect(bx, sy, barW, segH);
        }

        // Peak pixel cap
        var peakSeg = Math.min(maxSegs, Math.floor((bar.peak * maxH) / (segH + segGap)));
        var peakY = baseY - (peakSeg + 1) * (segH + segGap);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, peakY + 2, barW, 2);
      }
    }

    function renderTargetZone(ctx, inPerfect, inGood, isGolden) {
      // Crosshair laser guide rails inside arena
      ctx.fillStyle = 'rgba(179, 102, 255, 0.14)';
      ctx.fillRect(CORE_CX - 1, ARENA_Y + 28, 2, ARENA_H - 76);
      ctx.fillRect(ARENA_X + 16, CORE_CY - 1, ARENA_W - 32, 2);

      // Subtle outer reference ring at R_START
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawPixelCircle(ctx, CORE_CX, CORE_CY, R_START, 2, isGolden ? '#FFE600' : '#4C5696');
      ctx.restore();

      // +-10px bright neon target band around R_TARGET (42px .. 62px)
      ctx.save();
      ctx.beginPath();
      ctx.arc(CORE_CX, CORE_CY, R_TARGET, 0, Math.PI * 2);
      ctx.lineWidth = R_BAND_HALF * 2;
      if (inPerfect) {
        ctx.strokeStyle = isGolden ? 'rgba(255, 230, 0, 0.28)' : 'rgba(0, 255, 157, 0.26)';
      } else if (inGood) {
        ctx.strokeStyle = isGolden ? 'rgba(255, 153, 51, 0.20)' : 'rgba(0, 240, 255, 0.18)';
      } else {
        ctx.strokeStyle = isGolden ? 'rgba(255, 230, 0, 0.11)' : 'rgba(179, 102, 255, 0.13)';
      }
      ctx.stroke();
      ctx.restore();

      // Outer and inner +-10px band borders (pixel circles)
      var bandEdgeCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? '#00F0FF' : '#4F5AA6');
      ctx.save();
      ctx.globalAlpha = inPerfect ? 0.85 : 0.45;
      drawPixelCircle(ctx, CORE_CX, CORE_CY, R_TARGET + R_BAND_HALF, 2, bandEdgeCol);
      drawPixelCircle(ctx, CORE_CX, CORE_CY, R_TARGET - R_BAND_HALF, 2, bandEdgeCol);
      ctx.restore();

      // Fixed crisp pixel target ring at R_TARGET = 52px
      var targetCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? '#00F0FF' : '#FFFFFF');
      drawPixelCircle(ctx, CORE_CX, CORE_CY, R_TARGET, 6, '#0B0C18');
      drawPixelCircle(ctx, CORE_CX, CORE_CY, R_TARGET, 4, targetCol);

      // 4 directional pixel alignment notches (Top, Bottom, Left, Right)
      var notchCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? '#00F0FF' : '#B366FF');

      // Top notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX - 6, CORE_CY - R_TARGET - 15, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX - 4, CORE_CY - R_TARGET - 13, 8, 4);
      ctx.fillRect(CORE_CX - 2, CORE_CY - R_TARGET - 9, 4, 4);

      // Bottom notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX - 6, CORE_CY + R_TARGET + 3, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX - 2, CORE_CY + R_TARGET + 5, 4, 4);
      ctx.fillRect(CORE_CX - 4, CORE_CY + R_TARGET + 9, 8, 4);

      // Left notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX - R_TARGET - 15, CORE_CY - 6, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX - R_TARGET - 13, CORE_CY - 4, 4, 8);
      ctx.fillRect(CORE_CX - R_TARGET - 9, CORE_CY - 2, 4, 4);

      // Right notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX + R_TARGET + 3, CORE_CY - 6, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX + R_TARGET + 5, CORE_CY - 2, 4, 4);
      ctx.fillRect(CORE_CX + R_TARGET + 9, CORE_CY - 4, 4, 8);
    }

    function renderCenterCore(ctx, isGolden, inPerfect) {
      var beatScale = 1 + 0.08 * Math.sin(animTime * 8.5) + corePulse * 0.22;
      var boxSize = Math.round(48 * beatScale);
      var half = Math.round(boxSize / 2);

      var borderCol = corePulse > 0.2
        ? coreFlashColor
        : (isGolden ? '#FFE600' : (inPerfect ? '#00FF9D' : '#B366FF'));
      var fillCol = isGolden ? '#2B2214' : '#181A38';

      // Octagonal-feel double pixel core housing
      drawBox(ctx, CORE_CX - half, CORE_CY - half, boxSize, boxSize, fillCol, borderCol, '#0B0C18');

      // Inner neon corners
      ctx.fillStyle = borderCol;
      ctx.fillRect(CORE_CX - half + 4, CORE_CY - half + 4, 4, 4);
      ctx.fillRect(CORE_CX + half - 8, CORE_CY - half + 4, 4, 4);
      ctx.fillRect(CORE_CX - half + 4, CORE_CY + half - 8, 4, 4);
      ctx.fillRect(CORE_CX + half - 8, CORE_CY + half - 8, 4, 4);

      // Music note sprite centered inside core
      var sprite = isGolden ? SPRITE_NOTE_GOLD : SPRITE_NOTE;
      var sprScale = 3;
      drawSprite(ctx, sprite, CORE_CX - 18, CORE_CY - 17, sprScale);
    }

    function renderShrinkingRing(ctx) {
      if (!activeRing) return;
      var r = activeRing.r;
      var isGolden = activeRing.isGolden;

      var mainColor;
      var innerColor;
      if (isGolden) {
        mainColor = '#FFE600';
        innerColor = '#FFFCE0';
      } else if (activeRing.colorIndex === 0) {
        mainColor = '#00F0FF';
        innerColor = '#D6FCFF';
      } else {
        mainColor = '#B366FF';
        innerColor = '#F0DCFF';
      }

      // Faint trailing echo ring just outside current radius for crisp motion clarity
      var trailR = Math.min(R_START, r + 6);
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawPixelCircle(ctx, CORE_CX, CORE_CY, trailR, 4, mainColor);
      ctx.restore();

      // Main dark pixel outline + neon ring + inner bright core
      drawPixelCircle(ctx, CORE_CX, CORE_CY, r, 10, '#0B0C18');
      drawPixelCircle(ctx, CORE_CX, CORE_CY, r, 6, mainColor);
      drawPixelCircle(ctx, CORE_CX, CORE_CY, r, 2, innerColor);

      // Orbiting sparkles on Golden Pulse Ring
      if (isGolden) {
        for (var k = 0; k < 4; k++) {
          var ang = animTime * 3.6 + (Math.PI / 2) * k;
          var sx = Math.round(CORE_CX + Math.cos(ang) * r) - 7;
          var sy = Math.round(CORE_CY + Math.sin(ang) * r) - 7;
          drawSprite(ctx, SPRITE_STAR, sx, sy, 2);
        }
      }
    }

    function renderArena(ctx) {
      var isGolden = !!(activeRing && activeRing.isGolden);
      var dist = activeRing ? Math.abs(activeRing.r - R_TARGET) : 999;
      var inPerfect = dist <= PERFECT_WINDOW;
      var inGood = dist <= GOOD_WINDOW;

      var arenaBorder = isGolden
        ? '#FFE600'
        : (inPerfect ? '#00FF9D' : '#5844A8');

      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#13152B', arenaBorder, '#090A14');

      // Top status strip inside arena
      var ringNumStr = 'HALKA #' + (activeRing ? activeRing.index : 1);
      drawText(ctx, ringNumStr, ARENA_X + 10, ARENA_Y + 8, 9, '#9AA6D6', 'left', '#0B0C18');

      if (isGolden) {
        var blink = Math.sin(animTime * 14) > -0.2;
        drawText(
          ctx,
          '\u2605 ALTIN NABIZ x2!',
          ARENA_X + ARENA_W - 10,
          ARENA_Y + 8,
          10,
          blink ? '#FFE600' : '#FF9933',
          'right',
          '#0B0C18'
        );
      } else {
        var toGold = GOLDEN_EVERY - (localRingCount % GOLDEN_EVERY);
        drawText(
          ctx,
          'ALTIN: ' + toGold,
          ARENA_X + ARENA_W - 10,
          ARENA_Y + 8,
          9,
          '#FFE600',
          'right',
          '#0B0C18'
        );
      }

      // Live pixel equalizer along arena floor (behind shrinking ring)
      renderEqualizer(ctx);

      // Fixed target frame, +-10px glow band & 4 alignment notches
      renderTargetZone(ctx, inPerfect, inGood, isGolden);

      // Expanding hit shockwaves
      for (var i = 0; i < shockRings.length; i++) {
        var sr = shockRings[i];
        var alpha = clamp(sr.life / sr.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        drawPixelCircle(ctx, CORE_CX, CORE_CY, sr.r, sr.thick, sr.color);
        ctx.restore();
      }

      // Active shrinking neon pixel ring
      renderShrinkingRing(ctx);

      // Center 32-bit pixel rhythm core
      renderCenterCore(ctx, isGolden, inPerfect);

      // Pixel sparks
      for (var p = 0; p < sparks.length; p++) {
        var pt = sparks[p];
        var pAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
        ctx.restore();
      }

      // Floating hit callout inside arena (well above numeric popup)
      if (calloutTimer > 0 && calloutText) {
        var prog = 1 - calloutTimer / calloutMax;
        var cy = Math.round(CORE_CY - 96 - prog * 14);
        ctx.save();
        ctx.globalAlpha = clamp(calloutTimer / (calloutMax * 0.45), 0, 1);
        drawText(ctx, calloutText, CORE_CX, cy, 13, calloutColor, 'center', '#0B0C18');
        ctx.restore();
      }
    }

    function renderActionButton(ctx) {
      var isGolden = !!(activeRing && activeRing.isGolden);
      var dist = activeRing ? Math.abs(activeRing.r - R_TARGET) : 999;
      var inPerfect = dist <= PERFECT_WINDOW;
      var inGood = dist <= GOOD_WINDOW;

      var pressOffset = Math.round(buttonPress * 5);

      var btnFill = '#2E1B5E';
      var btnBorder = '#B366FF';
      var btnHighlight = '#D6A6FF';
      var labelColor = '#FFFFFF';

      if (isGolden) {
        btnFill = inPerfect ? '#664B00' : '#4A3408';
        btnBorder = '#FFE600';
        btnHighlight = '#FFF8B0';
        labelColor = '#FFE600';
      } else if (inPerfect) {
        btnFill = '#0F4D3A';
        btnBorder = '#00FF9D';
        btnHighlight = '#A8FFE0';
        labelColor = '#00FF9D';
      } else if (inGood) {
        btnFill = '#123F58';
        btnBorder = '#00F0FF';
        btnHighlight = '#B8F9FF';
        labelColor = '#FFFFFF';
      }

      // Deep 3D pixel button shadow base
      drawBox(ctx, BTN_X, BTN_Y + 6, BTN_W, BTN_H - 6, '#090A14', '#1E2242', null);

      // Pressable button top face
      var faceY = BTN_Y + pressOffset;
      var faceH = BTN_H - 6;
      drawBox(ctx, BTN_X, faceY, BTN_W, faceH, btnFill, btnBorder, null);

      // Top pixel bevel highlight bar
      ctx.fillStyle = btnHighlight;
      ctx.fillRect(BTN_X + 6, faceY + 4, BTN_W - 12, 3);

      // Side pixel accent bars
      ctx.fillStyle = btnBorder;
      ctx.fillRect(BTN_X + 8, faceY + 18, 6, faceH - 36);
      ctx.fillRect(BTN_X + BTN_W - 14, faceY + 18, 6, faceH - 36);

      // Main CTA text
      drawText(
        ctx,
        '\u266a NABZI YAKALA!',
        BTN_X + BTN_W / 2,
        faceY + 20,
        18,
        labelColor,
        'center',
        '#0B0C18'
      );

      // Sub-prompt text
      var subLabel = isGolden
        ? '\u2605 ALTIN HALKA: 2 KAT PUAN! \u2605'
        : 'DOKUN  \u2022  BO\u015eLUK / ENTER';
      var subColor = isGolden ? '#FFE600' : '#B9C4F0';
      drawText(
        ctx,
        subLabel,
        BTN_X + BTN_W / 2,
        faceY + 51,
        10,
        subColor,
        'center',
        '#0B0C18'
      );
    }

    function renderPlayerCards(ctx) {
      // Compute rank ordering by live score
      var sortedIds = [];
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        sortedIds.push({
          id: pl.id,
          score: st ? st.score : (Number(pl.score) || 0),
          idx: i
        });
      }
      sortedIds.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.idx - b.idx;
      });
      var rankMap = {};
      for (var r = 0; r < sortedIds.length; r++) {
        rankMap[sortedIds[r].id] = r + 1;
      }

      var count = Math.min(4, players.length);
      for (var c = 0; c < count; c++) {
        var p = players[c];
        var pst = ensureState(p.id);
        if (!pst) continue;

        var cx = CARD_START_X + c * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var centerX = cx + CARD_W / 2;
        var isLocal = p.id === localId;
        var rank = rankMap[p.id] || (c + 1);
        var multCol = getMultiplierColor(pst.mult);
        var pCol = getPlayerColor(p, c);

        var cardBorder = pst.hitFlash > 0
          ? pst.hitFlashColor
          : (isLocal ? '#FFE600' : '#353C6E');
        var cardFill = isLocal ? '#1D1E42' : '#151830';

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top row: Rank / Crown on left + Multiplier pill on right
        if (rank === 1 && pst.score > 0) {
          drawSprite(ctx, SPRITE_CROWN, cx + 6, cy + 5, 1.5);
        } else {
          drawText(ctx, '#' + rank, cx + 7, cy + 11, 9, '#9AA6D6', 'left', '#0B0C18');
        }

        // Multiplier badge pill (x1..x4)
        var pillX = cx + CARD_W - 28;
        var pillY = cy + 5;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(pillX, pillY, 23, 13);
        ctx.fillStyle = multCol;
        ctx.fillRect(pillX + 1, pillY + 1, 21, 11);
        drawText(ctx, 'x' + pst.mult, pillX + 12, pillY + 7, 9, '#0B0C18', 'center', null);

        // Player Avatar
        var avSize = 28;
        var avX = Math.round(centerX - avSize / 2);
        var avY = cy + 21;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, typeof p.avatarId === 'number' ? p.avatarId : c, avX, avY, avSize);
        } else {
          ctx.fillStyle = pCol;
          ctx.fillRect(avX, avY, avSize, avSize);
        }

        // Player name
        var displayName = getShortName(p.name, isLocal ? 'SEN' : ('BOT' + (c + 1)));
        drawText(
          ctx,
          displayName,
          centerX,
          cy + 53,
          9,
          isLocal ? '#FFE600' : '#E2E8FF',
          'center',
          '#0B0C18'
        );

        // Mini pixel equalizer bar (5 columns)
        var miniBaseY = cy + 82;
        var miniMaxH = 14;
        var miniBarW = 8;
        var miniGap = 3;
        var miniStartX = Math.round(centerX - (5 * miniBarW + 4 * miniGap) / 2);
        ctx.fillStyle = '#0D0F22';
        ctx.fillRect(miniStartX - 2, miniBaseY - miniMaxH - 2, 5 * miniBarW + 4 * miniGap + 4, miniMaxH + 4);

        for (var m = 0; m < 5; m++) {
          var mh = Math.max(2, Math.round(pst.miniEq[m] * miniMaxH));
          var mx = miniStartX + m * (miniBarW + miniGap);
          var barCol = pst.hitFlash > 0 ? pst.hitFlashColor : (m === 2 ? multCol : pCol);
          ctx.fillStyle = barCol;
          ctx.fillRect(mx, miniBaseY - mh, miniBarW, mh);
        }

        // Live Score
        var scoreColor = pst.scoreFlash > 0 ? pst.scoreFlashColor : '#FFFFFF';
        drawText(
          ctx,
          String(pst.score),
          centerX,
          cy + 89,
          14,
          scoreColor,
          'center',
          '#0B0C18'
        );
      }
    }

    function render(ctx) {
      if (destroyed || !ctx) return;

      var localSt = getLocalState();
      var isGoldenActive = !!(activeRing && activeRing.isGolden);

      renderBackground(ctx, isGoldenActive);
      renderTopBand(ctx, localSt);
      renderArena(ctx);
      renderActionButton(ctx);
      renderPlayerCards(ctx);

      // Full-screen subtle neon/red flash overlay on hits & misses
      if (screenFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = screenFlash * 0.24;
        ctx.fillStyle = screenFlashColor;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
      }
    }

    function destroy() {
      destroyed = true;
      activeRing = null;
      shockRings = [];
      sparks = [];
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
