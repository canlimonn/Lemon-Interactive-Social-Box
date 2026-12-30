/* Lemon Interactive - Social Box
 * Mini Game 19: Sahte Limon (Refleks)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'sahte-limon';
  var GAME_NUMBER = '19';
  var GAME_TITLE = 'Sahte Limon';
  var GAME_GENRE = 'Refleks';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = 'Parlak alt\u0131n limonlara dokun; dikenli ve soluk taklitleri pas ge\u00e7!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 62;

  var ARENA_X = 14;
  var ARENA_Y = 80;
  var ARENA_W = 332;
  var ARENA_H = 424;

  var CLIP_X = ARENA_X + 3;
  var CLIP_Y = ARENA_Y + 3;
  var CLIP_W = ARENA_W - 6;
  var CLIP_H = ARENA_H - 6;

  // 4 vertical chutes
  var CHUTE_CENTERS = [56, 138, 222, 304];
  var CHUTE_W = 72;

  // Generous 68x68px tap hitbox around each falling item
  var ITEM_HIT_HALF = 34;
  var ITEM_SPRITE_SCALE = 4; // 12 * 4 = 48px visual sprite

  // Bottom 4-player score cards (y:514..626, x:10..350)
  var CARDS_Y = 514;
  var CARD_W = 81;
  var CARD_H = 112;
  var CARD_GAP = 5;

  // Scoring & streak constants
  var STREAK_STEP = 4; // x1 -> x2 at 4, x2 -> x3 at 8
  var MAX_MULT = 3;
  var PTS_GOLD_BASE = 10;
  var PTS_SUPER_BASE = 20;
  var PTS_SPIKY = -12;
  var PTS_SHADOW = -10;
  var PTS_EMPTY_TAP = -4;
  var FRENZY_TIME = 10;

  // Bot difficulty profiles
  var BOT_CONFIGS = {
    easy: {
      catchChance: 0.60,
      fakeError: 0.24,
      delayMin: 0.38,
      delayMax: 0.82
    },
    normal: {
      catchChance: 0.78,
      fakeError: 0.13,
      delayMin: 0.28,
      delayMax: 0.64
    },
    hard: {
      catchChance: 0.89,
      fakeError: 0.06,
      delayMin: 0.20,
      delayMax: 0.46
    }
  };

  var SLOT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // 12x12 Pixel Art: 1. Parlak Altin Limon (#FFE600 + green leaf + white shine)
  var SPRITE_GOLD = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      W: '#FFFFFF',
      O: '#FFB300',
      D: '#C97A00',
      G: '#00FF9D',
      S: '#009E60'
    },
    rows: [
      '.......KKK..',
      '......KGGGK.',
      '....KKKGSK..',
      '..KKYYYYYYK.',
      '.KYYWWYYYYOK',
      'KYYWYYYYYYOK',
      'KYYYYYYYYOOK',
      'KYYYYYYYOODK',
      '.KYYYYYOODK.',
      '..KKOOOODK..',
      '....KKKKK...',
      '............'
    ]
  };

  // 12x12 Pixel Art: 2. Super Elektrik Limonu (#00F0FF blue-gold electric glow)
  var SPRITE_SUPER = {
    palette: {
      K: '#071626',
      C: '#00F0FF',
      B: '#008CC4',
      Y: '#FFE600',
      W: '#FFFFFF'
    },
    rows: [
      '.....KK.....',
      '....KCCK....',
      '..KKCCCCKK..',
      '.KCCYYWWCCK.',
      'KCCYYWWYYCBK',
      'KCYYWWWWYYBK',
      'KCYYYWWYYCBK',
      'KCCYWWYYCBBK',
      '.KCCWYYCBBK.',
      '..KKCBBBBK..',
      '....KKKKKK..',
      '............'
    ]
  };

  // 12x12 Pixel Art: 3. Dikenli Kirmizi Taklit (#FF3366 sharp spikes + angry eyes)
  var SPRITE_SPIKY = {
    palette: {
      K: '#0B0C18',
      R: '#FF3366',
      H: '#FF7A9C',
      D: '#9E0E38',
      W: '#FFFFFF',
      Y: '#FFE600',
      E: '#1A0610'
    },
    rows: [
      'K....KK....K',
      '.KR.KRRK.RK.',
      '..KRRRRRRK..',
      '.KRHRRRHRDK.',
      'KRKERRRREKDK',
      'KRRWYRRWYRDK',
      'KRRRRRRRRDDK',
      '.KRREEEERDK.',
      '.KRRDDDDDDK.',
      '..KDDDDDDK..',
      '.KD.KDDK.DK.',
      'K....KK....K'
    ]
  };

  // 12x12 Pixel Art: 4. Soluk Mor Golge Taklit (#6E5A8A pale frame + bold X)
  var SPRITE_SHADOW = {
    palette: {
      K: '#261E36',
      L: '#9B87B8',
      P: '#6E5A8A',
      D: '#493B61',
      X: '#E5DCF5'
    },
    rows: [
      '...LLLLLL...',
      '..LPPPPPPL..',
      '.LPKKPPKKPL.',
      'LPKXXKKXXKPL',
      'LPPKXXXXKPDL',
      'LPPPKXXKPPDL',
      'LPPPKXXKPPDL',
      'LPPKXXXXKDDL',
      'LPKXXKKXXKDL',
      '.LDKKDDKKDL.',
      '..LDDDDDDL..',
      '...LLLLLL...'
    ]
  };

  // 7x5 Mini Crown for rank #1
  var SPRITE_CROWN = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF9B8',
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

  // 6x6 Mini Lemon icon for top caught counter
  var SPRITE_MINI_LEMON = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      W: '#FFFFFF',
      G: '#00FF9D',
      O: '#FFB300'
    },
    rows: [
      '...GG.',
      '.KYYYK',
      'KYWYYO',
      'KYYYYO',
      '.KOOOK',
      '..KKK.'
    ]
  };

  // Safe wrappers for window.LemonBox helpers (textBaseline is always 'middle')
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
        ctx.fillRect(rx + 2, ry + 3, rw, rh);
      }
      ctx.fillStyle = border || '#3A4478';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = fill || '#1B1E38';
      ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
    };
  }

  function getTextHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      return window.LemonBox.drawPixelText;
    }
    return function (ctx, text, x, y, size, color, align, outlineColor) {
      var px = Math.round(size || 12);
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

  function drawSpriteGrid(ctx, sprite, x, y, pixelScale) {
    var rows = sprite.rows;
    var pal = sprite.palette;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !ch) continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.floor(x + c * pixelScale),
          Math.floor(y + r * pixelScale),
          Math.ceil(pixelScale + 0.15),
          Math.ceil(pixelScale + 0.15)
        );
      }
    }
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : v > maxV ? maxV : v;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'OYUNCU');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen);
  }

  function getMultiplier(streak) {
    if (streak >= STREAK_STEP * 2) return MAX_MULT;
    if (streak >= STREAK_STEP) return 2;
    return 1;
  }

  function getMultColor(mult) {
    if (mult >= 3) return '#FFE600';
    if (mult === 2) return '#00FF9D';
    return '#9CA6DB';
  }

  function isRealLemon(type) {
    return type === 'gold' || type === 'super';
  }

  function createInstance(api) {
    var drawBox = getBoxHelper();
    var drawText = getTextHelper();
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;
    var frenzyActive = false;
    var frenzyIntroFlash = 0;

    // Falling items & spawning state
    var items = [];
    var nextItemId = 1;
    var spawnTimer = 0.16;
    var consecutiveFakes = 0;
    var firstSpawnDone = false;
    var lastLaneUsed = -1;

    // Visual effects inside arena and screen
    var chuteFlash = [0, 0, 0, 0];
    var chuteFlashColor = ['#FFE600', '#FFE600', '#FFE600', '#FFE600'];
    var nozzleFlash = [0, 0, 0, 0];
    var nozzleColor = ['#FFE600', '#FFE600', '#FFE600', '#FFE600'];
    var missStreakTimer = 0;
    var missStreakLane = 0;
    var multLevelFlash = 0;
    var multLevelText = '';
    var screenFlash = 0;
    var screenFlashColor = '#FF3366';

    var shockRings = [];
    var sparks = [];
    var tapRipples = [];
    var bgDust = [];
    for (var d = 0; d < 24; d++) {
      bgDust.push({
        x: Math.floor(rng() * LOGICAL_W),
        y: Math.floor(rng() * LOGICAL_H),
        speed: 14 + rng() * 24,
        size: rng() > 0.65 ? 3 : 2,
        color: rng() > 0.5 ? '#2B3363' : '#3C467A'
      });
    }

    // Per-player state dictionary
    var states = {};

    function getBotConfig(diff) {
      if (diff === 'easy' || diff === 'hard' || diff === 'normal') {
        return BOT_CONFIGS[diff];
      }
      return BOT_CONFIGS.normal;
    }

    function createPlayerState(p, idx) {
      var score = Number(p.score) || 0;
      return {
        id: p.id,
        slotIndex: idx,
        score: score,
        displayScore: score,
        lastSeenApiScore: score,
        streak: 0,
        caught: 0,
        pulseTimer: 0,
        pulseColor: '#FFE600',
        scoreFlash: 0,
        scoreFlashColor: '#00FF9D',
        botCfg: getBotConfig(p.difficulty),
        botQueue: []
      };
    }

    function ensureState(playerId) {
      if (states[playerId]) return states[playerId];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          states[playerId] = createPlayerState(players[i], i);
          return states[playerId];
        }
      }
      return null;
    }

    for (var pIdx = 0; pIdx < players.length; pIdx++) {
      states[players[pIdx].id] = createPlayerState(players[pIdx], pIdx);
    }

    function getPlayerObj(playerId) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) return players[i];
      }
      return null;
    }

    function getPlayerColor(pl, idx) {
      if (pl && pl.color) return pl.color;
      return SLOT_COLORS[(idx || 0) % SLOT_COLORS.length];
    }

    function spawnShockRing(x, y, maxR, color, thickness) {
      shockRings.push({
        x: x,
        y: y,
        r: 10,
        maxR: maxR,
        color: color,
        thickness: thickness || 3,
        life: 0.28,
        maxLife: 0.28
      });
    }

    function spawnSparks(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 55 + rng() * 145;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          size: rng() > 0.45 ? 4 : 3,
          color: color,
          life: 0.24 + rng() * 0.22,
          maxLife: 0.46
        });
      }
    }

    function scheduleBotsForItem(item) {
      if (!isHost) return;
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var st = ensureState(pl.id);
        if (!st) continue;
        var cfg = st.botCfg || BOT_CONFIGS.normal;
        var delay = cfg.delayMin + rng() * (cfg.delayMax - cfg.delayMin);
        if (frenzyActive) {
          delay *= 0.82;
        }
        var roll = rng();
        if (isRealLemon(item.type)) {
          if (roll < cfg.catchChance) {
            st.botQueue.push({
              timer: delay,
              action: 'tap',
              itemType: item.type
            });
          } else {
            // Bot lets real lemon fall to bottom -> resets streak without penalty
            var fallTime = (ARENA_H + 24) / Math.max(80, item.speed);
            st.botQueue.push({
              timer: fallTime,
              action: 'miss',
              itemType: item.type
            });
          }
        } else {
          // Fake item (spiky or shadow) - disguised fakes fool bots slightly more often
          var effectiveFakeErr = item.disguiseY > 0 ? Math.min(0.45, cfg.fakeError * 1.25) : cfg.fakeError;
          if (roll < effectiveFakeErr) {
            st.botQueue.push({
              timer: delay,
              action: 'tap',
              itemType: item.type
            });
          }
        }
      }
    }

    function pickItemType() {
      if (!firstSpawnDone) {
        firstSpawnDone = true;
        consecutiveFakes = 0;
        return 'gold';
      }

      var r = rng();
      var chosen = 'gold';
      if (frenzyActive) {
        // Lemon Rain final 10s: fast chaotic ~51% fake mix with high super bonus
        if (r < 0.33) {
          chosen = 'gold';
        } else if (r < 0.49) {
          chosen = 'super';
        } else if (r < 0.77) {
          chosen = 'spiky';
        } else {
          chosen = 'shadow';
        }
      } else {
        // ~52% fakes (28% spiky + 24% shadow) for high-tension reflex fake-outs
        if (r < 0.36) {
          chosen = 'gold';
        } else if (r < 0.48) {
          chosen = 'super';
        } else if (r < 0.76) {
          chosen = 'spiky';
        } else {
          chosen = 'shadow';
        }
      }

      if (!isRealLemon(chosen)) {
        consecutiveFakes += 1;
        if (consecutiveFakes > 3) {
          chosen = rng() < 0.25 ? 'super' : 'gold';
          consecutiveFakes = 0;
        }
      } else {
        consecutiveFakes = 0;
      }
      return chosen;
    }

    function pickOpenLane() {
      var candidates = [];
      for (var lane = 0; lane < 4; lane++) {
        var blocked = false;
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          if (it.lane === lane && it.y < ARENA_Y + 64) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          candidates.push(lane);
        }
      }
      if (candidates.length === 0) return -1;

      // Prefer a lane different from the previous spawn for lively visual spread
      if (candidates.length > 1 && lastLaneUsed >= 0) {
        var filtered = [];
        for (var c = 0; c < candidates.length; c++) {
          if (candidates[c] !== lastLaneUsed) filtered.push(candidates[c]);
        }
        if (filtered.length > 0 && rng() < 0.8) {
          candidates = filtered;
        }
      }

      var pick = candidates[Math.floor(rng() * candidates.length)];
      lastLaneUsed = pick;
      return pick;
    }

    function spawnItem() {
      var lane = pickOpenLane();
      if (lane < 0) return;

      var type = pickItemType();
      var progress = clamp(elapsed / Math.max(1, duration), 0, 1);

      // Fast arcade rain fall speed + strong frenzy surge
      var baseSpeed = 188 + progress * 118;
      if (frenzyActive) {
        baseSpeed += 68;
      }
      if (type === 'super') {
        baseSpeed *= 1.14;
      } else if (type === 'spiky') {
        baseSpeed *= 1.05;
      }
      var speed = baseSpeed + (rng() * 28 - 14);

      // Bukalemun Yem (Disguised Fake): 35% of spiky/shadow start disguised as golden shimmer
      var isDisguisedFake = !isRealLemon(type) && rng() < 0.35;
      var disguiseY = isDisguisedFake ? (ARENA_Y + 90 + rng() * 65) : 0;

      var item = {
        id: nextItemId++,
        lane: lane,
        x: CHUTE_CENTERS[lane],
        y: ARENA_Y + 6,
        type: type,
        speed: speed,
        phase: rng() * Math.PI * 2,
        wobbleAmp: isDisguisedFake ? 5.5 : (type === 'super' ? 2.5 : (type === 'shadow' ? 1.5 : 0)),
        disguiseY: disguiseY,
        revealed: !isDisguisedFake,
        revealFlash: 0
      };

      items.push(item);

      nozzleFlash[lane] = 0.28;
      if (type === 'gold' || isDisguisedFake) {
        nozzleColor[lane] = '#FFE600';
      } else if (type === 'super') {
        nozzleColor[lane] = '#00F0FF';
      } else if (type === 'spiky') {
        nozzleColor[lane] = '#FF3366';
      } else {
        nozzleColor[lane] = '#6E5A8A';
      }

      scheduleBotsForItem(item);
    }

    function applyPlayerTapOutcome(playerId, itemType, ptsOverride, isLocalActor, applyScoreToApi, hitX, hitY, lane) {
      var st = ensureState(playerId);
      if (!st) return 0;

      var prevMult = getMultiplier(st.streak);
      var pts = 0;

      if (itemType === 'gold') {
        pts = typeof ptsOverride === 'number' ? ptsOverride : (PTS_GOLD_BASE * prevMult);
        st.streak += 1;
        st.caught += 1;
        st.pulseTimer = 0.45;
        st.pulseColor = '#FFE600';
        st.scoreFlash = 0.34;
        st.scoreFlashColor = '#FFE600';
      } else if (itemType === 'super') {
        pts = typeof ptsOverride === 'number' ? ptsOverride : (PTS_SUPER_BASE * prevMult);
        st.streak += 1;
        st.caught += 1;
        st.pulseTimer = 0.55;
        st.pulseColor = '#00F0FF';
        st.scoreFlash = 0.42;
        st.scoreFlashColor = '#00F0FF';
      } else if (itemType === 'spiky') {
        pts = typeof ptsOverride === 'number' ? ptsOverride : PTS_SPIKY;
        st.streak = 0;
        st.pulseTimer = 0.55;
        st.pulseColor = '#FF3366';
        st.scoreFlash = 0.45;
        st.scoreFlashColor = '#FF3366';
      } else if (itemType === 'empty') {
        pts = typeof ptsOverride === 'number' ? ptsOverride : PTS_EMPTY_TAP;
        st.streak = 0;
        st.pulseTimer = 0.36;
        st.pulseColor = '#FF6B4A';
        st.scoreFlash = 0.36;
        st.scoreFlashColor = '#FF6B4A';
      } else {
        pts = typeof ptsOverride === 'number' ? ptsOverride : PTS_SHADOW;
        st.streak = 0;
        st.pulseTimer = 0.48;
        st.pulseColor = '#B366FF';
        st.scoreFlash = 0.40;
        st.scoreFlashColor = '#B366FF';
      }

      var newMult = getMultiplier(st.streak);

      if (applyScoreToApi && typeof api.addScore === 'function') {
        api.addScore(playerId, pts);
        var pl = getPlayerObj(playerId);
        if (pl && typeof pl.score === 'number') {
          st.score = pl.score;
        } else {
          st.score = Math.max(0, st.score + pts);
        }
      }

      if (isLocalActor) {
        var popY = clamp(hitY - 10, frenzyActive ? 136 : 106, ARENA_Y + ARENA_H - 22);
        var popX = clamp(hitX, ARENA_X + 34, ARENA_X + ARENA_W - 34);

        if (lane >= 0 && lane < 4) {
          chuteFlash[lane] = 0.28;
        }

        if (itemType === 'gold') {
          if (lane >= 0 && lane < 4) chuteFlashColor[lane] = '#FFE600';
          spawnShockRing(hitX, hitY, 44, '#FFE600', 3);
          spawnSparks(hitX, hitY, '#FFE600', 8);
          if (typeof api.burst === 'function') {
            api.burst(hitX, hitY, '#FFE600', 14);
          }
          if (typeof api.popup === 'function') {
            api.popup(popX, popY, '+' + pts, '#FFE600');
          }
          if (newMult > prevMult) {
            multLevelFlash = 0.95;
            multLevelText = 'SER\u0130 x' + newMult + '!';
            if (api.sfx && typeof api.sfx.combo === 'function') {
              api.sfx.combo(newMult);
            }
          } else if (api.sfx && typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
        } else if (itemType === 'super') {
          if (lane >= 0 && lane < 4) chuteFlashColor[lane] = '#00F0FF';
          spawnShockRing(hitX, hitY, 58, '#00F0FF', 4);
          spawnShockRing(hitX, hitY, 38, '#FFE600', 3);
          spawnSparks(hitX, hitY, '#00F0FF', 10);
          spawnSparks(hitX, hitY, '#FFE600', 6);
          if (typeof api.burst === 'function') {
            api.burst(hitX, hitY, '#00F0FF', 18);
            api.burst(hitX, hitY, '#FFE600', 10);
          }
          if (typeof api.shake === 'function') {
            api.shake(3);
          }
          if (typeof api.popup === 'function') {
            api.popup(popX, popY, '+' + pts, '#00F0FF');
          }
          if (newMult > prevMult) {
            multLevelFlash = 0.95;
            multLevelText = 'SER\u0130 x' + newMult + '!';
          }
          if (api.sfx && typeof api.sfx.combo === 'function') {
            api.sfx.combo(Math.max(2, newMult + 1));
          } else if (api.sfx && typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
        } else if (itemType === 'spiky') {
          if (lane >= 0 && lane < 4) chuteFlashColor[lane] = '#FF3366';
          spawnShockRing(hitX, hitY, 56, '#FF3366', 4);
          spawnSparks(hitX, hitY, '#FF3366', 14);
          screenFlash = 0.55;
          screenFlashColor = '#FF3366';
          if (typeof api.burst === 'function') {
            api.burst(hitX, hitY, '#FF3366', 18);
          }
          if (typeof api.shake === 'function') {
            api.shake(7);
          }
          if (typeof api.popup === 'function') {
            api.popup(popX, popY, String(pts), '#FF3366');
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        } else if (itemType === 'empty') {
          if (lane >= 0 && lane < 4) chuteFlashColor[lane] = '#FF6B4A';
          screenFlash = Math.max(screenFlash, 0.24);
          screenFlashColor = '#FF3366';
          if (typeof api.shake === 'function') {
            api.shake(3);
          }
          if (typeof api.popup === 'function') {
            api.popup(popX, popY, '-4 BO\u015e!', '#FF6B4A');
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        } else {
          // shadow fake
          if (lane >= 0 && lane < 4) chuteFlashColor[lane] = '#B366FF';
          spawnShockRing(hitX, hitY, 48, '#6E5A8A', 3);
          spawnSparks(hitX, hitY, '#B366FF', 11);
          screenFlash = 0.34;
          screenFlashColor = '#6E5A8A';
          if (typeof api.burst === 'function') {
            api.burst(hitX, hitY, '#6E5A8A', 14);
          }
          if (typeof api.shake === 'function') {
            api.shake(4);
          }
          if (typeof api.popup === 'function') {
            api.popup(popX, popY, String(pts), '#B366FF');
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        }
      }

      return pts;
    }

    function tapItemAtIndex(idx) {
      if (idx < 0 || idx >= items.length) return;
      var item = items[idx];
      items.splice(idx, 1);

      var pts = applyPlayerTapOutcome(
        localId,
        item.type,
        null,
        true,
        isHost,
        item.x,
        item.y,
        item.lane
      );

      if (!isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'tap_item',
          itemType: item.type,
          pts: pts
        });
      }
    }

    function handleLocalTap(x, y) {
      if (destroyed || !started || currentTimeLeft <= 0) return;

      // Find best matching falling item within generous 68x68px hitbox
      var bestIdx = -1;
      var bestDistSq = Infinity;
      var bestY = -Infinity;

      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.y < ARENA_Y - 14 || it.y > ARENA_Y + ARENA_H + 14) continue;
        var dx = x - it.x;
        var dy = y - it.y;
        if (Math.abs(dx) <= ITEM_HIT_HALF && Math.abs(dy) <= ITEM_HIT_HALF) {
          var distSq = dx * dx + dy * dy;
          if (distSq < bestDistSq - 4 || (Math.abs(distSq - bestDistSq) <= 4 && it.y > bestY)) {
            bestDistSq = distSq;
            bestY = it.y;
            bestIdx = i;
          }
        }
      }

      if (bestIdx >= 0) {
        tapItemAtIndex(bestIdx);
        return;
      }

      // Empty-Air Panic Tap Penalty inside arena
      if (x >= ARENA_X && x <= ARENA_X + ARENA_W && y >= ARENA_Y && y <= ARENA_Y + ARENA_H) {
        tapRipples.push({
          x: x,
          y: y,
          life: 0.24,
          maxLife: 0.24
        });
        var emptyLane = -1;
        for (var li = 0; li < 4; li++) {
          if (Math.abs(x - CHUTE_CENTERS[li]) <= CHUTE_W / 2) {
            emptyLane = li;
            break;
          }
        }
        var emptyPts = applyPlayerTapOutcome(
          localId,
          'empty',
          PTS_EMPTY_TAP,
          true,
          isHost,
          x,
          y,
          emptyLane
        );
        if (!isHost && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'tap_item',
            itemType: 'empty',
            pts: emptyPts
          });
        }
      }
    }

    function handleLaneKey(laneIndex) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (laneIndex < 0 || laneIndex > 3) return;

      // Find lowest (highest y) active item in that lane
      var bestIdx = -1;
      var lowestY = -Infinity;
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (it.lane !== laneIndex) continue;
        if (it.y < ARENA_Y - 10 || it.y > ARENA_Y + ARENA_H + 12) continue;
        if (it.y > lowestY) {
          lowestY = it.y;
          bestIdx = i;
        }
      }

      if (bestIdx >= 0) {
        tapItemAtIndex(bestIdx);
      } else {
        var emptyX = CHUTE_CENTERS[laneIndex];
        var emptyY = ARENA_Y + ARENA_H - 64;
        tapRipples.push({
          x: emptyX,
          y: emptyY,
          life: 0.24,
          maxLife: 0.24
        });
        var emptyPts = applyPlayerTapOutcome(
          localId,
          'empty',
          PTS_EMPTY_TAP,
          true,
          isHost,
          emptyX,
          emptyY,
          laneIndex
        );
        if (!isHost && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'tap_item',
            itemType: 'empty',
            pts: emptyPts
          });
        }
      }
    }

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      frenzyActive = false;
      frenzyIntroFlash = 0;
      items = [];
      nextItemId = 1;
      spawnTimer = 0.16;
      consecutiveFakes = 0;
      firstSpawnDone = false;
      lastLaneUsed = -1;
      shockRings = [];
      sparks = [];
      tapRipples = [];
      missStreakTimer = 0;
      multLevelFlash = 0;
      screenFlash = 0;
      for (var c = 0; c < 4; c++) {
        chuteFlash[c] = 0;
        nozzleFlash[c] = 0;
      }
      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient drifting pixel dust
      for (var d = 0; d < bgDust.length; d++) {
        var dust = bgDust[d];
        dust.y += dust.speed * safeDt;
        if (dust.y > LOGICAL_H + 4) {
          dust.y = -4;
          dust.x = Math.floor(rng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Check final 10 seconds frenzy transition ("LIMON YAGMURU!")
      if (!frenzyActive && currentTimeLeft <= FRENZY_TIME && currentTimeLeft > 0) {
        frenzyActive = true;
        frenzyIntroFlash = 1.0;
        screenFlash = Math.max(screenFlash, 0.26);
        screenFlashColor = '#FFE600';
        if (api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(3);
        } else if (api.sfx && typeof api.sfx.start === 'function') {
          api.sfx.start();
        }
        if (typeof api.burst === 'function') {
          api.burst(110, ARENA_Y + 26, '#FFE600', 14);
          api.burst(250, ARENA_Y + 26, '#00F0FF', 14);
        }
      }

      // Decay UI / FX timers
      if (frenzyIntroFlash > 0) frenzyIntroFlash = Math.max(0, frenzyIntroFlash - safeDt * 1.4);
      if (missStreakTimer > 0) missStreakTimer = Math.max(0, missStreakTimer - safeDt);
      if (multLevelFlash > 0) multLevelFlash = Math.max(0, multLevelFlash - safeDt);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 1.75);

      for (var c = 0; c < 4; c++) {
        if (chuteFlash[c] > 0) chuteFlash[c] = Math.max(0, chuteFlash[c] - safeDt);
        if (nozzleFlash[c] > 0) nozzleFlash[c] = Math.max(0, nozzleFlash[c] - safeDt);
      }

      // Spawn falling items while time remains
      if (currentTimeLeft > 0) {
        spawnTimer -= safeDt;
        if (spawnTimer <= 0) {
          spawnItem();
          // Occasional paired drop during Lemon Rain frenzy
          if (frenzyActive && rng() < 0.26) {
            spawnItem();
          }
          var progress = clamp(elapsed / Math.max(1, duration), 0, 1);
          var baseInterval = frenzyActive
            ? (0.20 + rng() * 0.12)
            : (0.41 - progress * 0.08 + rng() * 0.11);
          spawnTimer = Math.max(0.18, baseInterval);
        }
      }

      // Update falling items
      var localSt = ensureState(localId);
      for (var i = items.length - 1; i >= 0; i--) {
        var it = items[i];
        it.y += it.speed * safeDt;

        // Bukalemun Yem snap-reveal once item crosses disguiseY
        if (it.disguiseY > 0 && !it.revealed && it.y >= it.disguiseY) {
          it.revealed = true;
          it.revealFlash = 0.24;
          it.wobbleAmp = it.type === 'shadow' ? 1.5 : 0;
          var snapCol = it.type === 'spiky' ? '#FF3366' : '#B366FF';
          spawnShockRing(it.x, it.y, 34, snapCol, 2);
          spawnSparks(it.x, it.y, snapCol, 6);
        }
        if (it.revealFlash > 0) {
          it.revealFlash = Math.max(0, it.revealFlash - safeDt);
        }

        if (it.wobbleAmp > 0) {
          var wobbleFreq = !it.revealed ? 10.5 : 7;
          it.x = CHUTE_CENTERS[it.lane] + Math.sin(animTime * wobbleFreq + it.phase) * it.wobbleAmp;
        } else {
          it.x += (CHUTE_CENTERS[it.lane] - it.x) * Math.min(1, safeDt * 18);
        }

        // Check if item fell past bottom edge of arena
        if (it.y > ARENA_Y + ARENA_H + 18) {
          if (isRealLemon(it.type) && localSt && localSt.streak > 0) {
            // No negative point penalty, but streak resets!
            localSt.streak = 0;
            missStreakTimer = 0.85;
            missStreakLane = it.lane;
            chuteFlash[it.lane] = 0.24;
            chuteFlashColor[it.lane] = '#FF9933';
            if (api.sfx && typeof api.sfx.tick === 'function') {
              api.sfx.tick();
            }
          }
          items.splice(i, 1);
        }
      }

      // Update expanding shock rings
      for (var r = shockRings.length - 1; r >= 0; r--) {
        var ring = shockRings[r];
        ring.life -= safeDt;
        var prog = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.r = 10 + (ring.maxR - 10) * prog;
        if (ring.life <= 0) shockRings.splice(r, 1);
      }

      // Update local sparks
      for (var s = sparks.length - 1; s >= 0; s--) {
        var pt = sparks[s];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 290 * safeDt;
        if (pt.life <= 0) sparks.splice(s, 1);
      }

      // Update empty tap ripples
      for (var tr = tapRipples.length - 1; tr >= 0; tr--) {
        tapRipples[tr].life -= safeDt;
        if (tapRipples[tr].life <= 0) tapRipples.splice(tr, 1);
      }

      // Update player states, score sync, and Host Bot AI queues
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        var st = ensureState(pl.id);
        if (!st) continue;
        st.slotIndex = p;

        var apiScore = Number(pl.score) || 0;
        if (apiScore !== st.lastSeenApiScore) {
          var diff = apiScore - st.lastSeenApiScore;
          st.score = apiScore;
          if (!isHost && pl.id !== localId) {
            if (diff > 0) {
              st.streak += 1;
              st.caught += 1;
              st.pulseTimer = 0.45;
              st.pulseColor = diff >= 20 ? '#00F0FF' : '#FFE600';
              st.scoreFlash = 0.32;
              st.scoreFlashColor = st.pulseColor;
            } else if (diff < 0) {
              st.streak = 0;
              st.pulseTimer = 0.45;
              st.pulseColor = '#FF3366';
              st.scoreFlash = 0.36;
              st.scoreFlashColor = '#FF3366';
            }
          }
          st.lastSeenApiScore = apiScore;
        }

        // Smooth score roll animation
        if (st.displayScore !== st.score) {
          var delta = st.score - st.displayScore;
          var step = Math.sign(delta) * Math.max(40 * safeDt, Math.abs(delta) * 14 * safeDt);
          if (Math.abs(step) >= Math.abs(delta)) {
            st.displayScore = st.score;
          } else {
            st.displayScore += step;
          }
        }

        if (st.pulseTimer > 0) st.pulseTimer = Math.max(0, st.pulseTimer - safeDt);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);

        // Host runs active Bot AI queue
        if (isHost && pl.isBot && currentTimeLeft > 0 && st.botQueue.length > 0) {
          for (var bq = st.botQueue.length - 1; bq >= 0; bq--) {
            var ev = st.botQueue[bq];
            ev.timer -= safeDt;
            if (ev.timer <= 0) {
              st.botQueue.splice(bq, 1);
              if (ev.action === 'tap') {
                applyPlayerTapOutcome(pl.id, ev.itemType, null, false, true, 0, 0, -1);
              } else if (ev.action === 'miss') {
                st.streak = 0;
              }
            }
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      handleLocalTap(x, y);
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!action || action.type !== 'tap_item') return;
      if (!playerId || playerId === localId) return;

      var itemType = action.itemType;
      if (
        itemType !== 'gold' &&
        itemType !== 'super' &&
        itemType !== 'spiky' &&
        itemType !== 'shadow' &&
        itemType !== 'empty'
      ) {
        return;
      }

      var rawPts = Number(action.pts);
      var safePts = 0;
      if (itemType === 'gold') {
        safePts = isFinite(rawPts) ? clamp(Math.round(rawPts), PTS_GOLD_BASE, PTS_GOLD_BASE * MAX_MULT) : PTS_GOLD_BASE;
      } else if (itemType === 'super') {
        safePts = isFinite(rawPts) ? clamp(Math.round(rawPts), PTS_SUPER_BASE, PTS_SUPER_BASE * MAX_MULT) : PTS_SUPER_BASE;
      } else if (itemType === 'spiky') {
        safePts = PTS_SPIKY;
      } else if (itemType === 'empty') {
        safePts = PTS_EMPTY_TAP;
      } else {
        safePts = PTS_SHADOW;
      }

      applyPlayerTapOutcome(playerId, itemType, safePts, false, isHost, 0, 0, -1);
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      var k = typeof key === 'string' ? key : (key && key.key ? String(key.key) : '');
      if (k === '1' || k === 'Digit1') {
        handleLaneKey(0);
      } else if (k === '2' || k === 'Digit2') {
        handleLaneKey(1);
      } else if (k === '3' || k === 'Digit3') {
        handleLaneKey(2);
      } else if (k === '4' || k === 'Digit4') {
        handleLaneKey(3);
      }
    }

    function renderBackground(ctx) {
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle vertical arcade grid stripes
      ctx.fillStyle = '#161830';
      for (var gx = 0; gx < LOGICAL_W; gx += 24) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 24) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Drifting pixel dust
      for (var d = 0; d < bgDust.length; d++) {
        var dust = bgDust[d];
        ctx.fillStyle = dust.color;
        ctx.fillRect(Math.floor(dust.x), Math.floor(dust.y), dust.size, dust.size);
      }
    }

    function renderTopBand(ctx, localSt) {
      var streak = localSt ? localSt.streak : 0;
      var caught = localSt ? localSt.caught : 0;
      var mult = getMultiplier(streak);
      var multCol = getMultColor(mult);

      var topBorder = frenzyActive
        ? (Math.floor(animTime * 8) % 2 === 0 ? '#FFE600' : '#00F0FF')
        : (mult >= 3 ? '#FFE600' : (mult === 2 ? '#00FF9D' : '#3C477A'));

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#181B36', topBorder, '#090A16');

      // Multiplier pill badge (left: x:20..68, y:17..41)
      var badgeFill = mult >= 3 ? '#3A310A' : (mult === 2 ? '#0D332B' : '#12152A');
      drawBox(ctx, 20, 17, 48, 24, badgeFill, multCol, null);
      drawText(ctx, 'x' + mult, 44, 29, 13, multCol, 'center', '#0B0C18');

      // Streak pips toward next multiplier (x:74..184, y:17..41)
      var pipLabel = mult >= MAX_MULT ? 'MAX SER\u0130!' : ('SER\u0130 ' + (streak % STREAK_STEP) + '/4');
      drawText(ctx, pipLabel, 75, 24, 8, mult >= MAX_MULT ? '#FFE600' : '#C6CEFA', 'left', '#0B0C18');

      var filledPips = mult >= MAX_MULT ? STREAK_STEP : (streak % STREAK_STEP);
      for (var pip = 0; pip < STREAK_STEP; pip++) {
        var px = 75 + pip * 25;
        var py = 32;
        var isLit = pip < filledPips;
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(px, py, 21, 8);
        ctx.fillStyle = isLit
          ? (mult >= MAX_MULT ? (Math.floor(animTime * 10 + pip) % 2 === 0 ? '#FFE600' : '#00F0FF') : (mult === 2 ? '#00FF9D' : '#FFE600'))
          : '#293059';
        ctx.fillRect(px + 1, py + 1, 19, 6);
      }

      // Right pill: caught lemon count (x:188..341, y:17..41)
      drawBox(ctx, 188, 17, 153, 24, '#12152A', '#3D4880', null);
      drawSpriteGrid(ctx, SPRITE_MINI_LEMON, 195, 23, 2);
      drawText(ctx, 'YAKALANAN:' + caught, 274, 29, 8, '#FFFFFF', 'center', '#0B0C18');

      // Horizontal pixel divider inside top band
      ctx.fillStyle = '#2B335E';
      ctx.fillRect(TOP_X + 8, TOP_Y + 35, TOP_W - 16, 2);

      // Short color-coded legend (y = 58, strictly inside 47..72)
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(24, 55, 6, 6);
      drawText(ctx, 'ALTIN:+10', 34, 58, 8, '#FFE600', 'left', '#0B0C18');

      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(132, 55, 6, 6);
      drawText(ctx, 'S\u00dcPER:+20', 142, 58, 8, '#00F0FF', 'left', '#0B0C18');

      ctx.fillStyle = '#FF3366';
      ctx.fillRect(240, 55, 6, 6);
      drawText(ctx, 'SAHTE:-12', 250, 58, 8, '#FF3366', 'left', '#0B0C18');
    }

    function renderItem(ctx, it) {
      var spriteSize = 12 * ITEM_SPRITE_SCALE; // 48px
      var sx = Math.round(it.x - spriteSize / 2);
      var sy = Math.round(it.y - spriteSize / 2);
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 9 + it.phase);

      // Bukalemun Yem (Disguised Fake): warm shimmering golden tint while above disguiseY
      if (!it.revealed && it.disguiseY > 0 && it.y < it.disguiseY) {
        var shimmer = 0.5 + 0.5 * Math.sin(animTime * 18 + it.phase);
        ctx.fillStyle = 'rgba(255, 224, 30, ' + (0.20 + shimmer * 0.16).toFixed(3) + ')';
        ctx.fillRect(sx - 5, sy - 5, spriteSize + 10, spriteSize + 10);
        drawSpriteGrid(ctx, SPRITE_GOLD, sx, sy, ITEM_SPRITE_SCALE);
        // Subtle warm golden shimmer tint overlay so observant eyes notice the fake-out
        ctx.fillStyle = 'rgba(255, 196, 0, ' + (0.12 + shimmer * 0.16).toFixed(3) + ')';
        ctx.fillRect(sx + 4, sy + 6, spriteSize - 8, spriteSize - 12);
        if (Math.floor(animTime * 11 + it.phase) % 2 === 0) {
          var dsX = sx + spriteSize - 8;
          var dsY = sy + 8;
          ctx.fillStyle = '#FFF3A0';
          ctx.fillRect(dsX - 3, dsY, 7, 2);
          ctx.fillRect(dsX, dsY - 3, 2, 7);
        }
        return;
      }

      if (it.type === 'gold') {
        // Warm golden halo + orbiting white pixel twinkle
        ctx.fillStyle = 'rgba(255, 230, 0, ' + (0.14 + pulse * 0.1).toFixed(3) + ')';
        ctx.fillRect(sx - 4, sy - 4, spriteSize + 8, spriteSize + 8);
        drawSpriteGrid(ctx, SPRITE_GOLD, sx, sy, ITEM_SPRITE_SCALE);
        // Crisp 4-point white star sparkle
        if (Math.floor(animTime * 7 + it.phase) % 2 === 0) {
          var spX = sx + 6;
          var spY = sy + 6;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(spX - 4, spY, 9, 2);
          ctx.fillRect(spX, spY - 4, 2, 9);
        }
      } else if (it.type === 'super') {
        // Electrifying cyan-gold aura + crackle sparks
        ctx.fillStyle = 'rgba(0, 240, 255, ' + (0.18 + pulse * 0.16).toFixed(3) + ')';
        ctx.fillRect(sx - 6, sy - 6, spriteSize + 12, spriteSize + 12);
        ctx.strokeStyle = pulse > 0.5 ? '#00F0FF' : '#FFE600';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 5, sy - 5, spriteSize + 10, spriteSize + 10);

        drawSpriteGrid(ctx, SPRITE_SUPER, sx, sy, ITEM_SPRITE_SCALE);

        // Orbiting electric pixel sparks
        var orbitAng = animTime * 11 + it.phase;
        var ex1 = Math.round(it.x + Math.cos(orbitAng) * 28);
        var ey1 = Math.round(it.y + Math.sin(orbitAng) * 24);
        var ex2 = Math.round(it.x - Math.cos(orbitAng) * 28);
        var ey2 = Math.round(it.y - Math.sin(orbitAng) * 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(ex1 - 2, ey1 - 2, 4, 4);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(ex2 - 2, ey2 - 2, 4, 4);
      } else if (it.type === 'spiky') {
        // Pulsing crimson hazard backing + slight menacing vibration
        var jx = Math.round(Math.sin(animTime * 22 + it.phase) * 1.1);
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (0.16 + pulse * 0.12).toFixed(3) + ')';
        ctx.fillRect(sx - 3 + jx, sy - 3, spriteSize + 6, spriteSize + 6);
        drawSpriteGrid(ctx, SPRITE_SPIKY, sx + jx, sy, ITEM_SPRITE_SCALE);
        if (it.revealFlash > 0) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx - 4 + jx, sy - 4, spriteSize + 8, spriteSize + 8);
        }
      } else {
        // Pale purple ghostly decoy with pale dashed frame + X sprite
        ctx.save();
        ctx.globalAlpha = 0.86;
        ctx.strokeStyle = '#6E5A8A';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(sx - 4, sy - 4, spriteSize + 8, spriteSize + 8);
        ctx.setLineDash([]);
        drawSpriteGrid(ctx, SPRITE_SHADOW, sx, sy, ITEM_SPRITE_SCALE);
        if (it.revealFlash > 0) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx - 5, sy - 5, spriteSize + 10, spriteSize + 10);
        }
        ctx.restore();
      }
    }

    function renderArena(ctx) {
      var arenaBorder = frenzyActive
        ? (Math.floor(animTime * 10) % 2 === 0 ? '#FFE600' : '#00F0FF')
        : (screenFlash > 0 && screenFlashColor === '#FF3366' ? '#FF3366' : '#3C477A');

      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#101326', arenaBorder, '#070812');

      ctx.save();
      ctx.beginPath();
      ctx.rect(CLIP_X, CLIP_Y, CLIP_W, CLIP_H);
      ctx.clip();

      // Render 4 vertical rain chutes
      var rainScroll = (animTime * (frenzyActive ? 230 : 135)) % 36;
      for (var lane = 0; lane < 4; lane++) {
        var cx = CHUTE_CENTERS[lane];
        var lx = Math.round(cx - CHUTE_W / 2);

        // Chute lane surface
        ctx.fillStyle = lane % 2 === 0 ? '#141831' : '#161A36';
        ctx.fillRect(lx, CLIP_Y, CHUTE_W, CLIP_H);

        // Chute side rails
        ctx.fillStyle = '#252C54';
        ctx.fillRect(lx, CLIP_Y, 2, CLIP_H);
        ctx.fillRect(lx + CHUTE_W - 2, CLIP_Y, 2, CLIP_H);

        // Scrolling rain guide ticks down center of chute
        ctx.fillStyle = frenzyActive ? 'rgba(255, 230, 0, 0.14)' : 'rgba(130, 148, 220, 0.10)';
        for (var ry = CLIP_Y - 36 + rainScroll; ry < CLIP_Y + CLIP_H; ry += 36) {
          ctx.fillRect(cx - 1, Math.floor(ry), 2, 14);
        }

        // Lane tap/hit flash overlay
        if (chuteFlash[lane] > 0) {
          ctx.save();
          ctx.globalAlpha = clamp(chuteFlash[lane] * 0.65, 0, 0.25);
          ctx.fillStyle = chuteFlashColor[lane];
          ctx.fillRect(lx + 2, CLIP_Y, CHUTE_W - 4, CLIP_H);
          ctx.restore();
        }

        // Top dispenser nozzle
        ctx.fillStyle = '#22284D';
        ctx.fillRect(lx + 6, CLIP_Y, CHUTE_W - 12, 11);
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(lx + 10, CLIP_Y + 8, CHUTE_W - 20, 3);
        ctx.fillStyle = nozzleFlash[lane] > 0 ? nozzleColor[lane] : '#3A467A';
        ctx.fillRect(cx - 10, CLIP_Y + 3, 20, 4);

        // Bottom subtle keycap badge [1]..[4]
        ctx.fillStyle = 'rgba(13, 16, 34, 0.85)';
        ctx.fillRect(cx - 13, CLIP_Y + CLIP_H - 22, 26, 18);
        ctx.strokeStyle = chuteFlash[lane] > 0 ? chuteFlashColor[lane] : '#303968';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 13, CLIP_Y + CLIP_H - 22, 26, 18);
        drawText(ctx, String(lane + 1), cx, CLIP_Y + CLIP_H - 13, 9, '#8D99D1', 'center', '#0B0C18');
      }

      // Empty-tap penalty ripples
      for (var tr = 0; tr < tapRipples.length; tr++) {
        var rp = tapRipples[tr];
        var tProg = 1 - rp.life / rp.maxLife;
        var rad = 6 + tProg * 16;
        ctx.save();
        ctx.globalAlpha = (1 - tProg) * 0.65;
        ctx.strokeStyle = '#FF6B4A';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(rp.x - rad), Math.round(rp.y - rad), Math.round(rad * 2), Math.round(rad * 2));
        ctx.restore();
      }

      // Render all falling items
      for (var i = 0; i < items.length; i++) {
        renderItem(ctx, items[i]);
      }

      // Shockwave rings inside arena
      for (var r = 0; r < shockRings.length; r++) {
        var ring = shockRings[r];
        var alpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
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

      // Local hit sparks inside arena
      for (var s = 0; s < sparks.length; s++) {
        var pt = sparks[s];
        var pAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.restore();
      }

      // Streak-lost subtle notice near bottom of the lane where lemon escaped
      if (missStreakTimer > 0) {
        var mAlpha = clamp(missStreakTimer / 0.85, 0, 1);
        var mx = clamp(CHUTE_CENTERS[missStreakLane], ARENA_X + 58, ARENA_X + ARENA_W - 58);
        ctx.save();
        ctx.globalAlpha = mAlpha;
        drawText(ctx, 'SER\u0130 x1', mx, CLIP_Y + CLIP_H - 36, 9, '#FF9933', 'center', '#0B0C18');
        ctx.restore();
      }

      // Multiplier tier-up micro banner (placed at y = 132 if frenzy active, else y = 107)
      if (multLevelFlash > 0 && multLevelText) {
        var mlY = frenzyActive ? 132 : 107;
        var mlAlpha = clamp(multLevelFlash * 1.4, 0, 1);
        ctx.save();
        ctx.globalAlpha = mlAlpha;
        drawBox(ctx, 118, mlY - 11, 124, 22, 'rgba(18, 22, 46, 0.92)', '#00FF9D', null);
        drawText(ctx, multLevelText, 180, mlY, 10, '#00FF9D', 'center', '#0B0C18');
        ctx.restore();
      }

      // Final 10s "LIMON YAGMURU!" banner at top of arena (y:95..119, center y=107)
      if (frenzyActive && currentTimeLeft > 0) {
        var pulseCol = Math.floor(animTime * 9) % 2 === 0 ? '#FFE600' : '#00F0FF';
        ctx.save();
        ctx.fillStyle = 'rgba(14, 17, 38, 0.84)';
        ctx.fillRect(72, 95, 216, 24);
        ctx.strokeStyle = pulseCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(72, 95, 216, 24);
        drawText(ctx, 'L\u0130MON YA\u011eMURU!', 180, 107, 10, pulseCol, 'center', '#0B0C18');
        ctx.restore();
      }

      ctx.restore();
    }

    function renderBottomCards(ctx) {
      var count = Math.min(4, players.length);
      if (count <= 0) return;

      // Find current leader score for crown badge
      var topScore = 0;
      for (var t = 0; t < count; t++) {
        var ts = ensureState(players[t].id);
        if (ts && ts.score > topScore) {
          topScore = ts.score;
        }
      }

      var totalW = count * CARD_W + (count - 1) * CARD_GAP;
      var startX = Math.floor((LOGICAL_W - totalW) / 2);

      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;

        var cx = startX + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var isLocal = pl.id === localId;
        var pCol = getPlayerColor(pl, i);
        var mult = getMultiplier(st.streak);
        var multCol = getMultColor(mult);

        var borderCol = isLocal
          ? '#FFE600'
          : (st.scoreFlash > 0 ? st.scoreFlashColor : '#343F70');
        var fillCol = isLocal ? '#1D2142' : '#161933';

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, '#080914');

        // Top player color accent stripe
        ctx.fillStyle = pCol;
        ctx.fillRect(cx + 3, cy + 3, CARD_W - 6, 3);

        // Avatar (strictly p.avatarId) cleanly separated below leader crown
        var avatarId = typeof pl.avatarId === 'number' ? pl.avatarId : i;
        var avX = cx + 8;
        var avY = cy + 17;
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(avX - 1, avY - 1, 28, 28);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, avatarId, avX, avY, 26);
        }

        // Leader mini crown cleanly above avatar without touching corners
        if (topScore > 0 && st.score === topScore) {
          drawSpriteGrid(ctx, SPRITE_CROWN, avX + 5, cy + 7, 1.25);
        }

        // Streak multiplier badge (x1..x3) right of avatar
        var mbX = cx + 43;
        var mbY = cy + 11;
        ctx.fillStyle = '#0E1124';
        ctx.fillRect(mbX, mbY, 31, 16);
        ctx.strokeStyle = multCol;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mbX, mbY, 31, 16);
        drawText(ctx, 'x' + mult, mbX + 15.5, mbY + 8, 8, multCol, 'center', '#0B0C18');

        // Catch pulse indicator dot (yakalama nabiz noktasi) below streak badge
        var dotCx = cx + 58;
        var dotCy = cy + 36;
        var isPulsing = st.pulseTimer > 0;
        if (isPulsing) {
          var pRatio = st.pulseTimer / 0.55;
          var ringHalf = Math.round(5 + (1 - pRatio) * 6);
          ctx.save();
          ctx.globalAlpha = clamp(pRatio, 0, 1);
          ctx.strokeStyle = st.pulseColor;
          ctx.lineWidth = 2;
          ctx.strokeRect(dotCx - ringHalf, dotCy - ringHalf, ringHalf * 2, ringHalf * 2);
          ctx.restore();
        }
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(dotCx - 5, dotCy - 5, 10, 10);
        ctx.fillStyle = isPulsing ? st.pulseColor : '#2C3563';
        ctx.fillRect(dotCx - 3, dotCy - 3, 6, 6);

        // Player name (at least 7 chars, center y = cy + 55 = 569)
        var shortName = truncateName(pl.name, 7);
        drawText(
          ctx,
          shortName,
          cx + Math.floor(CARD_W / 2),
          cy + 55,
          8,
          isLocal ? '#FFE600' : '#E5ECFF',
          'center',
          '#0B0C18'
        );

        // Mini 4-segment streak progress bar (y = cy + 66..70)
        var barSegs = mult >= MAX_MULT ? STREAK_STEP : (st.streak % STREAK_STEP);
        for (var seg = 0; seg < STREAK_STEP; seg++) {
          var sx = cx + 8 + seg * 17;
          ctx.fillStyle = seg < barSegs ? multCol : '#252C52';
          ctx.fillRect(sx, cy + 66, 14, 4);
        }

        // Live score box (y = cy + 77..103, text center y = cy + 90 = 604)
        var scBoxX = cx + 6;
        var scBoxY = cy + 77;
        var scBoxW = CARD_W - 12;
        var scBoxH = 26;
        ctx.fillStyle = '#0E1122';
        ctx.fillRect(scBoxX, scBoxY, scBoxW, scBoxH);
        ctx.strokeStyle = st.scoreFlash > 0 ? st.scoreFlashColor : '#29325C';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(scBoxX, scBoxY, scBoxW, scBoxH);

        var scoreColor = st.scoreFlash > 0 ? st.scoreFlashColor : '#FFFFFF';
        drawText(
          ctx,
          String(Math.round(st.displayScore)),
          cx + Math.floor(CARD_W / 2),
          scBoxY + 13,
          12,
          scoreColor,
          'center',
          '#0B0C18'
        );
      }
    }

    function render(ctx) {
      if (destroyed) return;
      var localSt = ensureState(localId);

      renderBackground(ctx);
      renderTopBand(ctx, localSt);
      renderArena(ctx);
      renderBottomCards(ctx);

      // Screen flash overlay (red on spiky fake, subtle purple on shadow, gold on frenzy start)
      if (screenFlash > 0) {
        var alpha = clamp(screenFlash * 0.32, 0, 0.28);
        if (screenFlashColor === '#FF3366') {
          ctx.fillStyle = 'rgba(255, 51, 102, ' + alpha.toFixed(3) + ')';
        } else if (screenFlashColor === '#6E5A8A') {
          ctx.fillStyle = 'rgba(130, 96, 178, ' + (alpha * 0.85).toFixed(3) + ')';
        } else {
          ctx.fillStyle = 'rgba(255, 230, 0, ' + (alpha * 0.7).toFixed(3) + ')';
        }
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
    }

    function destroy() {
      destroyed = true;
      items = [];
      shockRings = [];
      sparks = [];
      tapRipples = [];
      for (var k in states) {
        if (Object.prototype.hasOwnProperty.call(states, k) && states[k]) {
          states[k].botQueue = [];
        }
      }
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
