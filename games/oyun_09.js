/* Lemon Interactive - Social Box
 * Mini Game 09: Renk Ay\u0131r\u0131c\u0131 (H\u0131z)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'renk-ayirici';
  var GAME_NUMBER = '09';
  var GAME_TITLE = 'Renk Ay\u0131r\u0131c\u0131';
  var GAME_GENRE = 'H\u0131z';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = 'D\u00fc\u015fen kaps\u00fcl\u00fc do\u011fru renk haznesine h\u0131zla g\u00f6nder!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var QUEUE_SIZE = 5;
  var COMBO_THRESHOLD = 5;
  var JAM_DURATION = 0.32;
  var JOKER_TIME_LEFT = 25;
  var JOKER_CHANCE = 0.14;

  // Layout geometry strictly inside x:[10..350], y:[8..630]
  var TOP_BAND = { x: 12, y: 10, w: 336, h: 64 };
  var CONVEYOR_BOX = { x: 12, y: 84, w: 336, h: 284 };
  var CHUTE = { x: 122, y: 92, w: 116, h: 268, cx: 180 };
  var ACTIVE_RING_Y = 310;
  var LEFT_BIN = { x: 20, y: 184, w: 92, h: 156, cx: 66, cy: 256 };
  var RIGHT_BIN = { x: 248, y: 184, w: 92, h: 156, cx: 294, cy: 256 };
  var LEFT_BTN = { x: 18, y: 380, w: 154, h: 122, cx: 95, cy: 441 };
  var RIGHT_BTN = { x: 188, y: 380, w: 154, h: 122, cx: 265, cy: 441 };

  // Bot AI config (exact required timings & error rates)
  var BOT_DIFF_CONFIG = {
    easy: { minMs: 520, maxMs: 820, errRate: 0.15 },
    normal: { minMs: 340, maxMs: 560, errRate: 0.08 },
    hard: { minMs: 235, maxMs: 390, errRate: 0.03 }
  };

  // Queue slot visual Y coordinates (index 0 = bottom active, index 4 = top incoming)
  var QUEUE_SLOT_Y = [310, 255, 206, 162, 122];
  var QUEUE_SLOT_SCALE = [1.0, 0.84, 0.72, 0.62, 0.54];

  // Crisp 12x12 pixel sprites
  var SPRITE_CAPSULE_CYAN = {
    palette: {
      K: '#090A14',
      C: '#00F0FF',
      H: '#C4FFFF',
      D: '#008C9E',
      W: '#FFFFFF'
    },
    rows: [
      '....KKKK....',
      '..KKCCCCKK..',
      '.KCHWCCCCDK.',
      '.KCCKKKKCDK.',
      'KCCCKHHKCCDK',
      'KCCKHWWHKCDK',
      'KCCKHHHHKCDK',
      'KCCCKHHKCCDK',
      '.KCDKKKKDDK.',
      '.KCDDDDDDDK.',
      '..KKDDDDKK..',
      '....KKKK....'
    ]
  };

  var SPRITE_CAPSULE_PINK = {
    palette: {
      K: '#090A14',
      P: '#FF3366',
      H: '#FFC2D1',
      D: '#A81239',
      W: '#FFFFFF'
    },
    rows: [
      '....KKKK....',
      '..KKPPPPKK..',
      '.KPHWPPPPDK.',
      '.KPPPKKPPDK.',
      'KPPPKHHKPPDK',
      'KPPKHWWHKPDK',
      'KPKHHHHHHKDK',
      'KPPPKHHKPPDK',
      '.KPDKDDKDDK.',
      '.KPDDKKDDDK.',
      '..KKDDDDKK..',
      '....KKKK....'
    ]
  };

  var SPRITE_GOLDEN_LEMON = {
    palette: {
      K: '#090A14',
      Y: '#FFE600',
      H: '#FFF9B8',
      S: '#CC8E00',
      G: '#00FF9D',
      D: '#009E60',
      W: '#FFFFFF'
    },
    rows: [
      '.....KKGGK..',
      '....KGGDGK..',
      '..KKKYYYYKK.',
      '.KYYHHWWYYSK',
      'KYHWYYYYYYYK',
      'KYYYKYYKYYYK',
      'KYYKYWWYKYYK',
      'KYYKYYYYKYYK',
      'KYYYYKKYYYYK',
      '.KYYSSSSSSK.',
      '..KKSSSSKK..',
      '....KKKK....'
    ]
  };

  // Safe drawing helpers using window.LemonBox with crisp Canvas fallback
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
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(ix, iy, iw, ih);
    if (border) {
      ctx.fillStyle = border;
      ctx.fillRect(ix, iy, iw, 2);
      ctx.fillRect(ix, iy + ih - 2, iw, 2);
      ctx.fillRect(ix, iy, 2, ih);
      ctx.fillRect(ix + iw - 2, iy, 2, ih);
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
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round(size * 0.22));
      ctx.strokeStyle = outlineColor;
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawSprite12(ctx, sprite, cx, cy, size, scale) {
    var s = scale || 1;
    var px = Math.max(1, Math.round((size * s) / 12));
    var total = px * 12;
    var ox = Math.round(cx - total / 2);
    var oy = Math.round(cy - total / 2);
    var rows = sprite.rows;
    var pal = sprite.palette;
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * px, oy + r * px, px, px);
      }
    }
  }

  function drawDiamondIcon(ctx, cx, cy, radius, color, innerColor) {
    var r = Math.round(radius);
    var ix = Math.round(cx);
    var iy = Math.round(cy);
    ctx.fillStyle = '#090A14';
    ctx.fillRect(ix - r - 2, iy - 3, (r + 2) * 2, 6);
    for (var d = -r; d <= r; d++) {
      var half = r - Math.abs(d);
      if (half <= 0) continue;
      ctx.fillStyle = '#090A14';
      ctx.fillRect(ix - half - 2, iy + d - 1, (half + 2) * 2, 3);
    }
    for (var row = -r + 1; row <= r - 1; row++) {
      var hw = r - Math.abs(row);
      ctx.fillStyle = color;
      ctx.fillRect(ix - hw, iy + row, hw * 2, 1);
    }
    if (innerColor) {
      var ir = Math.max(2, Math.floor(r * 0.42));
      for (var j = -ir; j <= ir; j++) {
        var ihw = ir - Math.abs(j);
        if (ihw <= 0) continue;
        ctx.fillStyle = innerColor;
        ctx.fillRect(ix - ihw, iy + j - 2, ihw * 2, 1);
      }
    }
  }

  function drawStarIcon(ctx, cx, cy, outerR, color, innerColor) {
    var ix = Math.round(cx);
    var iy = Math.round(cy);
    var r = Math.round(outerR);
    ctx.save();
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + (i * Math.PI) / 5;
      var rad = i % 2 === 0 ? r : r * 0.45;
      var px = ix + Math.cos(ang) * rad;
      var py = iy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#090A14';
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
    if (innerColor) {
      ctx.fillStyle = innerColor;
      ctx.fillRect(ix - 2, iy - 3, 4, 4);
    }
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hashString(str) {
    var h = 2166136261;
    var s = String(str || '0');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedNum) {
    var a = (seedNum >>> 0) || 123456789;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shortenName(name, maxLen) {
    var s = String(name || 'OYUNCU').trim();
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen - 1) + '.';
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;
    var baseSeed = hashString(api.seed || 'lemon-09');

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Visual effects state
    var beltOffset = 0;
    var redFlash = 0;
    var goldFlash = 0;
    var cyanFlash = 0;
    var pinkFlash = 0;
    var jamShake = 0;
    var leftBinPulse = 0;
    var rightBinPulse = 0;
    var leftBtnAnim = 0;
    var rightBtnAnim = 0;
    var queueShiftAnim = 0;
    var jokerAnnounced = false;
    var jokerBannerTimer = 0;
    var activeHitFlash = 0;
    var activeHitColor = '#FFE600';

    // Flying capsules & bot bin sparks
    var flyingCapsules = [];
    var binSparks = [];

    // Per-player state dictionary (independent deterministic queue per player)
    var pStates = {};

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function nextCapsuleType(st, timeLeftVal) {
      var r = st.rng();
      var allowJoker = timeLeftVal <= JOKER_TIME_LEFT;
      if (allowJoker && r < JOKER_CHANCE) {
        return 'golden';
      }
      return st.rng() < 0.5 ? 'cyan' : 'pink';
    }

    function createPlayerState(player) {
      var pid = player.id;
      var pRng = makeRng(baseSeed ^ hashString(pid) ^ 0x9e3779b9);
      var diff = BOT_DIFF_CONFIG[player.difficulty] || BOT_DIFF_CONFIG.normal;
      var st = {
        id: pid,
        color: player.color || '#FFE600',
        isBot: Boolean(player.isBot),
        difficulty: player.difficulty || 'normal',
        rng: pRng,
        queue: [],
        sorted: 0,
        streak: 0,
        bestStreak: 0,
        scoreLocal: typeof player.score === 'number' ? player.score : 0,
        jamTimer: 0,
        flashTimer: 0,
        flashColor: '#00FF9D',
        lastDelta: 0,
        botTimer: (diff.minMs + pRng() * (diff.maxMs - diff.minMs)) / 1000,
        x2Active: false
      };
      // Fill initial 5-capsule queue (no joker in opening queue)
      for (var i = 0; i < QUEUE_SIZE; i++) {
        st.queue.push(nextCapsuleType(st, duration));
      }
      return st;
    }

    function ensureState(pid) {
      if (!pStates[pid]) {
        var pl = findPlayer(pid) || {
          id: pid,
          color: '#FFE600',
          isBot: false,
          difficulty: 'normal',
          score: 0
        };
        pStates[pid] = createPlayerState(pl);
      }
      return pStates[pid];
    }

    // Initialize states for all players in the room
    for (var pi = 0; pi < players.length; pi++) {
      ensureState(players[pi].id);
    }
    if (localId) ensureState(localId);

    function getDisplayScore(pid) {
      var pl = findPlayer(pid);
      if (pl && typeof pl.score === 'number') return pl.score;
      var st = pStates[pid];
      return st ? st.scoreLocal : 0;
    }

    function spawnFlyingCapsule(capType, dir, isCorrect) {
      var startX = CHUTE.cx;
      var startY = ACTIVE_RING_Y;
      var targetX = dir === 'left' ? LEFT_BIN.cx : RIGHT_BIN.cx;
      var targetY = dir === 'left' ? LEFT_BIN.cy - 8 : RIGHT_BIN.cy - 8;
      if (!isCorrect) {
        targetX = dir === 'left' ? LEFT_BIN.x + LEFT_BIN.w - 4 : RIGHT_BIN.x + 4;
        targetY = ACTIVE_RING_Y - 12;
      }
      flyingCapsules.push({
        type: capType,
        dir: dir,
        correct: isCorrect,
        startX: startX,
        startY: startY,
        targetX: targetX,
        targetY: targetY,
        t: 0,
        dur: isCorrect ? 0.22 : 0.26
      });
      if (flyingCapsules.length > 8) {
        flyingCapsules.shift();
      }
    }

    function spawnBinSpark(dir, color, isCorrect) {
      var bx = dir === 'left' ? LEFT_BIN.x + 14 : RIGHT_BIN.x + RIGHT_BIN.w - 14;
      var by = dir === 'left' ? LEFT_BIN.y + 18 : RIGHT_BIN.y + 18;
      binSparks.push({
        x: bx,
        y: by,
        color: isCorrect ? color : '#FF3366',
        life: 0.42,
        maxLife: 0.42
      });
      if (binSparks.length > 10) binSparks.shift();
    }

    function resolveSort(playerId, dir, isLocalAction, isBotAction) {
      if (dir !== 'left' && dir !== 'right') return;
      var st = ensureState(playerId);
      if (st.jamTimer > 0) return;

      var cap = st.queue[0];
      if (!cap) return;

      var isJoker = cap === 'golden';
      var expectedDir = cap === 'cyan' ? 'left' : 'right';
      var isCorrect = isJoker || dir === expectedDir;

      // Consume bottom capsule and push a fresh one at top
      st.queue.shift();
      st.queue.push(nextCapsuleType(st, currentTimeLeft));

      var delta = 0;
      if (isCorrect) {
        var multActive = st.streak >= COMBO_THRESHOLD;
        var basePts = isJoker ? 20 : 10;
        delta = multActive ? basePts * 2 : basePts;
        st.sorted += 1;
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.x2Active = st.streak >= COMBO_THRESHOLD;
        st.lastDelta = delta;
        st.flashTimer = 0.38;
        st.flashColor = isJoker ? '#FFE600' : (st.x2Active ? '#00FF9D' : '#00F0FF');
        st.scoreLocal += delta;

        if (isHost || isLocalAction) {
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, delta);
          }
        }

        if (isLocalAction) {
          queueShiftAnim = 1.0;
          activeHitFlash = 0.25;
          activeHitColor = isJoker ? '#FFE600' : (dir === 'left' ? '#00F0FF' : '#FF3366');
          if (dir === 'left') {
            leftBinPulse = 1.0;
            leftBtnAnim = 1.0;
            if (!isJoker) cyanFlash = 0.22;
          } else {
            rightBinPulse = 1.0;
            rightBtnAnim = 1.0;
            if (!isJoker) pinkFlash = 0.22;
          }
          if (isJoker) goldFlash = 0.38;

          spawnFlyingCapsule(cap, dir, true);

          var hitX = dir === 'left' ? LEFT_BIN.cx : RIGHT_BIN.cx;
          var hitY = dir === 'left' ? LEFT_BIN.cy : RIGHT_BIN.cy;
          if (api.burst) {
            api.burst(hitX, hitY, isJoker ? '#FFE600' : (dir === 'left' ? '#00F0FF' : '#FF3366'), isJoker ? 18 : 11);
          }
          if (api.popup) {
            var pTxt = isJoker ? ('+' + delta + ' JOKER!') : ('+' + delta + (multActive ? ' x2' : ''));
            api.popup(hitX, hitY - 26, pTxt, isJoker ? '#FFE600' : (multActive ? '#00FF9D' : '#FFFFFF'));
          }
          if (api.sfx) {
            if (isJoker || st.streak === COMBO_THRESHOLD) {
              if (api.sfx.combo) api.sfx.combo(st.streak);
            } else if (api.sfx.good) {
              api.sfx.good();
            }
          }
          if (api.shake && isJoker) api.shake(5);
        } else {
          spawnBinSpark(dir, st.color, true);
          if (isBotAction && api.burst) {
            var sx = dir === 'left' ? LEFT_BIN.x + 14 : RIGHT_BIN.x + RIGHT_BIN.w - 14;
            api.burst(sx, LEFT_BIN.y + 18, st.color, 4);
          }
        }
      } else {
        // Wrong bin: -10, reset streak, 0.32s jam / red flash / shake
        delta = -10;
        st.streak = 0;
        st.x2Active = false;
        st.jamTimer = JAM_DURATION;
        st.lastDelta = delta;
        st.flashTimer = 0.45;
        st.flashColor = '#FF3366';
        st.scoreLocal += delta;

        if (isHost || isLocalAction) {
          if (typeof api.addScore === 'function') {
            api.addScore(playerId, delta);
          }
        }

        if (isLocalAction) {
          queueShiftAnim = 1.0;
          redFlash = 0.55;
          jamShake = JAM_DURATION;
          activeHitFlash = 0.32;
          activeHitColor = '#FF3366';
          if (dir === 'left') {
            leftBtnAnim = 1.0;
            leftBinPulse = -0.8;
          } else {
            rightBtnAnim = 1.0;
            rightBinPulse = -0.8;
          }
          spawnFlyingCapsule(cap, dir, false);
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.shake) api.shake(10);
          if (api.burst) api.burst(CHUTE.cx, ACTIVE_RING_Y, '#FF3366', 14);
          if (api.popup) api.popup(CHUTE.cx, ACTIVE_RING_Y - 28, '-10 HATA!', '#FF3366');
        } else {
          spawnBinSpark(dir, '#FF3366', false);
        }
      }
    }

    function triggerLocalSort(dir) {
      if (destroyed || !started || !localId) return;
      var localSt = ensureState(localId);
      if (localSt.jamTimer > 0) {
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        return;
      }
      resolveSort(localId, dir, true, false);
      if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'sort', dir: dir });
      }
    }

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      if (api.sfx && api.sfx.start) api.sfx.start();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var step = Math.min(dt, 0.05);
      animTime += step;

      if (!started) {
        beltOffset = (beltOffset + step * 36) % 24;
        return;
      }

      elapsed += step;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Announce Golden Lemon Joker activation after 15 seconds (timeLeft <= 25)
      if (!jokerAnnounced && currentTimeLeft <= JOKER_TIME_LEFT) {
        jokerAnnounced = true;
        jokerBannerTimer = 2.4;
        if (api.popup) {
          api.popup(180, 152, 'ALTIN L\u0130MON A\u00c7ILDI!', '#FFE600');
        }
        if (api.sfx && api.sfx.combo) api.sfx.combo(6);
      }

      // Conveyor belt speed increases slightly after joker opens
      var beltSpeed = currentTimeLeft <= JOKER_TIME_LEFT ? 68 : 48;
      var localSt = ensureState(localId);
      if (localSt.jamTimer <= 0) {
        beltOffset = (beltOffset + step * beltSpeed) % 24;
      }

      // Decay visual timers
      if (redFlash > 0) redFlash = Math.max(0, redFlash - step * 1.9);
      if (goldFlash > 0) goldFlash = Math.max(0, goldFlash - step * 1.5);
      if (cyanFlash > 0) cyanFlash = Math.max(0, cyanFlash - step * 2.2);
      if (pinkFlash > 0) pinkFlash = Math.max(0, pinkFlash - step * 2.2);
      if (jamShake > 0) jamShake = Math.max(0, jamShake - step);
      if (activeHitFlash > 0) activeHitFlash = Math.max(0, activeHitFlash - step * 1.8);
      if (jokerBannerTimer > 0) jokerBannerTimer = Math.max(0, jokerBannerTimer - step);
      if (leftBinPulse > 0) leftBinPulse = Math.max(0, leftBinPulse - step * 4.2);
      else if (leftBinPulse < 0) leftBinPulse = Math.min(0, leftBinPulse + step * 4.2);
      if (rightBinPulse > 0) rightBinPulse = Math.max(0, rightBinPulse - step * 4.2);
      else if (rightBinPulse < 0) rightBinPulse = Math.min(0, rightBinPulse + step * 4.2);
      if (leftBtnAnim > 0) leftBtnAnim = Math.max(0, leftBtnAnim - step * 6.5);
      if (rightBtnAnim > 0) rightBtnAnim = Math.max(0, rightBtnAnim - step * 6.5);
      if (queueShiftAnim > 0) queueShiftAnim = Math.max(0, queueShiftAnim - step * 7.5);

      // Update flying capsules
      for (var fi = flyingCapsules.length - 1; fi >= 0; fi--) {
        var fc = flyingCapsules[fi];
        fc.t += step;
        if (fc.t >= fc.dur) {
          flyingCapsules.splice(fi, 1);
        }
      }

      // Update bot bin sparks
      for (var bi = binSparks.length - 1; bi >= 0; bi--) {
        binSparks[bi].life -= step;
        if (binSparks[bi].life <= 0) {
          binSparks.splice(bi, 1);
        }
      }

      // Update per-player jam, flash & Bot AI timers
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (st.jamTimer > 0) {
          st.jamTimer = Math.max(0, st.jamTimer - step);
        }
        if (st.flashTimer > 0) {
          st.flashTimer = Math.max(0, st.flashTimer - step);
        }

        // Bot AI runs authoritatively on Host (single-player is always Host)
        if (isHost && pl.isBot) {
          if (st.jamTimer > 0) continue;
          st.botTimer -= step;
          if (st.botTimer <= 0) {
            var diff = BOT_DIFF_CONFIG[pl.difficulty] || BOT_DIFF_CONFIG.normal;
            var cap = st.queue[0];
            var botDir = 'left';
            if (cap === 'golden') {
              botDir = st.rng() < 0.5 ? 'left' : 'right';
            } else {
              var rightDir = cap === 'cyan' ? 'left' : 'right';
              var makeErr = st.rng() < diff.errRate;
              botDir = makeErr ? (rightDir === 'left' ? 'right' : 'left') : rightDir;
            }
            resolveSort(pl.id, botDir, false, true);
            st.botTimer = (diff.minMs + st.rng() * (diff.maxMs - diff.minMs)) / 1000;
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started) return;
      var pid = playerId || localId;
      if (pid !== localId) return;

      // Primary thumb buttons (y:374..508) with generous horizontal split
      if (y >= 372 && y <= 510) {
        if (x < 180) {
          triggerLocalSort('left');
        } else {
          triggerLocalSort('right');
        }
        return;
      }

      // Bonus direct tap on left/right pixel bins inside conveyor area
      if (y >= 178 && y <= 350) {
        if (x >= 12 && x <= 122) {
          triggerLocalSort('left');
        } else if (x >= 238 && x <= 348) {
          triggerLocalSort('right');
        }
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;
      if (playerId === localId) return;
      if (action.type === 'sort' && (action.dir === 'left' || action.dir === 'right')) {
        resolveSort(playerId, action.dir, false, false);
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started) return;
      var k = String(key || '').toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        triggerLocalSort('left');
      } else if (k === 'arrowright' || k === 'd') {
        triggerLocalSort('right');
      }
    }

    // --- RENDERING ---

    function renderBackground(ctx) {
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle arcade pixel grid
      ctx.fillStyle = '#181B33';
      for (var gx = 0; gx < LOGICAL_W; gx += 24) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 24) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Side neon ambient rails
      var railColor = currentTimeLeft <= JOKER_TIME_LEFT ? '#FFE600' : '#252B54';
      var pulseAlpha = currentTimeLeft <= JOKER_TIME_LEFT ? (0.14 + 0.08 * Math.sin(animTime * 8)) : 0.35;
      ctx.save();
      ctx.globalAlpha = pulseAlpha;
      ctx.fillStyle = railColor;
      ctx.fillRect(2, 84, 4, 284);
      ctx.fillRect(LOGICAL_W - 6, 84, 4, 284);
      ctx.restore();
    }

    function renderTopBand(ctx) {
      var st = ensureState(localId);
      var x2On = st.streak >= COMBO_THRESHOLD;

      // Subtle backdrop strip matching y:10..74
      drawBox(ctx, TOP_BAND.x, TOP_BAND.y, TOP_BAND.w, TOP_BAND.h, '#15182F', '#2E3666', '#090A14');

      // Left Card: Sorted Capsules Count
      drawBox(ctx, 18, 16, 98, 52, '#1B1E38', '#00F0FF', '#090A14');
      drawText(ctx, 'AYIKLANAN', 67, 29, 8.5, '#9AA6D1', 'center', '#090A14');
      drawText(ctx, String(st.sorted), 67, 50, 21, '#FFFFFF', 'center', '#090A14');

      // Center Card: Streak Counter & x2 Bonus status
      var streakBorder = x2On
        ? (Math.floor(animTime * 12) % 2 === 0 ? '#FFE600' : '#00FF9D')
        : '#3E4782';
      var streakFill = x2On ? '#2A2710' : '#1B1E38';
      drawBox(ctx, 122, 16, 116, 52, streakFill, streakBorder, '#090A14');
      if (x2On) {
        drawText(ctx, '\u26a1 x2 BONUS', 180, 30, 10, '#FFE600', 'center', '#090A14');
        drawText(ctx, st.streak + ' SER\u0130', 180, 48, 14, '#00FF9D', 'center', '#090A14');
      } else {
        drawText(ctx, 'SER\u0130 (' + st.streak + '/' + COMBO_THRESHOLD + ')', 180, 29, 9, '#9AA6D1', 'center', '#090A14');
        // 5-pip progress bar toward x2 BONUS
        for (var p = 0; p < COMBO_THRESHOLD; p++) {
          var px = 135 + p * 18;
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(px, 41, 14, 10);
          ctx.fillStyle = p < st.streak ? '#FFE600' : '#2C335E';
          ctx.fillRect(px + 2, 43, 10, 6);
        }
        drawText(ctx, '5 SER\u0130 = x2', 180, 60, 7.5, '#7884B8', 'center', '#090A14');
      }

      // Right Card: Golden Lemon Joker status / Mode
      var jokerReady = currentTimeLeft <= JOKER_TIME_LEFT;
      var rightBorder = jokerReady ? '#FFE600' : '#FF3366';
      var rightFill = jokerReady ? '#2B2410' : '#1B1E38';
      drawBox(ctx, 244, 16, 98, 52, rightFill, rightBorder, '#090A14');
      if (jokerReady) {
        drawText(ctx, 'JOKER AKT\u0130F', 293, 29, 8.5, '#FFE600', 'center', '#090A14');
        drawText(ctx, x2On ? '+40' : '+20', 293, 49, 18, '#00FF9D', 'center', '#090A14');
      } else {
        var waitSec = Math.max(1, Math.ceil(currentTimeLeft - JOKER_TIME_LEFT));
        drawText(ctx, 'ALTIN L\u0130MON', 293, 29, 8, '#9AA6D1', 'center', '#090A14');
        drawText(ctx, waitSec + 'sn', 293, 49, 18, '#FF3366', 'center', '#090A14');
      }
    }

    function renderCapsuleSprite(ctx, type, cx, cy, size, scale) {
      if (type === 'cyan') {
        drawSprite12(ctx, SPRITE_CAPSULE_CYAN, cx, cy, size, scale);
      } else if (type === 'pink') {
        drawSprite12(ctx, SPRITE_CAPSULE_PINK, cx, cy, size, scale);
      } else {
        // Golden Lemon Joker with subtle pulsing aura square
        var auraSize = Math.round(size * (scale || 1) * 1.12);
        ctx.fillStyle = Math.floor(animTime * 14) % 2 === 0
          ? 'rgba(255, 230, 0, 0.28)'
          : 'rgba(0, 255, 157, 0.26)';
        ctx.fillRect(
          Math.round(cx - auraSize / 2),
          Math.round(cy - auraSize / 2),
          auraSize,
          auraSize
        );
        drawSprite12(ctx, SPRITE_GOLDEN_LEMON, cx, cy, size, scale);
      }
    }

    function renderSideBin(ctx, bin, isLeft, pulse) {
      var accent = isLeft ? '#00F0FF' : '#FF3366';
      var darkFill = isLeft ? '#0B2A38' : '#3B1020';
      var brightFill = isLeft ? '#114A61' : '#5E1833';
      var errFill = '#5C1124';

      var scaleBoost = 0;
      var borderCol = accent;
      var fillCol = darkFill;
      if (pulse > 0) {
        scaleBoost = Math.round(pulse * 4);
        fillCol = brightFill;
        borderCol = '#FFFFFF';
      } else if (pulse < 0) {
        fillCol = errFill;
        borderCol = '#FF3366';
      }

      var bx = bin.x - Math.round(scaleBoost / 2);
      var by = bin.y - Math.round(scaleBoost / 2);
      var bw = bin.w + scaleBoost;
      var bh = bin.h + scaleBoost;

      drawBox(ctx, bx, by, bw, bh, fillCol, borderCol, '#090A14');

      // Funnel mouth lip facing center chute
      var mouthX = isLeft ? bx + bw - 2 : bx - 8;
      ctx.fillStyle = borderCol;
      ctx.fillRect(mouthX, ACTIVE_RING_Y - 30, 10, 60);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(isLeft ? mouthX + 2 : mouthX + 2, ACTIVE_RING_Y - 24, 6, 48);

      // Decorative pixel vent slits inside bin
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(bx + 12, by + bh - 26, bw - 24, 4);
      ctx.fillRect(bx + 12, by + bh - 18, bw - 24, 4);

      // High contrast symbol inside bin
      if (isLeft) {
        drawDiamondIcon(ctx, bin.cx, by + 56, 22, '#00F0FF', '#C4FFFF');
        drawText(ctx, 'SOL', bin.cx, by + 98, 15, '#00F0FF', 'center', '#090A14');
      } else {
        drawStarIcon(ctx, bin.cx, by + 56, 22, '#FF3366', '#FFC2D1');
        drawText(ctx, 'SA\u011e', bin.cx, by + 98, 15, '#FF3366', 'center', '#090A14');
      }

      // Direction arrow pointing inward from chute
      var localSt = ensureState(localId);
      var activeCap = localSt.queue[0];
      var matchThis = activeCap === 'golden' || (isLeft && activeCap === 'cyan') || (!isLeft && activeCap === 'pink');
      if (matchThis) {
        var blinkCol = activeCap === 'golden' ? '#FFE600' : accent;
        var alpha = 0.55 + 0.45 * Math.sin(animTime * 14);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = blinkCol;
        ctx.fillRect(bx + 4, by + 4, bw - 8, 4);
        ctx.restore();
      }
      drawText(ctx, isLeft ? '\u25c0' : '\u25b6', bin.cx, by + 119, 12, '#FFFFFF', 'center', '#090A14');
    }

    function renderConveyor(ctx) {
      var localSt = ensureState(localId);
      var jx = 0;
      var jy = 0;
      if (jamShake > 0) {
        jx = Math.round(Math.sin(animTime * 85) * 4);
        jy = Math.round(Math.cos(animTime * 95) * 2);
      }

      ctx.save();
      ctx.translate(jx, jy);

      // Outer bezel (x:12..348, y:84..368)
      var bezelBorder = localSt.jamTimer > 0
        ? '#FF3366'
        : (localSt.streak >= COMBO_THRESHOLD ? '#FFE600' : '#495499');
      drawBox(ctx, CONVEYOR_BOX.x, CONVEYOR_BOX.y, CONVEYOR_BOX.w, CONVEYOR_BOX.h, '#171A33', bezelBorder, '#090A14');

      // Corner screw pixels
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(17, 89, 4, 4);
      ctx.fillRect(339, 89, 4, 4);
      ctx.fillRect(17, 359, 4, 4);
      ctx.fillRect(339, 359, 4, 4);

      // Top mini-badges flanking the conveyor mouth (x:20..112 and x:248..340, y:98..172)
      drawBox(ctx, 20, 98, 92, 74, '#11152A', '#2B4C66', null);
      drawDiamondIcon(ctx, 42, 120, 10, '#00F0FF', '#FFFFFF');
      drawText(ctx, 'SOL', 78, 120, 11, '#00F0FF', 'center', '#090A14');
      drawText(ctx, '+10', 66, 145, 11, '#FFFFFF', 'center', '#090A14');
      drawText(ctx, 'x2: +20', 66, 160, 8.5, '#00FF9D', 'center', '#090A14');

      drawBox(ctx, 248, 98, 92, 74, '#11152A', '#66283E', null);
      drawStarIcon(ctx, 270, 120, 11, '#FF3366', '#FFFFFF');
      drawText(ctx, 'SA\u011e', 306, 120, 11, '#FF3366', 'center', '#090A14');
      drawText(ctx, '+10', 294, 145, 11, '#FFFFFF', 'center', '#090A14');
      drawText(ctx, 'x2: +20', 294, 160, 8.5, '#00FF9D', 'center', '#090A14');

      // Center vertical conveyor chute (x:122..238, y:92..360)
      ctx.fillStyle = '#0D0F21';
      ctx.fillRect(CHUTE.x, CHUTE.y, CHUTE.w, CHUTE.h);

      // Moving conveyor tread bars & chevrons inside chute
      ctx.save();
      ctx.beginPath();
      ctx.rect(CHUTE.x + 2, CHUTE.y + 2, CHUTE.w - 4, CHUTE.h - 4);
      ctx.clip();
      for (var ty = CHUTE.y - 24 + Math.floor(beltOffset); ty < CHUTE.y + CHUTE.h + 24; ty += 24) {
        ctx.fillStyle = '#191D38';
        ctx.fillRect(CHUTE.x + 10, ty, CHUTE.w - 20, 6);
        ctx.fillStyle = '#242A50';
        ctx.fillRect(CHUTE.x + 48, ty + 8, 20, 3);
        ctx.fillRect(CHUTE.x + 54, ty + 11, 8, 3);
      }
      ctx.restore();

      // Glowing metallic side rails of chute
      ctx.fillStyle = '#4B579B';
      ctx.fillRect(CHUTE.x, CHUTE.y, 4, CHUTE.h);
      ctx.fillRect(CHUTE.x + CHUTE.w - 4, CHUTE.y, 4, CHUTE.h);
      ctx.fillStyle = '#7382D1';
      ctx.fillRect(CHUTE.x + 1, CHUTE.y, 1, CHUTE.h);
      ctx.fillRect(CHUTE.x + CHUTE.w - 3, CHUTE.y, 1, CHUTE.h);

      // Chute top entrance bar
      drawBox(ctx, CHUTE.x - 4, CHUTE.y - 4, CHUTE.w + 8, 14, '#242952', '#6472C4', null);
      drawText(ctx, 'HAT', CHUTE.cx, CHUTE.y + 3, 8, '#CBD4FF', 'center', '#090A14');

      // Render Side Bins
      renderSideBin(ctx, LEFT_BIN, true, leftBinPulse);
      renderSideBin(ctx, RIGHT_BIN, false, rightBinPulse);

      // Bright Active Sorting Ring at bottom of chute (queue[0])
      var activeCap = localSt.queue[0];
      var ringColor = '#00F0FF';
      if (activeCap === 'pink') ringColor = '#FF3366';
      else if (activeCap === 'golden') {
        ringColor = Math.floor(animTime * 14) % 2 === 0 ? '#FFE600' : '#00FF9D';
      }
      if (localSt.jamTimer > 0) ringColor = '#FF3366';

      var ringPulse = Math.round(Math.sin(animTime * 12) * 2);
      var rw = 82 + ringPulse * 2;
      var rh = 72 + ringPulse * 2;
      var rx = CHUTE.cx - Math.round(rw / 2);
      var ry = ACTIVE_RING_Y - Math.round(rh / 2);

      // Ring glow backdrop
      ctx.fillStyle = activeCap === 'golden'
        ? 'rgba(255, 230, 0, 0.22)'
        : activeCap === 'pink'
          ? 'rgba(255, 51, 102, 0.18)'
          : 'rgba(0, 240, 255, 0.18)';
      ctx.fillRect(rx, ry, rw, rh);

      // Crisp pixel corner brackets for active sorting ring
      ctx.fillStyle = activeHitFlash > 0 ? activeHitColor : ringColor;
      // Top-left
      ctx.fillRect(rx, ry, 20, 4);
      ctx.fillRect(rx, ry, 4, 20);
      // Top-right
      ctx.fillRect(rx + rw - 20, ry, 20, 4);
      ctx.fillRect(rx + rw - 4, ry, 4, 20);
      // Bottom-left
      ctx.fillRect(rx, ry + rh - 4, 20, 4);
      ctx.fillRect(rx, ry + rh - 20, 4, 20);
      // Bottom-right
      ctx.fillRect(rx + rw - 20, ry + rh - 4, 20, 4);
      ctx.fillRect(rx + rw - 4, ry + rh - 20, 4, 20);

      // Render 5-capsule queue (back to front: index 4 -> index 0)
      var shiftEased = queueShiftAnim * queueShiftAnim;
      for (var qi = QUEUE_SIZE - 1; qi >= 0; qi--) {
        var cType = localSt.queue[qi];
        if (!cType) continue;
        var targetY = QUEUE_SLOT_Y[qi];
        var prevY = qi < QUEUE_SIZE - 1 ? QUEUE_SLOT_Y[qi + 1] : QUEUE_SLOT_Y[qi] - 34;
        var drawY = targetY - shiftEased * (targetY - prevY);
        var scale = QUEUE_SLOT_SCALE[qi];
        var baseSize = qi === 0 ? 52 : 48;

        ctx.save();
        if (qi >= 3) {
          ctx.globalAlpha = qi === 3 ? 0.85 : 0.65;
        }
        renderCapsuleSprite(ctx, cType, CHUTE.cx, drawY, baseSize, scale);
        ctx.restore();

        // Active capsule label badge directly below active ring
        if (qi === 0) {
          var badgeText = cType === 'golden'
            ? 'HER \u0130K\u0130 Y\u00d6N!'
            : (cType === 'cyan' ? '\u25c0 \u25c6 SOL' : 'SA\u011e \u2605 \u25b6');
          var badgeCol = cType === 'golden'
            ? '#FFE600'
            : (cType === 'cyan' ? '#00F0FF' : '#FF3366');
          drawText(ctx, badgeText, CHUTE.cx, ACTIVE_RING_Y + 42, 9.5, badgeCol, 'center', '#090A14');
        }
      }

      // Flying capsules arcing swiftly toward bins
      for (var f = 0; f < flyingCapsules.length; f++) {
        var fc = flyingCapsules[f];
        var p = clamp(fc.t / fc.dur, 0, 1);
        var ease = 1 - Math.pow(1 - p, 3);
        var fx = fc.startX + (fc.targetX - fc.startX) * ease;
        var arcHeight = fc.correct ? 36 : 22;
        var fy = fc.startY + (fc.targetY - fc.startY) * ease - Math.sin(p * Math.PI) * arcHeight;
        var fScale = fc.correct ? (1 - p * 0.55) : (0.95 - p * 0.25);
        ctx.save();
        ctx.globalAlpha = 1 - p * 0.65;
        renderCapsuleSprite(ctx, fc.type, fx, fy, 48, Math.max(0.35, fScale));
        ctx.restore();
      }

      // Bot mini sparks on bin edges
      for (var bs = 0; bs < binSparks.length; bs++) {
        var sp = binSparks[bs];
        var sa = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = sa;
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - 6, sp.y - 6, 12, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sp.x - 3, sp.y - 3, 6, 6);
        ctx.restore();
      }

      // Golden Lemon Joker arrival banner
      if (jokerBannerTimer > 0) {
        var ba = clamp(jokerBannerTimer / 0.5, 0, 1);
        ctx.save();
        ctx.globalAlpha = ba;
        drawBox(ctx, 48, 128, 264, 34, '#2E2606', '#FFE600', '#090A14');
        drawText(ctx, 'ALTIN L\u0130MON JOKER (+20 / x2:+40)', 180, 145, 9.5, '#FFE600', 'center', '#090A14');
        ctx.restore();
      }

      // Jam overlay when player hits wrong bin (0.32s)
      if (localSt.jamTimer > 0) {
        drawBox(ctx, 114, 286, 132, 46, '#4D0C20', '#FF3366', '#090A14');
        drawText(ctx, 'SIKI\u015eTI!', 180, 304, 15, '#FFFFFF', 'center', '#090A14');
        drawText(ctx, 'SER\u0130 SIFIRLANDI', 180, 321, 8.5, '#FF99B3', 'center', '#090A14');
      }

      ctx.restore();
    }

    function renderThumbButtons(ctx) {
      var localSt = ensureState(localId);
      var jammed = localSt.jamTimer > 0;
      var activeCap = localSt.queue[0];

      // LEFT THUMB BUTTON: x:18, y:380, w:154, h:122 (#00F0FF)
      var lOff = Math.round(leftBtnAnim * 5);
      var lHint = !jammed && (activeCap === 'cyan' || activeCap === 'golden');
      var lFill = jammed ? '#2E1A24' : (leftBtnAnim > 0.2 ? '#0E5870' : '#0B3344');
      var lBorder = jammed ? '#993355' : (lHint ? '#88FFFF' : '#00F0FF');
      drawBox(ctx, LEFT_BTN.x, LEFT_BTN.y + lOff, LEFT_BTN.w, LEFT_BTN.h - lOff, lFill, lBorder, '#090A14');

      // Highlight top bevel
      if (!jammed) {
        ctx.fillStyle = 'rgba(0, 240, 255, 0.25)';
        ctx.fillRect(LEFT_BTN.x + 6, LEFT_BTN.y + 6 + lOff, LEFT_BTN.w - 12, 10);
      }

      drawDiamondIcon(ctx, LEFT_BTN.cx, LEFT_BTN.y + 42 + lOff, 20, jammed ? '#885566' : '#00F0FF', '#FFFFFF');
      drawText(ctx, '\u25c0 SOL (\u25c6)', LEFT_BTN.cx, LEFT_BTN.y + 84 + lOff, 17, jammed ? '#FF99B3' : '#FFFFFF', 'center', '#090A14');
      drawText(ctx, '[\u2190 / A]', LEFT_BTN.cx, LEFT_BTN.y + 106 + lOff, 9, jammed ? '#996677' : '#80F8FF', 'center', '#090A14');

      // RIGHT THUMB BUTTON: x:188, y:380, w:154, h:122 (#FF3366)
      var rOff = Math.round(rightBtnAnim * 5);
      var rHint = !jammed && (activeCap === 'pink' || activeCap === 'golden');
      var rFill = jammed ? '#2E1A24' : (rightBtnAnim > 0.2 ? '#78183A' : '#471125');
      var rBorder = jammed ? '#993355' : (rHint ? '#FF99B8' : '#FF3366');
      drawBox(ctx, RIGHT_BTN.x, RIGHT_BTN.y + rOff, RIGHT_BTN.w, RIGHT_BTN.h - rOff, rFill, rBorder, '#090A14');

      if (!jammed) {
        ctx.fillStyle = 'rgba(255, 51, 102, 0.25)';
        ctx.fillRect(RIGHT_BTN.x + 6, RIGHT_BTN.y + 6 + rOff, RIGHT_BTN.w - 12, 10);
      }

      drawStarIcon(ctx, RIGHT_BTN.cx, RIGHT_BTN.y + 42 + rOff, 20, jammed ? '#885566' : '#FF3366', '#FFFFFF');
      drawText(ctx, 'SA\u011e (\u2605) \u25b6', RIGHT_BTN.cx, RIGHT_BTN.y + 84 + rOff, 17, jammed ? '#FF99B3' : '#FFFFFF', 'center', '#090A14');
      drawText(ctx, '[\u2192 / D]', RIGHT_BTN.cx, RIGHT_BTN.y + 106 + rOff, 9, jammed ? '#996677' : '#FFB0C6', 'center', '#090A14');

      // Jam lock progress bar centered between buttons if jammed
      if (jammed) {
        var jPct = clamp(localSt.jamTimer / JAM_DURATION, 0, 1);
        ctx.fillStyle = '#090A14';
        ctx.fillRect(18, 372, 324, 5);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(18, 372, Math.round(324 * jPct), 5);
      }
    }

    function renderBottomPlayers(ctx) {
      // Determine current leader score for crown icon
      var bestScore = -999999;
      for (var li = 0; li < players.length; li++) {
        var sc = getDisplayScore(players[li].id);
        if (sc > bestScore) bestScore = sc;
      }

      // 2x2 Grid strictly inside x:10..350, y:514..626
      var cardW = 166;
      var cardH = 52;
      var positions = [
        { x: 10, y: 514 },
        { x: 184, y: 514 },
        { x: 10, y: 574 },
        { x: 184, y: 574 }
      ];

      for (var i = 0; i < 4; i++) {
        var pos = positions[i];
        var pl = players[i];
        if (!pl) {
          drawBox(ctx, pos.x, pos.y, cardW, cardH, '#14162A', '#262B4D', null);
          drawText(ctx, 'BO\u015e KOLTUK', pos.x + cardW / 2, pos.y + cardH / 2, 9, '#495285', 'center', '#090A14');
          continue;
        }

        var st = ensureState(pl.id);
        var isLocal = pl.id === localId;
        var pColor = pl.color || '#FFE600';
        var score = getDisplayScore(pl.id);
        var isLeader = bestScore > 0 && score === bestScore;
        var x2On = st.streak >= COMBO_THRESHOLD;

        var cardBorder = isLocal ? '#FFE600' : (st.flashTimer > 0 ? st.flashColor : pColor);
        var cardFill = st.jamTimer > 0
          ? '#3E1220'
          : (isLocal ? '#22264A' : '#181B33');
        drawBox(ctx, pos.x, pos.y, cardW, cardH, cardFill, cardBorder, '#090A14');

        // Avatar inside left box
        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(pos.x + 6, pos.y + 8, 36, 36);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, pos.x + 24, pos.y + 26, 30);
        } else {
          ctx.fillStyle = pColor;
          ctx.fillRect(pos.x + 12, pos.y + 14, 24, 24);
        }

        // Player name + local/leader marker
        var labelName = shortenName(pl.name || (pl.isBot ? 'BOT' : 'OYUNCU'), 8).toUpperCase();
        drawText(ctx, (isLeader ? '\u2605 ' : '') + labelName, pos.x + 48, pos.y + 16, 9, isLocal ? '#FFE600' : '#E6ECFF', 'left', '#090A14');

        // Score readout
        drawText(ctx, String(score), pos.x + 48, pos.y + 36, 17, '#FFFFFF', 'left', '#090A14');

        // Right-side x2 badge or streak progress pips
        if (x2On) {
          drawBox(ctx, pos.x + 114, pos.y + 12, 46, 28, '#2E2808', '#FFE600', null);
          drawText(ctx, '\u26a1x2', pos.x + 137, pos.y + 26, 11, '#FFE600', 'center', '#090A14');
        } else {
          drawText(ctx, 'S:' + st.streak, pos.x + 157, pos.y + 18, 9, '#9AA6D1', 'right', '#090A14');
          // Mini 5-segment streak bar
          for (var sp = 0; sp < COMBO_THRESHOLD; sp++) {
            var sx = pos.x + 117 + sp * 8;
            ctx.fillStyle = '#0D0E1B';
            ctx.fillRect(sx, pos.y + 31, 6, 8);
            ctx.fillStyle = sp < st.streak ? '#FFE600' : '#2C335E';
            ctx.fillRect(sx + 1, pos.y + 32, 4, 6);
          }
        }
      }
    }

    function render(ctx) {
      renderBackground(ctx);
      renderTopBand(ctx);
      renderConveyor(ctx);
      renderThumbButtons(ctx);
      renderBottomPlayers(ctx);

      // Tactile edge/screen flash overlays
      if (redFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (redFlash * 0.42).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (goldFlash > 0) {
        ctx.fillStyle = 'rgba(255, 230, 0, ' + (goldFlash * 0.24).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (cyanFlash > 0) {
        ctx.fillStyle = 'rgba(0, 240, 255, ' + (cyanFlash * 0.16).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      } else if (pinkFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (pinkFlash * 0.16).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }
    }

    function destroy() {
      destroyed = true;
      flyingCapsules = [];
      binSparks = [];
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
