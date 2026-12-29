/* Lemon Interactive - Social Box
 * Mini Game 25: Sapan Düellosu (Fizik - Yüzen Ada)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'sapan-duellosu';
  var GAME_NUMBER = '25';
  var GAME_TITLE = 'Sapan D\u00fcellosu';
  var GAME_GENRE = 'Fizik';
  var GAME_CATEGORY = 'Fizik';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = 'Parma\u011f\u0131n\u0131 geri \u00e7ekip f\u0131rlat! Rakipleri daralan adadan suya it!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout bounds strictly inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var ARENA_X = 10;
  var ARENA_Y = 74;
  var ARENA_W = 340;
  var ARENA_H = 434;

  var ISLAND_CX = 180;
  var ISLAND_CY = 291;
  var START_RADIUS = 142;
  var END_RADIUS = 84;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Physics & rules constants
  var DISC_R = 18;
  var STAR_R = 12;
  var COOLDOWN_TIME = 0.75;
  var RESPAWN_TIME = 1.6;
  var STAR_INTERVAL = 5.0;
  var MAX_STARS = 2;
  var KO_CREDIT_WINDOW = 4.5;
  var KO_POINTS = 25;
  var FALL_PENALTY = -5;
  var STAR_POINTS = 10;

  var MIN_DRAG = 10;
  var MAX_DRAG = 96;
  var MIN_LAUNCH_SPEED = 145;
  var MAX_LAUNCH_SPEED = 375;
  var FRICTION_DECAY = 2.35;
  var RESTITUTION = 0.94;
  var SUBSTEPS = 2;

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // 12x12 Golden Star Pixel Sprite
  var SPRITE_STAR = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFFCE0',
      W: '#FFFFFF',
      O: '#FF9933',
      D: '#CC6B00'
    },
    rows: [
      '.....KK.....',
      '....KYYK....',
      '....KYHK....',
      '.KKKYYWYKKK.',
      'KYYYHWWYYYYK',
      '.KYYWWWWYYK.',
      '..KYYYYOYK..',
      '..KYYOOOYK..',
      '.KYYOKKOYDK.',
      '.KODK..KDDK.',
      '..KK....KK..',
      '............'
    ]
  };

  function getLB() {
    return window.LemonBox || {};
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
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 14) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      ctx.fillText(String(text), Math.round(x) + 2, Math.round(y) + 2);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : v > maxV ? maxV : v;
  }

  function hypot(dx, dy) {
    return Math.sqrt(dx * dx + dy * dy);
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 25042025;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fillPixelCircle(ctx, cx, cy, radius, step, color) {
    if (radius <= 0) return;
    var s = step || 4;
    var r2 = radius * radius;
    var top = Math.floor((cy - radius) / s) * s;
    var bot = Math.ceil((cy + radius) / s) * s;
    ctx.fillStyle = color;
    for (var py = top; py < bot; py += s) {
      var dy = py + s * 0.5 - cy;
      var rem = r2 - dy * dy;
      if (rem <= 0) continue;
      var halfW = Math.sqrt(rem);
      var left = Math.round((cx - halfW) / s) * s;
      var right = Math.round((cx + halfW) / s) * s;
      var w = right - left;
      if (w > 0) {
        ctx.fillRect(left, py, w, s);
      }
    }
  }

  function strokePixelRing(ctx, cx, cy, radius, step, color, segments, phaseOffset, dashRatio) {
    if (radius <= 2) return;
    var s = step || 4;
    var count = segments || Math.max(16, Math.floor((Math.PI * 2 * radius) / (s * 2.2)));
    var ratio = dashRatio !== undefined ? dashRatio : 1;
    ctx.fillStyle = color;
    for (var i = 0; i < count; i++) {
      if (ratio < 1 && (i % 2 === 1)) continue;
      var ang = (Math.PI * 2 * i) / count + (phaseOffset || 0);
      var px = Math.round((cx + Math.cos(ang) * radius) / s) * s;
      var py = Math.round((cy + Math.sin(ang) * radius) / s) * s;
      ctx.fillRect(px - Math.floor(s / 2), py - Math.floor(s / 2), s, s);
    }
  }

  function drawSprite12(ctx, sprite, cx, cy, size) {
    var cell = size / 12;
    var ox = cx - size * 0.5;
    var oy = cy - size * 0.5;
    var rows = sprite.rows;
    var pal = sprite.palette;
    for (var r = 0; r < 12; r++) {
      var row = rows[r];
      for (var c = 0; c < 12; c++) {
        var ch = row.charAt(c);
        if (!ch || ch === '.') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.floor(ox + c * cell),
          Math.floor(oy + r * cell),
          Math.ceil(cell + 0.2),
          Math.ceil(cell + 0.2)
        );
      }
    }
  }

  function createGame(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : createSeededRng(api.seed || 2525);
    var botRng = createSeededRng(((api.seed || 2525) ^ 0x5A3C91E7) >>> 0);

    var started = false;
    var elapsed = 0;
    var animTime = 0;
    var islandRadius = START_RADIUS;
    var starSpawnTimer = STAR_INTERVAL;
    var nextStarId = 1;
    var crumbleTimer = 0.2;
    var syncTimer = 0;

    // Kill feed banner message
    var feedText = '';
    var feedColor = '#FFE600';
    var feedTimer = 0;

    // Active golden stars on island: { id, x, y, age, bobPhase }
    var stars = [];

    // Visual effects local to playfield
    var splashes = []; // { x, y, r, maxR, life, maxLife, color }
    var hitRings = []; // { x, y, r, maxR, life, maxLife, color }
    var crumbs = [];   // { x, y, vx, vy, size, color, life, maxLife }

    // Pending network events to broadcast from host
    var pendingEvents = [];

    // Pre-seeded ambient ocean details (buoys/ripples) inside arena
    var waterWaves = [];
    for (var wi = 0; wi < 18; wi++) {
      waterWaves.push({
        x: ARENA_X + 14 + (wi * 53) % (ARENA_W - 44),
        y: ARENA_Y + 18 + Math.floor(wi / 3) * 68 + ((wi % 3) * 19),
        w: 16 + (wi % 3) * 8,
        speed: 8 + (wi % 4) * 4,
        phase: wi * 0.7
      });
    }

    // Disc entities mapped by player id
    var discs = [];
    var discById = {};

    function initDiscs() {
      discs = [];
      discById = {};
      var count = players.length;
      var spawnR = count <= 2 ? 62 : 70;
      for (var i = 0; i < count; i++) {
        var p = players[i];
        var angle = (Math.PI * 0.25) + (Math.PI * 2 * i) / Math.max(1, count);
        var sx = ISLAND_CX + Math.cos(angle) * spawnR;
        var sy = ISLAND_CY + Math.sin(angle) * spawnR;
        var d = {
          id: p.id,
          player: p,
          index: i,
          color: p.color || SEAT_FALLBACK_COLORS[i % SEAT_FALLBACK_COLORS.length],
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          spin: angle,
          alive: true,
          cooldown: 0,
          respawnTimer: 0,
          spawnShield: 0,
          fallAnim: 0,
          fallX: sx,
          fallY: sy,
          fallVx: 0,
          fallVy: 0,
          lastHitBy: null,
          lastHitTime: -99,
          kos: 0,
          hitFlash: 0,
          scoreFlash: 0,
          lastDelta: 0,
          trail: [],
          // Bot AI state
          botThinkTimer: 0.45 + botRng() * 0.55,
          botTelegraphTimer: 0,
          botPlanVx: 0,
          botPlanVy: 0,
          botPlanPower: 0
        };
        discs.push(d);
        discById[p.id] = d;
      }
    }

    initDiscs();

    // Local player slingshot drag state
    var drag = {
      active: false,
      startX: 0,
      startY: 0,
      curX: 0,
      curY: 0
    };
    var bufferedLaunch = null; // { vx, vy, power, ttl }

    function findPlayerName(pid) {
      var d = discById[pid];
      if (!d || !d.player) return 'OYUNCU';
      return String(d.player.name || 'OYUNCU').slice(0, 7);
    }

    function addSplash(x, y, color, maxR) {
      splashes.push({
        x: x,
        y: y,
        r: 6,
        maxR: maxR || 34,
        life: 0.55,
        maxLife: 0.55,
        color: color || '#7BE8FF'
      });
    }

    function addHitRing(x, y, color, maxR) {
      hitRings.push({
        x: x,
        y: y,
        r: 8,
        maxR: maxR || 30,
        life: 0.28,
        maxLife: 0.28,
        color: color || '#FFE600'
      });
    }

    function emitEdgeCrumble() {
      var ang = rng() * Math.PI * 2;
      var ex = ISLAND_CX + Math.cos(ang) * (islandRadius - 1);
      var ey = ISLAND_CY + Math.sin(ang) * (islandRadius - 1);
      var isGrass = rng() < 0.45;
      crumbs.push({
        x: ex,
        y: ey,
        vx: Math.cos(ang) * (14 + rng() * 18),
        vy: Math.sin(ang) * (14 + rng() * 18) + 18,
        size: rng() < 0.5 ? 3 : 4,
        color: isGrass ? '#00C47A' : '#8A7356',
        life: 0.55 + rng() * 0.35,
        maxLife: 0.9
      });
    }

    function showFeed(text, color) {
      feedText = text;
      feedColor = color || '#FFE600';
      feedTimer = 2.2;
    }

    function recordScoreVisual(disc, delta) {
      if (!disc) return;
      disc.scoreFlash = 0.55;
      disc.lastDelta = delta;
    }

    function executeLaunch(disc, vx, vy, power, fromRemote) {
      if (!disc || !disc.alive || disc.cooldown > 0.001) return false;
      var spd = hypot(vx, vy);
      if (spd < 1) return false;
      var clampedSpd = clamp(spd, MIN_LAUNCH_SPEED, MAX_LAUNCH_SPEED);
      var scale = clampedSpd / spd;
      disc.vx = vx * scale;
      disc.vy = vy * scale;
      disc.cooldown = COOLDOWN_TIME;
      disc.botTelegraphTimer = 0;

      // Launch burst behind disc
      var bx = disc.x - (disc.vx / clampedSpd) * DISC_R;
      var by = disc.y - (disc.vy / clampedSpd) * DISC_R;
      addHitRing(disc.x, disc.y, disc.color, 26);
      if (typeof api.burst === 'function') {
        api.burst(bx, by, disc.color, 7);
      }
      if (disc.id === localId || !fromRemote) {
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      }
      if (disc.id === localId && typeof api.shake === 'function') {
        api.shake(2 + Math.round((power || 0.5) * 3));
      }
      return true;
    }

    function requestLocalLaunch(vx, vy, power) {
      var me = discById[localId];
      if (!me || !me.alive) return;
      if (me.cooldown > 0.001) {
        if (me.cooldown <= 0.24) {
          bufferedLaunch = { vx: vx, vy: vy, power: power, ttl: 0.28 };
        }
        return;
      }
      if (isHost) {
        executeLaunch(me, vx, vy, power, false);
      } else {
        // Immediate local prediction + send to host
        executeLaunch(me, vx, vy, power, false);
        if (typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'launch',
            vx: Math.round(vx * 10) / 10,
            vy: Math.round(vy * 10) / 10,
            power: Math.round((power || 0.5) * 100) / 100
          });
        }
      }
    }

    function spawnGoldenStar() {
      var maxR = Math.max(24, islandRadius - 28);
      var minR = Math.min(20, maxR * 0.45);
      var bestX = ISLAND_CX;
      var bestY = ISLAND_CY;
      var bestScore = -1;

      for (var tries = 0; tries < 10; tries++) {
        var ang = rng() * Math.PI * 2;
        var rad = minR + Math.sqrt(rng()) * (maxR - minR);
        var cx = ISLAND_CX + Math.cos(ang) * rad;
        var cy = ISLAND_CY + Math.sin(ang) * rad;
        var minDist = 999;
        for (var i = 0; i < discs.length; i++) {
          if (!discs[i].alive) continue;
          var dd = hypot(cx - discs[i].x, cy - discs[i].y);
          if (dd < minDist) minDist = dd;
        }
        for (var si = 0; si < stars.length; si++) {
          var sd = hypot(cx - stars[si].x, cy - stars[si].y);
          if (sd < minDist) minDist = sd;
        }
        if (minDist > bestScore) {
          bestScore = minDist;
          bestX = cx;
          bestY = cy;
        }
      }

      if (stars.length >= MAX_STARS) {
        stars.shift();
      }
      stars.push({
        id: nextStarId++,
        x: bestX,
        y: bestY,
        age: 0,
        bobPhase: rng() * Math.PI * 2
      });
      addHitRing(bestX, bestY, '#FFE600', 26);
      if (typeof api.burst === 'function') {
        api.burst(bestX, bestY, '#FFE600', 8);
      }
      pendingEvents.push({ t: 'starSpawn', x: Math.round(bestX), y: Math.round(bestY) });
    }

    function pickSafeRespawnPoint(excludeId) {
      var maxSafe = Math.max(8, Math.min(30, islandRadius - 28));
      var candidates = [{ x: ISLAND_CX, y: ISLAND_CY }];
      for (var i = 0; i < 8; i++) {
        var ang = (Math.PI * 2 * i) / 8;
        candidates.push({
          x: ISLAND_CX + Math.cos(ang) * Math.min(20, maxSafe),
          y: ISLAND_CY + Math.sin(ang) * Math.min(20, maxSafe)
        });
      }
      var best = candidates[0];
      var bestMinDist = -1;
      for (var c = 0; c < candidates.length; c++) {
        var pt = candidates[c];
        var minD = 999;
        for (var j = 0; j < discs.length; j++) {
          var other = discs[j];
          if (!other.alive || other.id === excludeId) continue;
          var dd = hypot(pt.x - other.x, pt.y - other.y);
          if (dd < minD) minD = dd;
        }
        if (minD > bestMinDist) {
          bestMinDist = minD;
          best = pt;
        }
      }
      return best;
    }

    function handleFallIntoWater(victim) {
      victim.alive = false;
      victim.respawnTimer = RESPAWN_TIME;
      victim.fallAnim = 0.48;
      victim.fallX = victim.x;
      victim.fallY = victim.y;
      victim.fallVx = victim.vx * 0.35;
      victim.fallVy = victim.vy * 0.35;
      victim.vx = 0;
      victim.vy = 0;
      victim.botTelegraphTimer = 0;

      // Apply -5 penalty to fallen player
      if (typeof api.addScore === 'function') {
        api.addScore(victim.id, FALL_PENALTY);
      }
      recordScoreVisual(victim, FALL_PENALTY);

      // Check KO credit (+25 to last attacker within window)
      var attacker = null;
      if (victim.lastHitBy && victim.lastHitBy !== victim.id && (elapsed - victim.lastHitTime) <= KO_CREDIT_WINDOW) {
        attacker = discById[victim.lastHitBy] || null;
      }
      victim.lastHitBy = null;
      victim.lastHitTime = -99;

      // Splash & visual feedback
      addSplash(victim.fallX, victim.fallY, '#7BE8FF', 38);
      addSplash(victim.fallX, victim.fallY, '#FFFFFF', 22);
      if (typeof api.burst === 'function') {
        api.burst(victim.fallX, victim.fallY, '#00F0FF', 16);
      }
      if (typeof api.popup === 'function') {
        api.popup(victim.fallX, victim.fallY - 8, '-5 SUYA!', '#FF3366');
      }

      if (attacker) {
        attacker.kos += 1;
        if (typeof api.addScore === 'function') {
          api.addScore(attacker.id, KO_POINTS);
        }
        recordScoreVisual(attacker, KO_POINTS);
        if (typeof api.popup === 'function') {
          api.popup(attacker.x, attacker.y - 24, '+25 KO!', '#00FF9D');
        }
        if (typeof api.burst === 'function') {
          api.burst(attacker.x, attacker.y, '#FFE600', 14);
        }
        showFeed(findPlayerName(attacker.id) + ' +25 KO!', '#00FF9D');
        if (typeof api.shake === 'function') api.shake(9);
        if (attacker.id === localId) {
          if (api.sfx && typeof api.sfx.combo === 'function') api.sfx.combo(attacker.kos);
        } else if (victim.id === localId) {
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        } else {
          if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
        }
      } else {
        showFeed(findPlayerName(victim.id) + ' SUYA D\u00dc\u015eT\u00dc!', '#FF3366');
        if (typeof api.shake === 'function') api.shake(6);
        if (victim.id === localId) {
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        } else {
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        }
      }

      pendingEvents.push({
        t: 'fall',
        vid: victim.id,
        aid: attacker ? attacker.id : '',
        x: Math.round(victim.fallX),
        y: Math.round(victim.fallY),
        ax: attacker ? Math.round(attacker.x) : 0,
        ay: attacker ? Math.round(attacker.y) : 0
      });
    }

    function computeBotPlan(bot) {
      var diff = (bot.player && bot.player.difficulty) || 'normal';
      var dxC = bot.x - ISLAND_CX;
      var dyC = bot.y - ISLAND_CY;
      var myDist = hypot(dxC, dyC);
      var edgeMargin = islandRadius - myDist;

      // Predict short-term drift toward edge
      var predX = bot.x + bot.vx * 0.26;
      var predY = bot.y + bot.vy * 0.26;
      var predDist = hypot(predX - ISLAND_CX, predY - ISLAND_CY);

      var needsEscape = false;
      if (diff === 'hard') {
        needsEscape = edgeMargin < 34 || predDist > islandRadius - 18;
      } else if (diff === 'normal') {
        needsEscape = edgeMargin < 24 || predDist > islandRadius - 10;
      } else {
        needsEscape = edgeMargin < 14 && botRng() < 0.45;
      }

      var aimAngle = 0;
      var power = 0.8;

      if (needsEscape) {
        // Priority: dash safely back toward island center
        var toCx = ISLAND_CX - bot.x;
        var toCy = ISLAND_CY - bot.y;
        aimAngle = Math.atan2(toCy, toCx);
        if (diff === 'hard') {
          aimAngle += (botRng() - 0.5) * 0.10;
          power = clamp(0.62 + (myDist / Math.max(40, islandRadius)) * 0.34, 0.65, 0.96);
        } else if (diff === 'normal') {
          aimAngle += (botRng() - 0.5) * 0.24;
          power = 0.72 + botRng() * 0.22;
        } else {
          aimAngle += (botRng() - 0.5) * 0.55;
          power = 0.60 + botRng() * 0.32;
        }
      } else {
        // Find enemy closest to the island edge
        var bestTarget = null;
        var bestEdgeDist = -1;
        for (var i = 0; i < discs.length; i++) {
          var other = discs[i];
          if (!other.alive || other.id === bot.id) continue;
          var od = hypot(other.x - ISLAND_CX, other.y - ISLAND_CY);
          if (od > bestEdgeDist) {
            bestEdgeDist = od;
            bestTarget = other;
          }
        }

        // Check if an easy golden star is very nearby and no enemy is critically close to edge
        var starTarget = null;
        var starMaxDist = diff === 'hard' ? 76 : (diff === 'normal' ? 68 : 50);
        if (stars.length > 0 && bestEdgeDist < islandRadius - 26) {
          var closestStarDist = starMaxDist;
          for (var si = 0; si < stars.length; si++) {
            var st = stars[si];
            var sd = hypot(st.x - bot.x, st.y - bot.y);
            if (sd < closestStarDist) {
              closestStarDist = sd;
              starTarget = st;
            }
          }
        }

        if (starTarget && (diff === 'hard' || botRng() < 0.6)) {
          aimAngle = Math.atan2(starTarget.y - bot.y, starTarget.x - bot.x);
          var starD = hypot(starTarget.x - bot.x, starTarget.y - bot.y);
          power = clamp(0.42 + starD / 140, 0.45, 0.85);
          if (diff === 'easy') aimAngle += (botRng() - 0.5) * 0.55;
          else if (diff === 'normal') aimAngle += (botRng() - 0.5) * 0.16;
          else aimAngle += (botRng() - 0.5) * 0.04;
        } else if (bestTarget) {
          // Calculate outward knockback push vector!
          var leadTime = diff === 'hard' ? 0.19 : (diff === 'normal' ? 0.11 : 0.0);
          var tx = bestTarget.x + bestTarget.vx * leadTime;
          var ty = bestTarget.y + bestTarget.vy * leadTime;

          // Outward direction from center through target
          var tOutX = tx - ISLAND_CX;
          var tOutY = ty - ISLAND_CY;
          var tOutLen = hypot(tOutX, tOutY);
          if (tOutLen > 4) {
            tOutX /= tOutLen;
            tOutY /= tOutLen;
          } else {
            tOutX = (tx - bot.x);
            tOutY = (ty - bot.y);
            var tl = hypot(tOutX, tOutY) || 1;
            tOutX /= tl;
            tOutY /= tl;
          }

          // Aim slightly on the center-side of target to drive it outward off the rim
          var behindOffset = diff === 'hard' ? 8 : (diff === 'normal' ? 5 : 0);
          var aimX = tx - tOutX * behindOffset;
          var aimY = ty - tOutY * behindOffset;
          var toTx = aimX - bot.x;
          var toTy = aimY - bot.y;
          var distToTarget = hypot(toTx, toTy) || 1;
          aimAngle = Math.atan2(toTy, toTx);

          // Power calibration
          if (diff === 'hard') {
            power = clamp(0.76 + (distToTarget / 220) * 0.24, 0.78, 1.0);
            // If firing outward while already near the rim, moderate power slightly to avoid self-ringout
            var dirDotOut = ((toTx / distToTarget) * (dxC / (myDist || 1))) + ((toTy / distToTarget) * (dyC / (myDist || 1)));
            if (dirDotOut > 0.55 && edgeMargin < 54) {
              power = Math.min(power, 0.74);
            }
            aimAngle += (botRng() - 0.5) * 0.09; // ±0.045 rad (~2.5 deg)
          } else if (diff === 'normal') {
            power = 0.72 + botRng() * 0.26;
            aimAngle += (botRng() - 0.5) * 0.32; // ±0.16 rad (~9 deg)
          } else {
            power = 0.55 + botRng() * 0.40;
            aimAngle += (botRng() - 0.5) * 0.88; // ±0.44 rad (~25 deg wide spread)
          }
        } else {
          // No alive opponents; drift safely near center
          aimAngle = Math.atan2(ISLAND_CY - bot.y, ISLAND_CX - bot.x) + (botRng() - 0.5) * 0.6;
          power = 0.45;
        }
      }

      var spd = MIN_LAUNCH_SPEED + clamp(power, 0, 1) * (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED);
      bot.botPlanVx = Math.cos(aimAngle) * spd;
      bot.botPlanVy = Math.sin(aimAngle) * spd;
      bot.botPlanPower = power;
    }

    function updateBots(dt) {
      for (var i = 0; i < discs.length; i++) {
        var bot = discs[i];
        if (!bot.player || !bot.player.isBot || !bot.alive) continue;
        if (bot.cooldown > 0) continue;

        var diff = bot.player.difficulty || 'normal';
        if (bot.botTelegraphTimer > 0) {
          bot.botTelegraphTimer -= dt;
          if (bot.botTelegraphTimer <= 0) {
            executeLaunch(bot, bot.botPlanVx, bot.botPlanVy, bot.botPlanPower, false);
            if (diff === 'easy') {
              bot.botThinkTimer = 0.42 + botRng() * 0.48;
            } else if (diff === 'normal') {
              bot.botThinkTimer = 0.18 + botRng() * 0.28;
            } else {
              bot.botThinkTimer = 0.06 + botRng() * 0.13;
            }
          }
          continue;
        }

        bot.botThinkTimer -= dt;
        // Hard bots cut wait immediately if pushed close to edge
        if (diff === 'hard') {
          var md = hypot(bot.x - ISLAND_CX, bot.y - ISLAND_CY);
          if (islandRadius - md < 32 && bot.botThinkTimer > 0.04) {
            bot.botThinkTimer = 0.04;
          }
        }
        if (bot.botThinkTimer <= 0) {
          computeBotPlan(bot);
          bot.botTelegraphTimer = diff === 'hard' ? 0.11 : 0.16;
        }
      }
    }

    function stepPhysics(dt, authoritative) {
      var subDt = dt / SUBSTEPS;
      var damping = Math.exp(-FRICTION_DECAY * subDt);

      for (var step = 0; step < SUBSTEPS; step++) {
        // Integrate positions & friction
        for (var i = 0; i < discs.length; i++) {
          var d = discs[i];
          if (!d.alive) continue;
          d.x += d.vx * subDt;
          d.y += d.vy * subDt;
          d.vx *= damping;
          d.vy *= damping;
          var spd = hypot(d.vx, d.vy);
          if (spd < 3) {
            d.vx = 0;
            d.vy = 0;
          }
          d.spin += (2.8 + spd * 0.045) * subDt;
        }

        // Elastic circle-circle collisions
        for (var aIdx = 0; aIdx < discs.length; aIdx++) {
          var a = discs[aIdx];
          if (!a.alive) continue;
          for (var bIdx = aIdx + 1; bIdx < discs.length; bIdx++) {
            var b = discs[bIdx];
            if (!b.alive) continue;

            var dx = b.x - a.x;
            var dy = b.y - a.y;
            var dist = hypot(dx, dy);
            var minDist = DISC_R * 2;
            if (dist >= minDist) continue;

            var nx = dist > 0.001 ? dx / dist : 1;
            var ny = dist > 0.001 ? dy / dist : 0;
            var overlap = minDist - dist;

            // Separate cleanly 50/50
            a.x -= nx * (overlap * 0.5 + 0.1);
            a.y -= ny * (overlap * 0.5 + 0.1);
            b.x += nx * (overlap * 0.5 + 0.1);
            b.y += ny * (overlap * 0.5 + 0.1);

            var rvx = b.vx - a.vx;
            var rvy = b.vy - a.vy;
            var rvn = rvx * nx + rvy * ny;

            if (rvn < 0) {
              var spdA = hypot(a.vx, a.vy);
              var spdB = hypot(b.vx, b.vy);
              var j = -(1 + RESTITUTION) * rvn * 0.5;

              var multA = 1.0;
              var multB = 1.0;
              if (spdA > spdB + 55 && spdA > 130) {
                multB = 1.18;
                multA = 0.84;
              } else if (spdB > spdA + 55 && spdB > 130) {
                multA = 1.18;
                multB = 0.84;
              }
              if (a.spawnShield > 0) multA *= 0.55;
              if (b.spawnShield > 0) multB *= 0.55;

              a.vx -= j * nx * multA;
              a.vy -= j * ny * multA;
              b.vx += j * nx * multB;
              b.vy += j * ny * multB;

              // Ensure decisive minimum pop on high-speed slam
              var impact = Math.abs(rvn);
              if (impact > 45) {
                a.lastHitBy = b.id;
                a.lastHitTime = elapsed;
                b.lastHitBy = a.id;
                b.lastHitTime = elapsed;

                a.hitFlash = 0.15;
                b.hitFlash = 0.15;

                var mx = (a.x + b.x) * 0.5;
                var my = (a.y + b.y) * 0.5;
                addHitRing(mx, my, impact > 175 ? '#FFE600' : '#FFFFFF', impact > 175 ? 36 : 24);
                if (typeof api.burst === 'function') {
                  api.burst(mx, my, impact > 175 ? '#FFE600' : '#00F0FF', impact > 175 ? 12 : 6);
                }
                if (authoritative) {
                  if (impact > 180) {
                    if (typeof api.shake === 'function') api.shake(5);
                    if (api.sfx && typeof api.sfx.combo === 'function') api.sfx.combo(2);
                  } else {
                    if (typeof api.shake === 'function') api.shake(2);
                    if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
                  }
                  pendingEvents.push({
                    t: 'hit',
                    x: Math.round(mx),
                    y: Math.round(my),
                    big: impact > 180 ? 1 : 0
                  });
                }
              }
            }
          }
        }

        if (authoritative) {
          // Check ring-out (falling into water)
          for (var rIdx = 0; rIdx < discs.length; rIdx++) {
            var rd = discs[rIdx];
            if (!rd.alive) continue;
            var distFromCenter = hypot(rd.x - ISLAND_CX, rd.y - ISLAND_CY);
            if (distFromCenter > islandRadius + 4) {
              handleFallIntoWater(rd);
            }
          }

          // Check golden star pickups
          for (var sIdx = stars.length - 1; sIdx >= 0; sIdx--) {
            var st = stars[sIdx];
            for (var pIdx = 0; pIdx < discs.length; pIdx++) {
              var pd = discs[pIdx];
              if (!pd.alive) continue;
              if (hypot(pd.x - st.x, pd.y - st.y) <= DISC_R + STAR_R) {
                stars.splice(sIdx, 1);
                if (typeof api.addScore === 'function') {
                  api.addScore(pd.id, STAR_POINTS);
                }
                recordScoreVisual(pd, STAR_POINTS);
                addHitRing(st.x, st.y, '#FFE600', 34);
                if (typeof api.burst === 'function') {
                  api.burst(st.x, st.y, '#FFE600', 14);
                }
                if (typeof api.popup === 'function') {
                  api.popup(st.x, st.y - 12, '+10 \u2605', '#FFE600');
                }
                if (api.sfx && typeof api.sfx.good === 'function') {
                  api.sfx.good();
                }
                pendingEvents.push({
                  t: 'star',
                  pid: pd.id,
                  x: Math.round(st.x),
                  y: Math.round(st.y)
                });
                break;
              }
            }
          }
        }
      }
    }

    function updateVisualTimers(dt) {
      if (feedTimer > 0) feedTimer = Math.max(0, feedTimer - dt);

      // Update motion trails, cooldowns, respawn animations
      for (var i = 0; i < discs.length; i++) {
        var d = discs[i];
        if (d.cooldown > 0) d.cooldown = Math.max(0, d.cooldown - dt);
        if (d.spawnShield > 0) d.spawnShield = Math.max(0, d.spawnShield - dt);
        if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt);
        if (d.scoreFlash > 0) d.scoreFlash = Math.max(0, d.scoreFlash - dt);

        if (d.alive) {
          var spd = hypot(d.vx, d.vy);
          if (spd > 155) {
            d.trail.push({ x: d.x, y: d.y, life: 0.14 });
            if (d.trail.length > 6) d.trail.shift();
          }
        } else {
          if (d.fallAnim > 0) {
            d.fallAnim = Math.max(0, d.fallAnim - dt);
            d.fallX += d.fallVx * dt;
            d.fallY += d.fallVy * dt;
            d.spin += 14 * dt;
          }
          if (isHost) {
            d.respawnTimer -= dt;
            if (d.respawnTimer <= 0) {
              var pt = pickSafeRespawnPoint(d.id);
              d.x = pt.x;
              d.y = pt.y;
              d.vx = 0;
              d.vy = 0;
              d.alive = true;
              d.cooldown = 0;
              d.respawnTimer = 0;
              d.spawnShield = 0.6;
              d.lastHitBy = null;
              d.lastHitTime = -99;
              d.botThinkTimer = 0.35 + botRng() * 0.35;
              d.trail = [];
              addHitRing(d.x, d.y, d.color, 30);
              if (typeof api.burst === 'function') {
                api.burst(d.x, d.y, '#00FF9D', 8);
              }
              pendingEvents.push({
                t: 'respawn',
                pid: d.id,
                x: Math.round(d.x),
                y: Math.round(d.y)
              });
            }
          } else if (d.respawnTimer > 0) {
            d.respawnTimer = Math.max(0, d.respawnTimer - dt);
          }
        }

        for (var ti = d.trail.length - 1; ti >= 0; ti--) {
          d.trail[ti].life -= dt;
          if (d.trail[ti].life <= 0) d.trail.splice(ti, 1);
        }
      }

      // Update stars bobbing & keep inside shrinking island
      var safeStarMaxR = Math.max(18, islandRadius - 24);
      for (var si = 0; si < stars.length; si++) {
        var st = stars[si];
        st.age += dt;
        var sdx = st.x - ISLAND_CX;
        var sdy = st.y - ISLAND_CY;
        var sd = hypot(sdx, sdy);
        if (sd > safeStarMaxR && sd > 0.1) {
          var pull = safeStarMaxR / sd;
          st.x = ISLAND_CX + sdx * pull;
          st.y = ISLAND_CY + sdy * pull;
        }
      }

      // Update splashes, hitRings, crumbs
      for (var sp = splashes.length - 1; sp >= 0; sp--) {
        var sObj = splashes[sp];
        sObj.life -= dt;
        sObj.r += (sObj.maxR - sObj.r) * Math.min(1, dt * 8);
        if (sObj.life <= 0) splashes.splice(sp, 1);
      }
      for (var hr = hitRings.length - 1; hr >= 0; hr--) {
        var hObj = hitRings[hr];
        hObj.life -= dt;
        hObj.r += (hObj.maxR - hObj.r) * Math.min(1, dt * 13);
        if (hObj.life <= 0) hitRings.splice(hr, 1);
      }
      for (var cr = crumbs.length - 1; cr >= 0; cr--) {
        var cObj = crumbs[cr];
        cObj.life -= dt;
        cObj.x += cObj.vx * dt;
        cObj.y += cObj.vy * dt;
        cObj.vy += 45 * dt;
        if (cObj.life <= 0) crumbs.splice(cr, 1);
      }

      // Update ocean wave scroll
      for (var wi = 0; wi < waterWaves.length; wi++) {
        var wv = waterWaves[wi];
        wv.x += wv.speed * dt;
        if (wv.x > ARENA_X + ARENA_W - 8) {
          wv.x = ARENA_X + 6 - wv.w;
        }
      }

      // Emit island edge crumble flakes periodically as island shrinks
      if (started && islandRadius > END_RADIUS + 0.5) {
        crumbleTimer -= dt;
        if (crumbleTimer <= 0) {
          crumbleTimer = 0.22;
          emitEdgeCrumble();
        }
      }
    }

    function broadcastSnapshot() {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      var pArr = [];
      for (var i = 0; i < discs.length; i++) {
        var d = discs[i];
        pArr.push([
          d.id,
          Math.round(d.x * 10) / 10,
          Math.round(d.y * 10) / 10,
          Math.round(d.vx * 10) / 10,
          Math.round(d.vy * 10) / 10,
          d.alive ? 1 : 0,
          Math.round(d.cooldown * 100) / 100,
          Math.round(d.respawnTimer * 100) / 100,
          d.kos,
          Math.round(d.spawnShield * 100) / 100
        ]);
      }
      var sArr = [];
      for (var si = 0; si < stars.length; si++) {
        var st = stars[si];
        sArr.push([st.id, Math.round(st.x), Math.round(st.y), Math.round(st.age * 10) / 10]);
      }
      api.broadcastPublic({
        r: Math.round(islandRadius * 10) / 10,
        e: Math.round(elapsed * 10) / 10,
        p: pArr,
        s: sArr,
        ev: pendingEvents.length ? pendingEvents : undefined
      });
      pendingEvents = [];
    }

    function applyRemoteEvent(ev) {
      if (!ev || !ev.t) return;
      if (ev.t === 'hit') {
        addHitRing(ev.x, ev.y, ev.big ? '#FFE600' : '#FFFFFF', ev.big ? 36 : 24);
        if (typeof api.burst === 'function') {
          api.burst(ev.x, ev.y, ev.big ? '#FFE600' : '#00F0FF', ev.big ? 10 : 5);
        }
        if (ev.big && typeof api.shake === 'function') api.shake(5);
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      } else if (ev.t === 'fall') {
        var victim = discById[ev.vid];
        if (victim) {
          victim.fallAnim = 0.48;
          victim.fallX = ev.x;
          victim.fallY = ev.y;
          recordScoreVisual(victim, FALL_PENALTY);
        }
        addSplash(ev.x, ev.y, '#7BE8FF', 38);
        addSplash(ev.x, ev.y, '#FFFFFF', 22);
        if (typeof api.burst === 'function') api.burst(ev.x, ev.y, '#00F0FF', 16);
        if (typeof api.popup === 'function') api.popup(ev.x, ev.y - 8, '-5 SUYA!', '#FF3366');
        if (ev.aid) {
          var att = discById[ev.aid];
          if (att) recordScoreVisual(att, KO_POINTS);
          if (typeof api.popup === 'function') api.popup(ev.ax, ev.ay - 24, '+25 KO!', '#00FF9D');
          if (typeof api.burst === 'function') api.burst(ev.ax, ev.ay, '#FFE600', 12);
          showFeed(findPlayerName(ev.aid) + ' +25 KO!', '#00FF9D');
          if (typeof api.shake === 'function') api.shake(8);
          if (ev.aid === localId && api.sfx && typeof api.sfx.combo === 'function') {
            api.sfx.combo(2);
          } else if (ev.vid === localId && api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          } else if (api.sfx && typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
        } else {
          showFeed(findPlayerName(ev.vid) + ' SUYA D\u00dc\u015eT\u00dc!', '#FF3366');
          if (typeof api.shake === 'function') api.shake(5);
          if (ev.vid === localId && api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        }
      } else if (ev.t === 'star') {
        var collector = discById[ev.pid];
        if (collector) recordScoreVisual(collector, STAR_POINTS);
        addHitRing(ev.x, ev.y, '#FFE600', 34);
        if (typeof api.burst === 'function') api.burst(ev.x, ev.y, '#FFE600', 14);
        if (typeof api.popup === 'function') api.popup(ev.x, ev.y - 12, '+10 \u2605', '#FFE600');
        if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
      } else if (ev.t === 'starSpawn') {
        addHitRing(ev.x, ev.y, '#FFE600', 26);
        if (typeof api.burst === 'function') api.burst(ev.x, ev.y, '#FFE600', 8);
      } else if (ev.t === 'respawn') {
        var rd = discById[ev.pid];
        addHitRing(ev.x, ev.y, rd ? rd.color : '#00FF9D', 30);
        if (typeof api.burst === 'function') api.burst(ev.x, ev.y, '#00FF9D', 8);
      }
    }

    // ---- RENDERING HELPERS ----

    function renderTopBanner(ctx) {
      var shrinkPct = clamp((START_RADIUS - islandRadius) / (START_RADIUS - END_RADIUS), 0, 1);
      var critical = shrinkPct > 0.68;
      var borderCol = feedTimer > 0 ? feedColor : (critical ? '#FF3366' : '#00FF9D');

      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#14172E', borderCol, '#080914');

      // Left info section (x: 18..218)
      var titleStr = feedTimer > 0 ? feedText : (critical ? 'KR\u0130T\u0130K ALAN!' : (shrinkPct > 0.28 ? 'ADA DARALIYOR!' : 'Y\u00dcZEN ADA'));
      var titleCol = feedTimer > 0 ? feedColor : (critical ? '#FF3366' : '#FFE600');
      drawText(ctx, titleStr, 20, 26, 12, titleCol, 'left', '#0B0C18');

      // Island shrink gauge (y: 42..56, center 49)
      var barX = 20;
      var barY = 44;
      var barW = 132;
      var barH = 12;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
      ctx.fillStyle = '#1E2547';
      ctx.fillRect(barX, barY, barW, barH);
      var remRatio = clamp((islandRadius - END_RADIUS) / (START_RADIUS - END_RADIUS), 0, 1);
      var fillW = Math.max(4, Math.round(barW * (0.35 + remRatio * 0.65)));
      ctx.fillStyle = critical ? '#FF3366' : (shrinkPct > 0.4 ? '#FFE600' : '#00FF9D');
      ctx.fillRect(barX + 1, barY + 1, fillW - 2, barH - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(barX + 1, barY + 1, fillW - 2, 3);
      drawText(ctx, 'R:' + Math.round(islandRadius), barX + barW + 30, 50, 10, '#C8D3F5', 'center', '#0B0C18');

      // Right slingshot charge pill (x: 222..342, y: 17..61)
      var me = discById[localId];
      var pillX = 222;
      var pillY = 17;
      var pillW = 120;
      var pillH = 44;

      if (!me || !me.alive) {
        var rSec = me ? me.respawnTimer.toFixed(1) : '1.6';
        drawBox(ctx, pillX, pillY, pillW, pillH, '#2B1120', '#FF3366', null);
        drawText(ctx, 'SUDA!', pillX + pillW / 2, 31, 11, '#FF3366', 'center', '#0B0C18');
        drawText(ctx, rSec + 'sn D\u00d6N\u00dc\u015e', pillX + pillW / 2, 48, 10, '#F4F6FF', 'center', '#0B0C18');
      } else if (me.cooldown > 0.01) {
        var cdPct = clamp(1 - me.cooldown / COOLDOWN_TIME, 0, 1);
        drawBox(ctx, pillX, pillY, pillW, pillH, '#19223E', '#00F0FF', null);
        drawText(ctx, 'DOLUYOR', pillX + pillW / 2, 30, 10, '#00F0FF', 'center', '#0B0C18');
        var cw = pillW - 18;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(pillX + 9, 43, cw, 9);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(pillX + 10, 44, Math.max(2, Math.round((cw - 2) * cdPct)), 7);
      } else {
        var pulseReady = Math.sin(animTime * 8) > 0;
        drawBox(ctx, pillX, pillY, pillW, pillH, '#103025', pulseReady ? '#00FF9D' : '#FFE600', null);
        drawText(ctx, 'SAPAN HAZIR', pillX + pillW / 2, 31, 10.5, '#00FF9D', 'center', '#0B0C18');
        drawText(ctx, '\u00c7EK & BIRAK', pillX + pillW / 2, 48, 9.5, '#FFE600', 'center', '#0B0C18');
      }
    }

    function renderOceanAndIsland(ctx) {
      // Arena frame
      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#091E3A', '#2E5B94', '#070812');

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      // Deep pixel ocean banded backdrop
      ctx.fillStyle = '#081A33';
      ctx.fillRect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.fillStyle = '#0B2447';
      for (var by = ARENA_Y + 8; by < ARENA_Y + ARENA_H - 6; by += 24) {
        ctx.fillRect(ARENA_X + 3, by, ARENA_W - 6, 10);
      }

      // Animated pixel water wave crests
      for (var wi = 0; wi < waterWaves.length; wi++) {
        var wv = waterWaves[wi];
        var wy = Math.round(wv.y + Math.sin(animTime * 2.2 + wv.phase) * 2);
        var wx = Math.round(wv.x);
        ctx.fillStyle = '#15477A';
        ctx.fillRect(wx, wy, wv.w, 4);
        ctx.fillStyle = '#2979B0';
        ctx.fillRect(wx + 2, wy, Math.max(4, wv.w - 6), 2);
        if ((wi + Math.floor(animTime * 3)) % 5 === 0) {
          ctx.fillStyle = '#8CF0FF';
          ctx.fillRect(wx + 4, wy, 4, 2);
        }
      }

      // Corner nautical pixel buoy accents (far outside max island radius)
      var cornerCoords = [
        [ARENA_X + 20, ARENA_Y + 20],
        [ARENA_X + ARENA_W - 24, ARENA_Y + 20],
        [ARENA_X + 20, ARENA_Y + ARENA_H - 24],
        [ARENA_X + ARENA_W - 24, ARENA_Y + ARENA_H - 24]
      ];
      for (var ci = 0; ci < cornerCoords.length; ci++) {
        var cc = cornerCoords[ci];
        var bob = Math.round(Math.sin(animTime * 2.8 + ci * 1.4) * 2);
        ctx.fillStyle = '#103563';
        ctx.fillRect(cc[0] - 4, cc[1] + 5 + bob, 12, 4);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(cc[0] - 1, cc[1] - 1 + bob, 6, 8);
        ctx.fillStyle = (ci % 2 === 0) ? '#FF3366' : '#FFE600';
        ctx.fillRect(cc[0], cc[1] + bob, 4, 4);
        ctx.fillStyle = '#F4F6FF';
        ctx.fillRect(cc[0], cc[1] + 4 + bob, 4, 2);
      }

      // ---- FLOATING PIXEL ISLAND ----
      var r = islandRadius;
      var bobY = Math.round(Math.sin(animTime * 1.9) * 1.5);
      var icx = ISLAND_CX;
      var icy = ISLAND_CY + bobY;

      // 1. Water shadow & foam aura around floating island
      fillPixelCircle(ctx, icx, icy + 18, r + 5, 4, 'rgba(4, 10, 24, 0.52)');
      var foamPulse = 4 + Math.sin(animTime * 3.5) * 2.2;
      strokePixelRing(ctx, icx, icy + 14, r + foamPulse, 4, '#2979B0', 36, animTime * 0.25, 0.5);
      strokePixelRing(ctx, icx, icy + 10, r + 2, 4, '#7BE8FF', 28, -animTime * 0.35, 0.5);

      // 2. Rocky floating cliff underside (3D pixel bevel)
      fillPixelCircle(ctx, icx, icy + 14, Math.max(10, r - 4), 4, '#1B2038');
      fillPixelCircle(ctx, icx, icy + 10, Math.max(10, r - 2), 4, '#323B63');
      fillPixelCircle(ctx, icx, icy + 5, r, 4, '#6B4C35');

      // 3. Outer stone/sand rim (flashes warning red/amber near end)
      var shrinkRatio = clamp((START_RADIUS - r) / (START_RADIUS - END_RADIUS), 0, 1);
      var warnFlash = shrinkRatio > 0.65 && (Math.floor(animTime * 8) % 2 === 0);
      var rimCol = warnFlash ? '#FF3366' : '#C4A574';
      fillPixelCircle(ctx, icx, icy, r + 2, 4, '#0B0C18');
      fillPixelCircle(ctx, icx, icy, r, 4, rimCol);

      // 4. Lush 32-bit emerald grass top
      fillPixelCircle(ctx, icx, icy, Math.max(8, r - 6), 4, '#126E55');
      fillPixelCircle(ctx, icx, icy, Math.max(8, r - 12), 4, '#178F6A');

      // Subtle checkerboard pixel grass texture clipped to inner island
      var innerR = Math.max(8, r - 14);
      var stepT = 12;
      var tLeft = Math.floor((icx - innerR) / stepT) * stepT;
      var tRight = Math.ceil((icx + innerR) / stepT) * stepT;
      var tTop = Math.floor((icy - innerR) / stepT) * stepT;
      var tBot = Math.ceil((icy + innerR) / stepT) * stepT;
      ctx.fillStyle = '#1CA87B';
      for (var ty = tTop; ty < tBot; ty += stepT) {
        for (var tx = tLeft; tx < tRight; tx += stepT) {
          if (((Math.floor(tx / stepT) + Math.floor(ty / stepT)) & 1) !== 0) continue;
          var tdx = tx + 6 - icx;
          var tdy = ty + 6 - icy;
          if (tdx * tdx + tdy * tdy < (innerR - 6) * (innerR - 6)) {
            ctx.fillRect(tx, ty, stepT, stepT);
          }
        }
      }

      // 5. Danger perimeter dashed ring (r - 16)
      var dangerCol = shrinkRatio > 0.65 ? '#FF3366' : 'rgba(255, 230, 0, 0.55)';
      strokePixelRing(ctx, icx, icy, Math.max(18, r - 16), 3, dangerCol, 32, animTime * 0.4, 0.5);

      // 6. Safe Center Rune Platform (always shows safe respawn center)
      fillPixelCircle(ctx, icx, icy, 24, 4, '#1B2E4B');
      fillPixelCircle(ctx, icx, icy, 20, 4, '#24456E');
      strokePixelRing(ctx, icx, icy, 20, 3, '#00FF9D', 16, -animTime * 0.5, 0.5);
      ctx.fillStyle = '#00FF9D';
      ctx.fillRect(icx - 2, icy - 6, 4, 12);
      ctx.fillRect(icx - 6, icy - 2, 12, 4);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(icx - 2, icy - 2, 4, 4);

      // Crumbling rock/grass flakes falling from shrinking edge
      for (var cr = 0; cr < crumbs.length; cr++) {
        var cObj = crumbs[cr];
        var calpha = clamp(cObj.life / cObj.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = calpha;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(Math.round(cObj.x) - 1, Math.round(cObj.y) - 1, cObj.size + 2, cObj.size + 2);
        ctx.fillStyle = cObj.color;
        ctx.fillRect(Math.round(cObj.x), Math.round(cObj.y), cObj.size, cObj.size);
        ctx.restore();
      }

      // Water splashes (below alive discs)
      for (var sp = 0; sp < splashes.length; sp++) {
        var sObj = splashes[sp];
        var sa = clamp(sObj.life / sObj.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = sa;
        strokePixelRing(ctx, sObj.x, sObj.y, sObj.r, 3, sObj.color, 16, animTime, 0.5);
        ctx.restore();
      }

      // Golden Stars (+10)
      for (var si = 0; si < stars.length; si++) {
        var st = stars[si];
        var sbob = Math.sin(animTime * 5.2 + st.bobPhase) * 3;
        var sx = Math.round(st.x);
        var sy = Math.round(st.y + sbob);

        // Star shadow on grass
        ctx.fillStyle = 'rgba(11, 12, 24, 0.45)';
        ctx.fillRect(sx - 8, Math.round(st.y) + 8, 16, 5);

        // Golden halo pulse
        var haloR = 14 + Math.sin(animTime * 7 + st.bobPhase) * 2.5;
        strokePixelRing(ctx, sx, sy, haloR, 2, '#FFE600', 12, animTime * 1.4, 0.5);

        drawSprite12(ctx, SPRITE_STAR, sx, sy, 24);
        drawText(ctx, '+10', sx, sy - 16, 9, '#FFE600', 'center', '#0B0C18');
      }

      // Falling discs (water tumble animation)
      for (var fi = 0; fi < discs.length; fi++) {
        var fd = discs[fi];
        if (fd.alive || fd.fallAnim <= 0) continue;
        var fScale = clamp(fd.fallAnim / 0.48, 0.15, 1);
        ctx.save();
        ctx.globalAlpha = fScale;
        fillPixelCircle(ctx, fd.fallX, fd.fallY, Math.max(4, DISC_R * fScale), 3, '#0B0C18');
        fillPixelCircle(ctx, fd.fallX, fd.fallY, Math.max(3, (DISC_R - 3) * fScale), 3, fd.color);
        ctx.restore();
      }

      // Respawn target rings for players currently in water
      for (var ri = 0; ri < discs.length; ri++) {
        var rd = discs[ri];
        if (rd.alive) continue;
        var prog = clamp(1 - rd.respawnTimer / RESPAWN_TIME, 0, 1);
        var rr = 26 - prog * 14;
        ctx.save();
        ctx.globalAlpha = 0.55 + prog * 0.4;
        strokePixelRing(ctx, icx, icy, Math.max(8, rr), 2, rd.color, 12, animTime * 3 + ri, 0.5);
        ctx.restore();
      }

      // Alive Player Discs (sorted by y for crisp 2.5D overlap)
      var aliveDiscs = [];
      for (var ai = 0; ai < discs.length; ai++) {
        if (discs[ai].alive) aliveDiscs.push(discs[ai]);
      }
      aliveDiscs.sort(function (a, b) { return a.y - b.y; });

      for (var di = 0; di < aliveDiscs.length; di++) {
        renderDisc(ctx, aliveDiscs[di]);
      }

      // Impact hit rings
      for (var hr = 0; hr < hitRings.length; hr++) {
        var hObj = hitRings[hr];
        var ha = clamp(hObj.life / hObj.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = ha;
        strokePixelRing(ctx, hObj.x, hObj.y, hObj.r, 3, hObj.color, 14, animTime * 2, 1);
        ctx.restore();
      }

      // Slingshot aim trajectory & drag elastic (drawn inside arena clip)
      renderSlingshotGuide(ctx);

      // Subtle bottom hint inside arena before first launch
      if (!started) {
        drawBox(ctx, 56, 466, 248, 30, 'rgba(11, 12, 24, 0.86)', '#00FF9D', null);
        drawText(ctx, 'GER\u0130 \u00c7EK & FIRLAT \u2022 +25 KO!', 180, 481, 10, '#00FF9D', 'center', '#0B0C18');
      }

      ctx.restore();
    }

    function renderDisc(ctx, d) {
      var x = Math.round(d.x);
      var y = Math.round(d.y);
      var isLocal = d.id === localId;

      // Speed afterimage trail
      for (var ti = 0; ti < d.trail.length; ti++) {
        var tr = d.trail[ti];
        var ta = clamp(tr.life / 0.14, 0, 1) * 0.42;
        ctx.save();
        ctx.globalAlpha = ta;
        fillPixelCircle(ctx, tr.x, tr.y, DISC_R - 4, 4, d.color);
        ctx.restore();
      }

      // Drop shadow on island
      fillPixelCircle(ctx, x, y + 6, DISC_R - 1, 3, 'rgba(11, 12, 24, 0.48)');

      // Local player glowing ready ring
      if (isLocal && d.cooldown <= 0.01) {
        var rPulse = DISC_R + 4 + Math.sin(animTime * 9) * 1.6;
        strokePixelRing(ctx, x, y, rPulse, 2, '#00FF9D', 16, animTime * 1.5, 0.5);
      }

      // Spawn invulnerability shimmer
      if (d.spawnShield > 0 && Math.floor(animTime * 16) % 2 === 0) {
        strokePixelRing(ctx, x, y, DISC_R + 5, 2, '#FFFFFF', 14, animTime * 4, 0.5);
      }

      // Bot brief telegraph glint right before dashing
      if (d.botTelegraphTimer > 0) {
        var bSpd = hypot(d.botPlanVx, d.botPlanVy) || 1;
        var bnx = d.botPlanVx / bSpd;
        var bny = d.botPlanVy / bSpd;
        strokePixelRing(ctx, x, y, DISC_R + 3, 2, '#FFE600', 12, animTime * 6, 0.5);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(Math.round(x + bnx * (DISC_R + 6)) - 2, Math.round(y + bny * (DISC_R + 6)) - 2, 5, 5);
      }

      // Outer dark pixel outline + metallic spinning bumper disc
      var flashWhite = d.hitFlash > 0;
      fillPixelCircle(ctx, x, y, DISC_R + 2, 2, '#0B0C18');
      fillPixelCircle(ctx, x, y, DISC_R, 2, flashWhite ? '#FFFFFF' : d.color);
      fillPixelCircle(ctx, x, y, DISC_R - 4, 2, flashWhite ? '#FFE600' : '#1B1E38');

      // 4 rotating spinning-top notches on the bumper rim
      for (var n = 0; n < 4; n++) {
        var ang = d.spin + (Math.PI * 0.5 * n);
        var nx = Math.round(x + Math.cos(ang) * (DISC_R - 2));
        var ny = Math.round(y + Math.sin(ang) * (DISC_R - 2));
        ctx.fillStyle = (n % 2 === 0) ? '#FFFFFF' : '#0B0C18';
        ctx.fillRect(nx - 2, ny - 2, 4, 4);
      }

      // Avatar rendered via api.drawAvatar using p.avatarId!
      if (typeof api.drawAvatar === 'function' && d.player) {
        api.drawAvatar(ctx, d.player.avatarId, x - 11, y - 11, 22);
      }

      // Cooldown radial pixel dots around disc when recharging
      if (d.cooldown > 0.01) {
        var cdRatio = clamp(1 - d.cooldown / COOLDOWN_TIME, 0, 1);
        var totalSegs = 12;
        var litSegs = Math.floor(cdRatio * totalSegs);
        for (var seg = 0; seg < totalSegs; seg++) {
          var sAng = -Math.PI * 0.5 + (Math.PI * 2 * seg) / totalSegs;
          var sx = Math.round(x + Math.cos(sAng) * (DISC_R + 4));
          var sy = Math.round(y + Math.sin(sAng) * (DISC_R + 4));
          ctx.fillStyle = seg < litSegs ? '#00F0FF' : 'rgba(11, 12, 24, 0.55)';
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
        }
      }

      // Edge danger indicator if close to falling off
      var distC = hypot(d.x - ISLAND_CX, d.y - ISLAND_CY);
      if (distC > islandRadius - 18 && Math.floor(animTime * 10) % 2 === 0) {
        drawText(ctx, '!', x, y - DISC_R - 11, 12, '#FF3366', 'center', '#0B0C18');
      } else if (isLocal) {
        // Small crisp "SEN" diamond indicator above local disc
        var dyP = Math.round(Math.sin(animTime * 6) * 1.5);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(x - 5, y - DISC_R - 12 + dyP, 10, 8);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(x - 3, y - DISC_R - 10 + dyP, 6, 4);
        ctx.fillRect(x - 1, y - DISC_R - 6 + dyP, 2, 2);
      }
    }

    function renderSlingshotGuide(ctx) {
      if (!drag.active) return;
      var me = discById[localId];
      if (!me) return;

      var pullX = drag.startX - drag.curX;
      var pullY = drag.startY - drag.curY;
      var pullDist = hypot(pullX, pullY);
      if (pullDist < MIN_DRAG) return;

      var clampedDist = Math.min(pullDist, MAX_DRAG);
      var power = clamp((clampedDist - MIN_DRAG) / (MAX_DRAG - MIN_DRAG), 0, 1);
      var dirX = pullX / pullDist;
      var dirY = pullY / pullDist;

      var ready = me.alive && me.cooldown <= 0.01;
      var guideCol = !ready ? '#00F0FF' : (power > 0.78 ? '#FF3366' : (power > 0.4 ? '#FFE600' : '#00FF9D'));

      // 1. Subtle touch anchor + elastic tension line at finger drag location (clamped inside arena)
      var ax = clamp(drag.startX, ARENA_X + 12, ARENA_X + ARENA_W - 12);
      var ay = clamp(drag.startY, ARENA_Y + 12, ARENA_Y + ARENA_H - 12);
      var cx = clamp(drag.curX, ARENA_X + 12, ARENA_X + ARENA_W - 12);
      var cy = clamp(drag.curY, ARENA_Y + 12, ARENA_Y + ARENA_H - 12);

      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#0B0C18';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.strokeStyle = guideCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.fillStyle = guideCol;
      ctx.fillRect(Math.round(ax) - 4, Math.round(ay) - 4, 8, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(cx) - 3, Math.round(cy) - 3, 6, 6);
      ctx.restore();

      if (!me.alive) return;

      // 2. Crisp aiming arrow extending from player disc in launch direction
      var arrowLen = 36 + power * 82;
      var dots = 6;
      for (var i = 1; i <= dots; i++) {
        var frac = i / (dots + 1);
        var px = Math.round(me.x + dirX * (DISC_R + 4 + arrowLen * frac));
        var py = Math.round(me.y + dirY * (DISC_R + 4 + arrowLen * frac));
        var sz = i === dots ? 7 : 5;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(px - Math.floor(sz / 2) - 1, py - Math.floor(sz / 2) - 1, sz + 2, sz + 2);
        ctx.fillStyle = guideCol;
        ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
      }

      // Arrowhead tip
      var tipX = me.x + dirX * (DISC_R + 8 + arrowLen);
      var tipY = me.y + dirY * (DISC_R + 8 + arrowLen);
      var perpX = -dirY;
      var perpY = dirX;
      var base1X = tipX - dirX * 13 + perpX * 8;
      var base1Y = tipY - dirY * 13 + perpY * 8;
      var base2X = tipX - dirX * 13 - perpX * 8;
      var base2Y = tipY - dirY * 13 - perpY * 8;

      ctx.save();
      ctx.fillStyle = '#0B0C18';
      ctx.beginPath();
      ctx.moveTo(tipX + dirX * 2, tipY + dirY * 2);
      ctx.lineTo(base1X + perpX * 2, base1Y + perpY * 2);
      ctx.lineTo(base2X - perpX * 2, base2Y - perpY * 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = guideCol;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(base1X, base1Y);
      ctx.lineTo(base2X, base2Y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Rear elastic band pulled behind player disc
      var backLen = 14 + power * 28;
      var backX = Math.round(me.x - dirX * (DISC_R + backLen));
      var backY = Math.round(me.y - dirY * (DISC_R + backLen));
      ctx.save();
      ctx.strokeStyle = '#0B0C18';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(me.x + perpX * 9, me.y + perpY * 9);
      ctx.lineTo(backX, backY);
      ctx.lineTo(me.x - perpX * 9, me.y - perpY * 9);
      ctx.stroke();

      ctx.strokeStyle = '#FFE600';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(me.x + perpX * 9, me.y + perpY * 9);
      ctx.lineTo(backX, backY);
      ctx.lineTo(me.x - perpX * 9, me.y - perpY * 9);
      ctx.stroke();
      ctx.restore();

      // Power label near arrow
      var pctNum = Math.round(25 + power * 75);
      var lbl = !ready ? 'DOLUYOR' : (power > 0.92 ? 'MAX!' : '%' + pctNum);
      var lx = clamp(tipX, ARENA_X + 34, ARENA_X + ARENA_W - 34);
      var ly = clamp(tipY - 14, ARENA_Y + 18, ARENA_Y + ARENA_H - 18);
      drawText(ctx, lbl, lx, ly, 10, guideCol, 'center', '#0B0C18');
    }

    function renderScoreboard(ctx) {
      // Find leader score for crown highlight
      var topScore = -999999;
      for (var li = 0; li < discs.length; li++) {
        var sc = discs[li].player ? Number(discs[li].player.score) || 0 : 0;
        if (sc > topScore) topScore = sc;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP_X;
        var cy = CARD_Y;
        var d = discs[i];

        if (!d || !d.player) {
          drawBox(ctx, cx, cy, CARD_W, CARD_H, '#121324', '#262B4D', '#080914');
          drawText(ctx, 'BO\u015e', cx + CARD_W / 2, cy + CARD_H / 2, 11, '#4A5480', 'center', '#0B0C18');
          continue;
        }

        var p = d.player;
        var score = Number(p.score) || 0;
        var isLocal = d.id === localId;
        var isLeader = topScore > 0 && score === topScore;
        var borderCol = d.scoreFlash > 0
          ? (d.lastDelta >= 0 ? '#FFE600' : '#FF3366')
          : (isLocal ? '#00FF9D' : (isLeader ? '#FFE600' : d.color));
        var bgCol = !d.alive ? '#241222' : (isLocal ? '#182438' : '#161930');

        drawBox(ctx, cx, cy, CARD_W, CARD_H, bgCol, borderCol, '#080914');

        // Name at y = 528 (14px below top border 514 >= 12px)
        var shortName = String(p.name || 'P' + (i + 1)).slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W / 2, cy + 15, 10, isLocal ? '#00FF9D' : '#F4F6FF', 'center', '#0B0C18');

        // Avatar badge frame (y: 538..568)
        var avSize = 26;
        var avX = Math.round(cx + (CARD_W - avSize) / 2);
        var avY = cy + 25;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        ctx.fillStyle = d.alive ? d.color : '#553348';
        ctx.fillRect(avX - 1, avY - 1, avSize + 2, avSize + 2);
        ctx.fillStyle = '#121324';
        ctx.fillRect(avX, avY, avSize, avSize);
        if (typeof api.drawAvatar === 'function') {
          ctx.save();
          if (!d.alive) ctx.globalAlpha = 0.45;
          api.drawAvatar(ctx, p.avatarId, avX + 1, avY + 1, avSize - 2);
          ctx.restore();
        }
        if (isLeader) {
          // Tiny pixel crown at top-right of avatar box
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(avX + avSize - 6, avY - 4, 8, 4);
          ctx.fillRect(avX + avSize - 6, avY - 6, 2, 2);
          ctx.fillRect(avX + avSize - 3, avY - 6, 2, 2);
          ctx.fillRect(avX + avSize, avY - 6, 2, 2);
        }

        // Status / Cooldown / KO line (y = 579, cy + 65)
        if (!d.alive) {
          drawText(ctx, 'SUDA ' + d.respawnTimer.toFixed(1) + 's', cx + CARD_W / 2, cy + 65, 9, '#FF3366', 'center', '#0B0C18');
        } else if (d.cooldown > 0.01) {
          var barW = 58;
          var barX = cx + Math.floor((CARD_W - barW) / 2);
          var barY = cy + 61;
          var pct = clamp(1 - d.cooldown / COOLDOWN_TIME, 0, 1);
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(barX - 1, barY - 1, barW + 2, 8);
          ctx.fillStyle = '#22284A';
          ctx.fillRect(barX, barY, barW, 6);
          ctx.fillStyle = '#00F0FF';
          ctx.fillRect(barX, barY, Math.max(2, Math.round(barW * pct)), 6);
        } else {
          var stLbl = d.kos > 0 ? ('KO:' + d.kos) : (isLocal ? 'HAZIR' : 'AKT\u0130F');
          var stCol = d.kos > 0 ? '#FFE600' : (isLocal ? '#00FF9D' : '#8FA2D9');
          drawText(ctx, stLbl, cx + CARD_W / 2, cy + 65, 9, stCol, 'center', '#0B0C18');
        }

        // Score at y = 605 (cy + 91 -> 21px from bottom border 626 >= 12px)
        var scoreCol = d.scoreFlash > 0
          ? (d.lastDelta >= 0 ? '#00FF9D' : '#FF3366')
          : (isLeader ? '#FFE600' : '#F4F6FF');
        var scoreSize = d.scoreFlash > 0 ? 17 : 15;
        drawText(ctx, String(score), cx + CARD_W / 2, cy + 91, scoreSize, scoreCol, 'center', '#0B0C18');
      }
    }

    // ---- PUBLIC GAME INSTANCE API ----

    return {
      start: function () {
        started = true;
        elapsed = 0;
        islandRadius = START_RADIUS;
        starSpawnTimer = STAR_INTERVAL;
        syncTimer = 0;
        stars = [];
        splashes = [];
        hitRings = [];
        crumbs = [];
        pendingEvents = [];
        drag.active = false;
        bufferedLaunch = null;
        initDiscs();
        if (isHost) {
          broadcastSnapshot();
        }
      },

      update: function (dt, timeLeft) {
        var stepDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
        animTime += stepDt;

        if (!started) {
          updateVisualTimers(stepDt);
          return;
        }

        elapsed += stepDt;
        if (typeof timeLeft === 'number' && isFinite(timeLeft)) {
          var derivedElapsed = clamp(duration - timeLeft, 0, duration);
          if (Math.abs(derivedElapsed - elapsed) > 0.35) {
            elapsed = derivedElapsed;
          }
        }

        // Smooth island shrinking from 142px down to 84px over 45s
        var progress = clamp(elapsed / duration, 0, 1);
        islandRadius = START_RADIUS - (START_RADIUS - END_RADIUS) * progress;

        // Process input buffer for local player
        if (bufferedLaunch) {
          bufferedLaunch.ttl -= stepDt;
          var me = discById[localId];
          if (bufferedLaunch.ttl <= 0 || !me || !me.alive) {
            bufferedLaunch = null;
          } else if (me.cooldown <= 0.001) {
            var bl = bufferedLaunch;
            bufferedLaunch = null;
            requestLocalLaunch(bl.vx, bl.vy, bl.power);
          }
        }

        if (isHost) {
          // Spawn +10 golden star every 5 seconds
          starSpawnTimer -= stepDt;
          if (starSpawnTimer <= 0) {
            starSpawnTimer += STAR_INTERVAL;
            spawnGoldenStar();
          }

          updateBots(stepDt);
          stepPhysics(stepDt, true);
          updateVisualTimers(stepDt);

          // Broadcast authoritative state ~15 Hz
          syncTimer += stepDt;
          if (syncTimer >= 0.065 || pendingEvents.length > 0) {
            syncTimer = 0;
            broadcastSnapshot();
          }
        } else {
          // Guest smooth local dead-reckoning between host snapshots
          stepPhysics(stepDt, false);
          updateVisualTimers(stepDt);
        }
      },

      render: function (ctx) {
        if (!ctx) return;
        // Advance subtle idle shimmer even during pre-start countdown
        if (!started) {
          animTime += 0.016;
        }

        // Background canvas base
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        renderTopBanner(ctx);
        renderOceanAndIsland(ctx);
        renderScoreboard(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (!started) return;
        if (playerId && playerId !== localId) return;
        drag.active = true;
        drag.startX = x;
        drag.startY = y;
        drag.curX = x;
        drag.curY = y;
      },

      onPointerMove: function (x, y, playerId) {
        if (!drag.active) return;
        if (playerId && playerId !== localId) return;
        drag.curX = x;
        drag.curY = y;
      },

      onPointerUp: function (x, y, playerId) {
        if (!drag.active) return;
        if (playerId && playerId !== localId) return;
        drag.curX = x;
        drag.curY = y;
        drag.active = false;

        if (!started) return;
        var pullX = drag.startX - drag.curX;
        var pullY = drag.startY - drag.curY;
        var pullDist = hypot(pullX, pullY);
        if (pullDist < MIN_DRAG) return;

        var clampedDist = Math.min(pullDist, MAX_DRAG);
        var power = clamp((clampedDist - MIN_DRAG) / (MAX_DRAG - MIN_DRAG), 0, 1);
        var spd = MIN_LAUNCH_SPEED + power * (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED);
        var vx = (pullX / pullDist) * spd;
        var vy = (pullY / pullDist) * spd;

        requestLocalLaunch(vx, vy, power);
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !started || !action) return;
        if (action.type === 'launch') {
          var disc = discById[playerId];
          if (!disc || !disc.alive) return;
          var vx = Number(action.vx) || 0;
          var vy = Number(action.vy) || 0;
          var power = clamp(Number(action.power) || 0.7, 0, 1);
          executeLaunch(disc, vx, vy, power, true);
        }
      },

      onPrivateData: function () {
        // No hidden role data needed for Sapan Düellosu
      },

      onPublicData: function (payload) {
        if (isHost || !payload) return;
        if (typeof payload.r === 'number') {
          islandRadius = clamp(payload.r, END_RADIUS, START_RADIUS);
        }
        if (typeof payload.e === 'number') {
          elapsed = payload.e;
        }
        if (Array.isArray(payload.p)) {
          for (var i = 0; i < payload.p.length; i++) {
            var row = payload.p[i];
            var d = discById[row[0]];
            if (!d) continue;
            var nx = Number(row[1]) || ISLAND_CX;
            var ny = Number(row[2]) || ISLAND_CY;
            var wasAlive = d.alive;
            d.alive = Boolean(row[5]);
            if (!wasAlive && d.alive) {
              d.x = nx;
              d.y = ny;
              d.trail = [];
            } else {
              // Smooth blend to prevent visual jitter on network packets
              var err = hypot(nx - d.x, ny - d.y);
              var alpha = err > 36 ? 1.0 : 0.55;
              d.x += (nx - d.x) * alpha;
              d.y += (ny - d.y) * alpha;
            }
            d.vx = Number(row[3]) || 0;
            d.vy = Number(row[4]) || 0;
            d.cooldown = Number(row[6]) || 0;
            d.respawnTimer = Number(row[7]) || 0;
            d.kos = Number(row[8]) || 0;
            d.spawnShield = Number(row[9]) || 0;
          }
        }
        if (Array.isArray(payload.s)) {
          var nextStars = [];
          for (var si = 0; si < payload.s.length; si++) {
            var sr = payload.s[si];
            nextStars.push({
              id: sr[0],
              x: Number(sr[1]) || ISLAND_CX,
              y: Number(sr[2]) || ISLAND_CY,
              age: Number(sr[3]) || 0,
              bobPhase: (sr[0] % 7) * 0.9
            });
          }
          stars = nextStars;
        }
        if (Array.isArray(payload.ev)) {
          for (var ei = 0; ei < payload.ev.length; ei++) {
            applyRemoteEvent(payload.ev[ei]);
          }
        }
      },

      onKeyDown: function (key) {
        if (!started || !key) return;
        var k = String(key).toLowerCase();
        var dx = 0;
        var dy = 0;
        if (k === 'arrowup' || k === 'w') dy = -1;
        else if (k === 'arrowdown' || k === 's') dy = 1;
        else if (k === 'arrowleft' || k === 'a') dx = -1;
        else if (k === 'arrowright' || k === 'd') dx = 1;
        else if (k === ' ' || k === 'enter') {
          // Quick dash toward opponent closest to edge
          var me = discById[localId];
          if (me && me.alive) {
            var target = null;
            var bestD = -1;
            for (var i = 0; i < discs.length; i++) {
              var o = discs[i];
              if (!o.alive || o.id === localId) continue;
              var od = hypot(o.x - ISLAND_CX, o.y - ISLAND_CY);
              if (od > bestD) {
                bestD = od;
                target = o;
              }
            }
            if (target) {
              var len = hypot(target.x - me.x, target.y - me.y) || 1;
              dx = (target.x - me.x) / len;
              dy = (target.y - me.y) / len;
            }
          }
        }
        if (dx !== 0 || dy !== 0) {
          var spd = MIN_LAUNCH_SPEED + 0.78 * (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED);
          requestLocalLaunch(dx * spd, dy * spd, 0.78);
        }
      },

      destroy: function () {
        drag.active = false;
        bufferedLaunch = null;
        stars = [];
        splashes = [];
        hitRings = [];
        crumbs = [];
        pendingEvents = [];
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
