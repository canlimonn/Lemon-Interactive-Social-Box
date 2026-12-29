/* Lemon Interactive - Social Box
 * Mini Game 40: Kale Kuşatması (Strateji - Piksel Kale Asimetrik 2v2)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kale-kusatmasi';
  var GAME_NUMBER = '40';
  var GAME_TITLE = 'Kale Ku\u015fatmas\u0131';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = '2v2 kale sava\u015f\u0131! Savunmac\u0131lar kalkan kayd\u0131r\u0131r, Sald\u0131rganlar \u00e7ekirde\u011fi vurur!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Strict layout bounds inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var ARENA_X = 10;
  var ARENA_Y = 74;
  var ARENA_W = 340;
  var ARENA_H = 434;

  var INNER_L = 18;
  var INNER_R = 342;
  var INNER_T = 80;
  var INNER_B = 502;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Castle Core geometry (top center of playfield)
  var CORE_CX = 180;
  var CORE_CY = 114;
  var CORE_HALF_W = 66;
  var CORE_HALF_H = 20;
  var CORE_LEFT = CORE_CX - CORE_HALF_W;
  var CORE_RIGHT = CORE_CX + CORE_HALF_W;

  // Two independent sliding energy shields
  var SHIELD_Y = [178, 206];
  var SHIELD_W = 48;
  var SHIELD_HALF_W = 24;
  var SHIELD_H = 14;
  var SHIELD_HALF_H = 7;
  var SHIELD_MIN_X = INNER_L + SHIELD_HALF_W + 4;
  var SHIELD_MAX_X = INNER_R - SHIELD_HALF_W - 4;

  // Two bottom siege catapults
  var CATAPULT_X = [98, 262];
  var CATAPULT_Y = 442;

  // Gameplay constants
  var HALFTIME_SEC = 25;
  var SWAP_PAUSE_DUR = 1.05;
  var SWAP_BANNER_DUR = 2.4;
  var FIRE_COOLDOWN = 0.85;
  var PROJ_RADIUS = 8;
  var PROJ_SPEED_MIN = 365;
  var PROJ_SPEED_MAX = 450;
  var PROJ_SPEED_TAP = 410;
  var CORE_HIT_POINTS = 20;
  var SHIELD_BLOCK_POINTS = 12;
  var MAX_BOUNCES = 2;

  // Aiming angle limits (upward cone in radians: -PI is left, -PI/2 is straight up, 0 is right)
  var MIN_AIM_ANGLE = -Math.PI + 0.34;
  var MAX_AIM_ANGLE = -0.34;

  // Team colors & 32-bit Modern Pixel Palette
  var TEAM_BLUE = 'blue';
  var TEAM_RED = 'red';
  var TEAM_COLORS = {
    blue: {
      main: '#00F0FF',
      light: '#8CF8FF',
      dark: '#0A5570',
      deep: '#0E2438',
      label: 'MAV\u0130',
      short: 'MAV'
    },
    red: {
      main: '#FF3366',
      light: '#FF8AA8',
      dark: '#7A1432',
      deep: '#331122',
      label: 'KIRMIZI',
      short: 'KRM'
    }
  };

  var SEAT_FALLBACK_COLORS = ['#00F0FF', '#FFE600', '#FF3366', '#00FF9D'];

  // 10x10 Pixel Fireball / Neon Siege Rock Sprite
  var SPRITE_FIREBALL = {
    rows: [
      '...OOOO...',
      '..OYYYYO..',
      '.OYWWWWYO.',
      'OYWWCCWWYO',
      'OYWCCCCWYO',
      'OYWCCCCWYO',
      'OYWWCCWWYO',
      '.OYWWWWYO.',
      '..OYYYYO..',
      '...OOOO...'
    ]
  };

  // 10x10 Pixel Shield Emblem Sprite
  var SPRITE_CORE_CREST = {
    rows: [
      '....KK....',
      '...KWWK...',
      '..KWCCWK..',
      '.KWCCCCWK.',
      'KWCCWWCCWK',
      'KWCCWWCCWK',
      '.KWCCCCWK.',
      '..KWCCWK..',
      '...KWWK...',
      '....KK....'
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
    ctx.fillRect(rx + 3, ry + 3, Math.max(0, rw - 6), Math.max(0, rh - 6));
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 12) + 'px ui-monospace, Menlo, monospace';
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

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 40404040;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function reflectX(x, minX, maxX) {
    var span = maxX - minX;
    if (span <= 0) return minX;
    var rel = x - minX;
    var period = span * 2;
    rel = ((rel % period) + period) % period;
    if (rel > span) {
      return maxX - (rel - span);
    }
    return minX + rel;
  }

  function drawPixelSprite(ctx, rows, palette, cx, cy, pixelSize) {
    var h = rows.length;
    var w = rows[0].length;
    var startX = Math.round(cx - (w * pixelSize) / 2);
    var startY = Math.round(cy - (h * pixelSize) / 2);
    for (var r = 0; r < h; r++) {
      var row = rows[r];
      for (var c = 0; c < w; c++) {
        var ch = row[c];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(startX + c * pixelSize, startY + r * pixelSize, pixelSize, pixelSize);
      }
    }
  }

  function createGame(api) {
    var rng = (api && typeof api.rng === 'function') ? api.rng : createSeededRng((api && api.seed) || 402026);
    var totalDuration = (api && Number(api.duration)) || GAME_DURATION;
    var rawPlayers = (api && Array.isArray(api.players) && api.players.length) ? api.players : [];

    // Normalize 2..4 players into Mavi (P0+P1) vs Kırmızı (P2+P3)
    var players = [];
    for (var i = 0; i < rawPlayers.length; i++) {
      var rp = rawPlayers[i];
      var slot = typeof rp.slot === 'number' ? rp.slot : i;
      var team;
      if (rawPlayers.length <= 2) {
        team = i === 0 ? TEAM_BLUE : TEAM_RED;
      } else {
        team = slot < 2 ? TEAM_BLUE : TEAM_RED;
      }
      players.push({
        id: rp.id,
        slot: slot,
        index: i,
        name: String(rp.name || ('P' + (i + 1))),
        avatarId: typeof rp.avatarId === 'number' ? rp.avatarId : (i % 8),
        color: rp.color || SEAT_FALLBACK_COLORS[i % 4],
        team: team,
        teamSeat: 0,
        isHuman: Boolean(rp.isHuman),
        isLocal: Boolean(rp.isLocal) || (api && rp.id === api.localPlayerId),
        isBot: Boolean(rp.isBot),
        difficulty: rp.difficulty || 'normal',
        score: Number(rp.score) || 0,
        hits: 0,
        blocks: 0
      });
    }

    // Assign teamSeat (0 or 1 within each team)
    var blueCount = 0;
    var redCount = 0;
    for (var ti = 0; ti < players.length; ti++) {
      if (players[ti].team === TEAM_BLUE) {
        players[ti].teamSeat = blueCount % 2;
        blueCount++;
      } else {
        players[ti].teamSeat = redCount % 2;
        redCount++;
      }
    }

    function findPlayer(pid) {
      for (var k = 0; k < players.length; k++) {
        if (players[k].id === pid) return players[k];
      }
      return null;
    }

    function getTeamPlayers(team) {
      var list = [];
      for (var k = 0; k < players.length; k++) {
        if (players[k].team === team) list.push(players[k]);
      }
      return list;
    }

    function getLocalPlayer() {
      if (api && api.localPlayerId != null) {
        var lp = findPlayer(api.localPlayerId);
        if (lp) return lp;
      }
      for (var k = 0; k < players.length; k++) {
        if (players[k].isLocal) return players[k];
      }
      return players[0] || null;
    }

    // Game State
    var started = false;
    var destroyed = false;
    var animTime = 0;
    var timeLeft = totalDuration;
    var half = 1; // 1 = Blue Attack / Red Defend; 2 = Red Attack / Blue Defend
    var swapTriggered = false;
    var swapPauseTimer = 0;
    var swapBannerTimer = 0;

    var teamScores = { blue: 0, red: 0 };
    var coreFlash = 0;
    var corePulse = 0;
    var coreDamageRings = [];
    var localParticles = [];
    var nextProjId = 1;

    // Two independent shields (index 0 and 1, mapped to defending team seats 0 and 1)
    var shields = [
      {
        seat: 0,
        x: 132,
        targetX: 132,
        y: SHIELD_Y[0],
        vx: 0,
        flash: 0,
        blockCount: 0,
        ownerId: null,
        botDelay: 0,
        botErr: 0,
        botRetargetTimer: 0
      },
      {
        seat: 1,
        x: 228,
        targetX: 228,
        y: SHIELD_Y[1],
        vx: 0,
        flash: 0,
        blockCount: 0,
        ownerId: null,
        botDelay: 0,
        botErr: 0,
        botRetargetTimer: 0
      }
    ];

    // Two bottom catapults (index 0 and 1, mapped to attacking team seats 0 and 1)
    var catapults = [
      {
        seat: 0,
        x: CATAPULT_X[0],
        y: CATAPULT_Y,
        angle: -Math.PI * 0.42,
        cooldown: 0,
        recoil: 0,
        aiming: false,
        aimPower: 0.72,
        ownerId: null,
        botFireTimer: 0.55,
        queuedShot: null
      },
      {
        seat: 1,
        x: CATAPULT_X[1],
        y: CATAPULT_Y,
        angle: -Math.PI * 0.58,
        cooldown: 0,
        recoil: 0,
        aiming: false,
        aimPower: 0.72,
        ownerId: null,
        botFireTimer: 0.95,
        queuedShot: null
      }
    ];

    // Active projectiles
    var projectiles = [];

    // Local pointer drag state
    var pointerState = {
      active: false,
      downX: 0,
      downY: 0,
      curX: 0,
      curY: 0,
      mode: null, // 'shield' | 'aim'
      slingshot: false,
      angle: -Math.PI / 2,
      speed: PROJ_SPEED_TAP
    };

    // Network sync state
    var netSyncAccum = 0;
    var lastActionSentAt = 0;
    var pendingEvents = [];

    // Decorative ambient castle torches & stars
    var bgStars = [];
    for (var si = 0; si < 22; si++) {
      bgStars.push({
        x: INNER_L + 6 + Math.floor(rng() * (INNER_R - INNER_L - 12)),
        y: INNER_T + 4 + Math.floor(rng() * 58),
        phase: rng() * Math.PI * 2,
        size: rng() > 0.65 ? 2 : 1
      });
    }

    function getAttackingTeam() {
      return half === 1 ? TEAM_BLUE : TEAM_RED;
    }

    function getDefendingTeam() {
      return half === 1 ? TEAM_RED : TEAM_BLUE;
    }

    function getPlayerRole(p) {
      if (!p) return 'attacker';
      return p.team === getAttackingTeam() ? 'attacker' : 'defender';
    }

    function assignEquipmentOwners() {
      var atkTeam = getAttackingTeam();
      var defTeam = getDefendingTeam();
      var atkPlayers = getTeamPlayers(atkTeam);
      var defPlayers = getTeamPlayers(defTeam);

      for (var c = 0; c < 2; c++) {
        var ap = atkPlayers[c] || atkPlayers[0] || null;
        catapults[c].ownerId = ap ? ap.id : null;
      }
      for (var s = 0; s < 2; s++) {
        var dp = defPlayers[s] || defPlayers[0] || null;
        shields[s].ownerId = dp ? dp.id : null;
      }
    }

    function getCatapultForPlayer(pid) {
      var p = findPlayer(pid);
      if (!p || getPlayerRole(p) !== 'attacker') return null;
      for (var c = 0; c < 2; c++) {
        if (catapults[c].ownerId === pid) return catapults[c];
      }
      return catapults[p.teamSeat % 2];
    }

    function getShieldForPlayer(pid) {
      var p = findPlayer(pid);
      if (!p || getPlayerRole(p) !== 'defender') return null;
      for (var s = 0; s < 2; s++) {
        if (shields[s].ownerId === pid) return shields[s];
      }
      return shields[p.teamSeat % 2];
    }

    function isOwnerBot(ownerId, fallbackSeat) {
      if (ownerId == null) return true;
      var p = findPlayer(ownerId);
      if (!p) return true;
      // If only 1 player is on a team, the second seat acts as an AI partner
      var teamList = getTeamPlayers(p.team);
      if (teamList.length === 1 && fallbackSeat === 1) return true;
      return Boolean(p.isBot);
    }

    function getOwnerDifficulty(ownerId) {
      var p = findPlayer(ownerId);
      return (p && p.difficulty) ? p.difficulty : 'normal';
    }

    assignEquipmentOwners();

    // Local micro-particles (embers, sparks, block shards)
    function spawnLocalSparks(x, y, color, count, speed) {
      var n = count || 8;
      var spd = speed || 110;
      for (var i = 0; i < n; i++) {
        var ang = rng() * Math.PI * 2;
        var v = spd * (0.35 + rng() * 0.85);
        localParticles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * v,
          vy: Math.sin(ang) * v,
          life: 0.28 + rng() * 0.3,
          maxLife: 0.58,
          size: rng() > 0.45 ? 4 : 3,
          color: color
        });
      }
      if (localParticles.length > 140) {
        localParticles.splice(0, localParticles.length - 140);
      }
    }

    function pushEvent(evt) {
      pendingEvents.push(evt);
      if (pendingEvents.length > 16) pendingEvents.shift();
    }

    function awardTeamPoints(team, delta, actorId, fxX, fxY, label) {
      teamScores[team] = (teamScores[team] || 0) + delta;
      var members = getTeamPlayers(team);
      for (var m = 0; m < members.length; m++) {
        members[m].score = teamScores[team];
        if (api && typeof api.addScore === 'function') {
          api.addScore(members[m].id, delta);
        }
      }
      var actor = findPlayer(actorId);
      if (actor) {
        if (delta === CORE_HIT_POINTS) actor.hits++;
        if (delta === SHIELD_BLOCK_POINTS) actor.blocks++;
      }

      var col = TEAM_COLORS[team].main;
      if (api && typeof api.burst === 'function') {
        api.burst(fxX, fxY, col, delta === CORE_HIT_POINTS ? 18 : 12);
      }
      if (api && typeof api.popup === 'function') {
        api.popup(fxX, fxY, label, delta === CORE_HIT_POINTS ? '#FFE600' : col);
      }
    }

    function fireCatapult(cat, angle, speed, shooterId) {
      if (!cat || cat.cooldown > 0.001) return false;
      var clampedAngle = clamp(angle, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
      var spd = clamp(speed || PROJ_SPEED_TAP, PROJ_SPEED_MIN, PROJ_SPEED_MAX);
      var vx = Math.cos(clampedAngle) * spd;
      var vy = Math.sin(clampedAngle) * spd;

      // Ensure upward velocity
      if (vy > -90) {
        vy = -90;
        var mag = Math.sqrt(vx * vx + vy * vy);
        vx = (vx / mag) * spd;
        vy = (vy / mag) * spd;
      }

      var atkTeam = getAttackingTeam();
      var spawnX = cat.x + Math.cos(clampedAngle) * 18;
      var spawnY = cat.y + Math.sin(clampedAngle) * 18;

      var proj = {
        id: nextProjId++,
        x: spawnX,
        y: spawnY,
        vx: vx,
        vy: vy,
        r: PROJ_RADIUS,
        team: atkTeam,
        ownerId: shooterId || cat.ownerId,
        bounces: 0,
        trail: [],
        age: 0
      };

      projectiles.push(proj);
      cat.angle = clampedAngle;
      cat.cooldown = FIRE_COOLDOWN;
      cat.recoil = 1.0;
      cat.aiming = false;

      spawnLocalSparks(spawnX, spawnY, TEAM_COLORS[atkTeam].main, 8, 95);
      spawnLocalSparks(spawnX, spawnY, '#FFE600', 5, 75);

      if (api && api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
      pushEvent({ type: 'fire', x: Math.round(spawnX), y: Math.round(spawnY), team: atkTeam });
      return true;
    }

    // ------------------------------------------------------------------
    // SMART BOT AI #1: Attacker Bot (Widest Gap Calculator + Bank Shot)
    // ------------------------------------------------------------------
    function computeShieldBlockIntervalOnCore(catX, catY, shield, pad) {
      var dyTotal = CORE_CY - catY;
      var dyShield = shield.y - catY;
      if (Math.abs(dyShield) < 1) return null;
      var scale = dyTotal / dyShield;
      var leftAtShield = shield.x - SHIELD_HALF_W - pad;
      var rightAtShield = shield.x + SHIELD_HALF_W + pad;
      var coreLeft = catX + (leftAtShield - catX) * scale;
      var coreRight = catX + (rightAtShield - catX) * scale;
      return {
        a: Math.min(coreLeft, coreRight),
        b: Math.max(coreLeft, coreRight)
      };
    }

    function subtractIntervals(baseA, baseB, blocks) {
      var open = [{ a: baseA, b: baseB }];
      for (var i = 0; i < blocks.length; i++) {
        var blk = blocks[i];
        if (!blk) continue;
        var next = [];
        for (var j = 0; j < open.length; j++) {
          var seg = open[j];
          if (blk.b <= seg.a || blk.a >= seg.b) {
            next.push(seg);
          } else {
            if (blk.a > seg.a) next.push({ a: seg.a, b: blk.a });
            if (blk.b < seg.b) next.push({ a: blk.b, b: seg.b });
          }
        }
        open = next;
      }
      return open;
    }

    function findBestAttackerAim(cat, diff) {
      var pad = PROJ_RADIUS + 3;
      var coreMin = CORE_LEFT + 7;
      var coreMax = CORE_RIGHT - 7;

      // 1. Project both energy shields onto the Castle Core target span
      var blocked = [];
      for (var s = 0; s < shields.length; s++) {
        blocked.push(computeShieldBlockIntervalOnCore(cat.x, cat.y, shields[s], pad));
      }

      var directGaps = subtractIntervals(coreMin, coreMax, blocked);
      var bestTargetX = CORE_CX;
      var bestTargetY = CORE_CY;
      var bestWidth = -1;

      for (var g = 0; g < directGaps.length; g++) {
        var w = directGaps[g].b - directGaps[g].a;
        if (w > bestWidth) {
          bestWidth = w;
          bestTargetX = (directGaps[g].a + directGaps[g].b) * 0.5;
          bestTargetY = CORE_CY;
        }
      }

      // 2. Also evaluate shield-corridor widest gap between the two shields
      // (and bank shot off left/right wall for normal/hard bots when direct lane is tight)
      if (bestWidth < 14 && diff !== 'easy') {
        var leftMirrorCoreX = (INNER_L + PROJ_RADIUS) * 2 - CORE_CX;
        var rightMirrorCoreX = (INNER_R - PROJ_RADIUS) * 2 - CORE_CX;
        var candidates = [leftMirrorCoreX, rightMirrorCoreX];
        for (var ci = 0; ci < candidates.length; ci++) {
          var mx = candidates[ci];
          // Check if reflected ray avoids both shields
          var dx = mx - cat.x;
          var dy = CORE_CY - cat.y;
          var clear = true;
          for (var si = 0; si < shields.length; si++) {
            var t = (shields[si].y - cat.y) / dy;
            var rawX = cat.x + dx * t;
            var bouncedX = reflectX(rawX, INNER_L + PROJ_RADIUS, INNER_R - PROJ_RADIUS);
            if (Math.abs(bouncedX - shields[si].x) < SHIELD_HALF_W + pad) {
              clear = false;
              break;
            }
          }
          if (clear) {
            bestTargetX = mx;
            bestTargetY = CORE_CY;
            bestWidth = 26;
            break;
          }
        }
      }

      // 3. Fallback: aim at the widest physical gap between the two shields across the defense corridor
      if (bestWidth < 4) {
        var sLeft = Math.min(shields[0].x, shields[1].x);
        var sRight = Math.max(shields[0].x, shields[1].x);
        var gapL = (sLeft - SHIELD_HALF_W) - CORE_LEFT;
        var gapMid = (sRight - SHIELD_HALF_W) - (sLeft + SHIELD_HALF_W);
        var gapR = CORE_RIGHT - (sRight + SHIELD_HALF_W);
        if (gapMid >= gapL && gapMid >= gapR) {
          bestTargetX = (sLeft + sRight) * 0.5;
        } else if (gapL >= gapR) {
          bestTargetX = CORE_LEFT + 10;
        } else {
          bestTargetX = CORE_RIGHT - 10;
        }
        bestTargetY = CORE_CY;
      }

      // Apply difficulty-based human-like spread
      var jitter = diff === 'hard' ? 4 : diff === 'normal' ? 11 : 22;
      var aimX = bestTargetX + (rng() * 2 - 1) * jitter;
      var angle = Math.atan2(bestTargetY - cat.y, aimX - cat.x);
      angle = clamp(angle, MIN_AIM_ANGLE, MAX_AIM_ANGLE);

      var speed = diff === 'hard' ? 440 : diff === 'normal' ? 412 : 382;
      return { angle: angle, speed: speed };
    }

    function updateAttackerBots(dt) {
      for (var c = 0; c < 2; c++) {
        var cat = catapults[c];
        if (!isOwnerBot(cat.ownerId, c)) continue;

        var diff = getOwnerDifficulty(cat.ownerId);
        // Smoothly track aim toward current widest gap even while recharging
        var preview = findBestAttackerAim(cat, diff);
        cat.angle += (preview.angle - cat.angle) * Math.min(1, dt * 6.5);

        if (cat.cooldown > 0) continue;
        cat.botFireTimer -= dt;
        if (cat.botFireTimer <= 0) {
          var shot = findBestAttackerAim(cat, diff);
          fireCatapult(cat, shot.angle, shot.speed, cat.ownerId);
          if (diff === 'hard') {
            cat.botFireTimer = 0.06 + rng() * 0.16;
          } else if (diff === 'normal') {
            cat.botFireTimer = 0.16 + rng() * 0.34;
          } else {
            cat.botFireTimer = 0.35 + rng() * 0.58;
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // SMART BOT AI #2: Defender Bot (Impact X Predictor + Gap Closer)
    // ------------------------------------------------------------------
    function predictProjectileImpactAtY(proj, targetY) {
      if (proj.vy >= -5) return null;
      if (proj.y < targetY - SHIELD_HALF_H) return null;
      var t = (targetY - proj.y) / proj.vy;
      if (t < 0 || t > 2.2) return null;
      var minX = INNER_L + proj.r;
      var maxX = INNER_R - proj.r;
      var predX = reflectX(proj.x + proj.vx * t, minX, maxX);

      // Also check where it reaches Core Y to determine if it is a core threat
      var tCore = (CORE_CY - proj.y) / proj.vy;
      var coreX = tCore > 0 ? reflectX(proj.x + proj.vx * tCore, minX, maxX) : predX;
      var threatensCore = coreX >= (CORE_LEFT - 14) && coreX <= (CORE_RIGHT + 14);
      return {
        t: t,
        x: predX,
        coreX: coreX,
        threatensCore: threatensCore,
        projId: proj.id
      };
    }

    function updateDefenderBots(dt) {
      // Gather all incoming threats for both shield rails
      var threatsByShield = [[], []];
      for (var s = 0; s < 2; s++) {
        for (var p = 0; p < projectiles.length; p++) {
          var pred = predictProjectileImpactAtY(projectiles[p], shields[s].y);
          if (pred) threatsByShield[s].push(pred);
        }
        threatsByShield[s].sort(function (a, b) {
          if (a.threatensCore !== b.threatensCore) return a.threatensCore ? -1 : 1;
          return a.t - b.t;
        });
      }

      var claimedProjId = -1;

      for (var i = 0; i < 2; i++) {
        var sh = shields[i];
        var other = shields[1 - i];
        if (!isOwnerBot(sh.ownerId, i)) {
          // If human partner is already cleanly blocking a threat, let the bot know
          if (threatsByShield[i].length > 0) {
            var hThreat = threatsByShield[i][0];
            if (Math.abs(sh.x - hThreat.x) < SHIELD_HALF_W - 6) {
              claimedProjId = hThreat.projId;
            }
          }
          continue;
        }

        var diff = getOwnerDifficulty(sh.ownerId);
        sh.botRetargetTimer -= dt;

        // Refresh small prediction noise periodically
        if (sh.botRetargetTimer <= 0) {
          var errRange = diff === 'hard' ? 3 : diff === 'normal' ? 10 : 21;
          sh.botErr = (rng() * 2 - 1) * errRange;
          sh.botRetargetTimer = diff === 'hard' ? 0.08 : diff === 'normal' ? 0.16 : 0.28;
        }

        var chosen = null;
        var list = threatsByShield[i];
        for (var k = 0; k < list.length; k++) {
          var cand = list[k];
          // Avoid duplicating coverage if partner shield is already right on top of this shot
          var partnerCovers = Math.abs(other.x - cand.x) < (SHIELD_HALF_W - 8) && (cand.projId === claimedProjId || !isOwnerBot(other.ownerId, 1 - i));
          if (!partnerCovers || list.length === 1) {
            chosen = cand;
            break;
          }
        }

        if (chosen) {
          claimedProjId = chosen.projId;
          sh.targetX = clamp(chosen.x + sh.botErr, SHIELD_MIN_X, SHIELD_MAX_X);
        } else {
          // No direct threat: close the widest open gap in front of the Castle Core!
          var leftGapStart = CORE_LEFT;
          var leftGapEnd = clamp(other.x - SHIELD_HALF_W, CORE_LEFT, CORE_RIGHT);
          var rightGapStart = clamp(other.x + SHIELD_HALF_W, CORE_LEFT, CORE_RIGHT);
          var rightGapEnd = CORE_RIGHT;
          var leftGapW = leftGapEnd - leftGapStart;
          var rightGapW = rightGapEnd - rightGapStart;

          var guardX;
          if (leftGapW > rightGapW + 4) {
            guardX = (leftGapStart + leftGapEnd) * 0.5;
          } else if (rightGapW > leftGapW + 4) {
            guardX = (rightGapStart + rightGapEnd) * 0.5;
          } else {
            guardX = i === 0 ? (CORE_CX - 34) : (CORE_CX + 34);
          }
          sh.targetX = clamp(guardX, SHIELD_MIN_X, SHIELD_MAX_X);
        }
      }
    }

    function updateShieldMotion(dt) {
      for (var i = 0; i < 2; i++) {
        var sh = shields[i];
        var isBot = isOwnerBot(sh.ownerId, i);
        var diff = getOwnerDifficulty(sh.ownerId);
        var maxSpeed = isBot
          ? (diff === 'hard' ? 255 : diff === 'normal' ? 185 : 130)
          : 560;

        var dx = sh.targetX - sh.x;
        var step = maxSpeed * dt;
        var prevX = sh.x;
        if (Math.abs(dx) <= step) {
          sh.x = sh.targetX;
        } else {
          sh.x += (dx > 0 ? 1 : -1) * step;
        }
        sh.x = clamp(sh.x, SHIELD_MIN_X, SHIELD_MAX_X);
        sh.vx = dt > 0.0001 ? (sh.x - prevX) / dt : 0;

        if (sh.flash > 0) sh.flash = Math.max(0, sh.flash - dt * 3.4);
      }
    }

    function updateProjectiles(dt, authoritative) {
      var minX = INNER_L + PROJ_RADIUS;
      var maxX = INNER_R - PROJ_RADIUS;

      for (var i = projectiles.length - 1; i >= 0; i--) {
        var pr = projectiles[i];
        pr.age += dt;
        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 8) pr.trail.shift();

        var prevY = pr.y;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        // Side castle wall ricochet (bank shots!)
        if (pr.x < minX) {
          pr.x = minX + (minX - pr.x);
          pr.vx = Math.abs(pr.vx);
          pr.bounces++;
          spawnLocalSparks(INNER_L + 3, pr.y, '#00F0FF', 5, 70);
          if (pr.bounces > MAX_BOUNCES) {
            projectiles.splice(i, 1);
            continue;
          }
        } else if (pr.x > maxX) {
          pr.x = maxX - (pr.x - maxX);
          pr.vx = -Math.abs(pr.vx);
          pr.bounces++;
          spawnLocalSparks(INNER_R - 3, pr.y, '#00F0FF', 5, 70);
          if (pr.bounces > MAX_BOUNCES) {
            projectiles.splice(i, 1);
            continue;
          }
        }

        if (!authoritative) {
          if (pr.y < INNER_T - 12 || pr.y > INNER_B + 12) {
            projectiles.splice(i, 1);
          }
          continue;
        }

        // 1. Check collision with Energy Shields
        var blocked = false;
        for (var s = 0; s < 2; s++) {
          var sh = shields[s];
          var shTop = sh.y - SHIELD_HALF_H - pr.r;
          var shBot = sh.y + SHIELD_HALF_H + pr.r;
          var crossed = (prevY >= shTop && pr.y <= shBot) || (pr.y >= shTop && pr.y <= shBot);
          if (crossed && Math.abs(pr.x - sh.x) <= (SHIELD_HALF_W + pr.r + 1)) {
            blocked = true;
            sh.flash = 1.0;
            sh.blockCount++;
            var defTeam = getDefendingTeam();
            awardTeamPoints(defTeam, SHIELD_BLOCK_POINTS, sh.ownerId, pr.x, sh.y, '+12 BLOK!');
            spawnLocalSparks(pr.x, sh.y, TEAM_COLORS[defTeam].main, 14, 150);
            spawnLocalSparks(pr.x, sh.y, '#FFFFFF', 6, 100);
            if (api && api.sfx && typeof api.sfx.good === 'function') {
              api.sfx.good();
            }
            if (api && typeof api.shake === 'function') {
              api.shake(4);
            }
            pushEvent({
              type: 'block',
              seat: s,
              x: Math.round(pr.x),
              y: Math.round(sh.y),
              team: defTeam,
              ownerId: sh.ownerId
            });
            projectiles.splice(i, 1);
            break;
          }
        }
        if (blocked) continue;

        // 2. Check collision with Castle Core
        var coreTop = CORE_CY - CORE_HALF_H - pr.r;
        var coreBot = CORE_CY + CORE_HALF_H + pr.r;
        if (pr.y <= coreBot && pr.y >= coreTop && pr.x >= (CORE_LEFT - pr.r) && pr.x <= (CORE_RIGHT + pr.r)) {
          var atkTeam = getAttackingTeam();
          coreFlash = 1.0;
          coreDamageRings.push({ r: 16, alpha: 1.0, color: TEAM_COLORS[atkTeam].main });
          awardTeamPoints(atkTeam, CORE_HIT_POINTS, pr.ownerId, pr.x, CORE_CY, '+20 \u00c7EK\u0130RDEK!');
          spawnLocalSparks(pr.x, CORE_CY, '#FFE600', 16, 180);
          spawnLocalSparks(pr.x, CORE_CY, TEAM_COLORS[atkTeam].main, 14, 150);
          if (api && api.sfx && typeof api.sfx.combo === 'function') {
            api.sfx.combo(4);
          }
          if (api && typeof api.shake === 'function') {
            api.shake(9);
          }
          pushEvent({
            type: 'coreHit',
            x: Math.round(pr.x),
            y: CORE_CY,
            team: atkTeam,
            ownerId: pr.ownerId
          });
          projectiles.splice(i, 1);
          continue;
        }

        // 3. Upper castle wall miss
        if (pr.y < INNER_T + 8) {
          spawnLocalSparks(pr.x, INNER_T + 10, '#6E78A8', 7, 75);
          if (api && api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
          projectiles.splice(i, 1);
          continue;
        }

        if (pr.y > INNER_B + 16) {
          projectiles.splice(i, 1);
        }
      }
    }

    function triggerHalftimeSwap() {
      swapTriggered = true;
      half = 2;
      swapPauseTimer = SWAP_PAUSE_DUR;
      swapBannerTimer = SWAP_BANNER_DUR;
      projectiles = [];
      pointerState.active = false;
      pointerState.mode = null;

      assignEquipmentOwners();

      shields[0].x = 132;
      shields[0].targetX = 132;
      shields[0].flash = 1.0;
      shields[1].x = 228;
      shields[1].targetX = 228;
      shields[1].flash = 1.0;

      catapults[0].cooldown = 0;
      catapults[0].recoil = 0;
      catapults[0].aiming = false;
      catapults[0].queuedShot = null;
      catapults[0].botFireTimer = 0.5;
      catapults[1].cooldown = 0;
      catapults[1].recoil = 0;
      catapults[1].aiming = false;
      catapults[1].queuedShot = null;
      catapults[1].botFireTimer = 0.85;

      coreFlash = 1.0;
      coreDamageRings.push({ r: 14, alpha: 1.0, color: '#FFE600' });
      spawnLocalSparks(180, 260, '#FFE600', 22, 180);
      spawnLocalSparks(180, CORE_CY, TEAM_COLORS[getDefendingTeam()].main, 16, 140);

      if (api && api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }
      if (api && typeof api.burst === 'function') {
        api.burst(180, 250, '#FFE600', 20);
      }
      if (api && typeof api.shake === 'function') {
        api.shake(8);
      }
      pushEvent({ type: 'halftime' });
    }

    function computeAimFromPointer(cat, downX, downY, curX, curY) {
      var dragDx = curX - downX;
      var dragDy = curY - downY;
      var dragDist = Math.sqrt(dragDx * dragDx + dragDy * dragDy);

      // Slingshot pullback mode: dragging downward/back by >= 14px
      if (dragDist >= 14 && dragDy > 10) {
        var pullDx = downX - curX;
        var pullDy = downY - curY;
        var ang = Math.atan2(pullDy, pullDx);
        ang = clamp(ang, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
        var power = clamp((dragDist - 14) / 86, 0, 1);
        var speed = PROJ_SPEED_MIN + (PROJ_SPEED_MAX - PROJ_SPEED_MIN) * power;
        return { angle: ang, speed: speed, slingshot: true, power: power };
      }

      // Direct aim / tap-at-gap mode: aim straight from catapult toward touch point
      var aimTargetY = Math.min(curY, cat.y - 38);
      var directAng = Math.atan2(aimTargetY - cat.y, curX - cat.x);
      directAng = clamp(directAng, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
      return { angle: directAng, speed: PROJ_SPEED_TAP, slingshot: false, power: 0.65 };
    }

    function applyRemoteAction(playerId, action) {
      if (!action || typeof action !== 'object') return;
      if (swapPauseTimer > 0) return;
      var p = findPlayer(playerId);
      if (!p) return;
      var role = getPlayerRole(p);

      if (action.type === 'shield' && role === 'defender') {
        var sh = getShieldForPlayer(playerId);
        if (sh) {
          sh.targetX = clamp(Number(action.x) || 180, SHIELD_MIN_X, SHIELD_MAX_X);
        }
      } else if (action.type === 'aim' && role === 'attacker') {
        var catA = getCatapultForPlayer(playerId);
        if (catA) {
          catA.angle = clamp(Number(action.angle) || -Math.PI / 2, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
          catA.aiming = Boolean(action.aiming);
        }
      } else if (action.type === 'fire' && role === 'attacker') {
        var catF = getCatapultForPlayer(playerId);
        if (catF) {
          var fAng = clamp(Number(action.angle) || catF.angle, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
          var fSpd = clamp(Number(action.speed) || PROJ_SPEED_TAP, PROJ_SPEED_MIN, PROJ_SPEED_MAX);
          if (catF.cooldown <= 0.001) {
            fireCatapult(catF, fAng, fSpd, playerId);
          } else if (catF.cooldown <= 0.18) {
            catF.queuedShot = { angle: fAng, speed: fSpd, ownerId: playerId };
          }
        }
      }
    }

    function sendNetAction(actionObj, forceImmediate) {
      if (!api || api.isHost || typeof api.sendAction !== 'function') return;
      var now = animTime;
      if (!forceImmediate && (now - lastActionSentAt) < 0.035) return;
      lastActionSentAt = now;
      api.sendAction(actionObj);
    }

    function broadcastStateSnapshot() {
      if (!api || !api.isHost || typeof api.broadcastPublic !== 'function') return;
      var pList = [];
      for (var i = 0; i < projectiles.length; i++) {
        var pr = projectiles[i];
        pList.push([
          pr.id,
          Math.round(pr.x * 10) / 10,
          Math.round(pr.y * 10) / 10,
          Math.round(pr.vx),
          Math.round(pr.vy),
          pr.team === TEAM_BLUE ? 0 : 1,
          pr.bounces
        ]);
      }

      var stats = [];
      for (var k = 0; k < players.length; k++) {
        stats.push([players[k].id, players[k].score, players[k].hits, players[k].blocks]);
      }

      api.broadcastPublic({
        half: half,
        swapPause: Math.round(swapPauseTimer * 100) / 100,
        swapBanner: Math.round(swapBannerTimer * 100) / 100,
        bs: teamScores.blue,
        rs: teamScores.red,
        sh: [
          [Math.round(shields[0].x), Math.round(shields[0].targetX), Math.round(shields[0].flash * 100) / 100],
          [Math.round(shields[1].x), Math.round(shields[1].targetX), Math.round(shields[1].flash * 100) / 100]
        ],
        ct: [
          [Math.round(catapults[0].angle * 100) / 100, Math.round(catapults[0].cooldown * 100) / 100, catapults[0].aiming ? 1 : 0],
          [Math.round(catapults[1].angle * 100) / 100, Math.round(catapults[1].cooldown * 100) / 100, catapults[1].aiming ? 1 : 0]
        ],
        pr: pList,
        st: stats,
        ev: pendingEvents.slice()
      });
      pendingEvents = [];
    }

    // ------------------------------------------------------------------
    // RENDERING HELPERS (32-bit Modern Pixel Art - Piksel Kale)
    // ------------------------------------------------------------------
    function drawTopBanner(ctx) {
      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#121324', '#3E4782', '#070812');

      var atkTeam = getAttackingTeam();
      var blueRole = atkTeam === TEAM_BLUE ? 'SALDIR' : 'SAVUN';
      var redRole = atkTeam === TEAM_RED ? 'SALDIR' : 'SAVUN';

      // Blue Team left panel (x: 16..118, y: 15..63)
      var blueBorder = atkTeam === TEAM_BLUE ? '#00F0FF' : '#24667A';
      drawBox(ctx, 16, 15, 102, 48, '#0D1E2E', blueBorder, null);
      drawText(ctx, 'MAV\u0130 ' + teamScores.blue, 67, 30, 12, '#00F0FF', 'center', '#0B0C18');
      drawText(ctx, blueRole, 67, 49, 9, atkTeam === TEAM_BLUE ? '#FFE600' : '#8CF8FF', 'center', '#0B0C18');

      // Center Phase & Timer Pill (x: 122..238, y: 15..63)
      var phaseLabel = swapBannerTimer > 0 ? 'DEVRE ARASI!' : (half === 1 ? '1. DEVRE' : '2. DEVRE');
      var phaseCol = swapBannerTimer > 0 ? '#FFE600' : '#F4F6FF';
      var centerBorder = swapBannerTimer > 0 ? '#FFE600' : '#4C5696';
      drawBox(ctx, 122, 15, 116, 48, '#1B1E38', centerBorder, null);
      drawText(ctx, phaseLabel, 180, 29, 10, phaseCol, 'center', '#0B0C18');

      var lp = getLocalPlayer();
      var lpRole = getPlayerRole(lp);
      var subText;
      var subColor;
      if (half === 1 && timeLeft > HALFTIME_SEC) {
        var toSwap = Math.max(1, Math.ceil(timeLeft - HALFTIME_SEC));
        subText = 'DE\u011e\u0130\u015e\u0130M: ' + toSwap + 'sn';
        subColor = toSwap <= 5 ? '#FFE600' : '#9AA6D6';
      } else {
        subText = lpRole === 'attacker' ? 'SEN: SALDIRGAN' : 'SEN: SAVUNMACI';
        subColor = lpRole === 'attacker' ? '#FF9933' : '#00FF9D';
      }
      drawText(ctx, subText, 180, 49, 8.5, subColor, 'center', '#0B0C18');

      // Red Team right panel (x: 242..344, y: 15..63)
      var redBorder = atkTeam === TEAM_RED ? '#FF3366' : '#7A223B';
      drawBox(ctx, 242, 15, 102, 48, '#2B101E', redBorder, null);
      drawText(ctx, 'KRM ' + teamScores.red, 293, 30, 12, '#FF3366', 'center', '#0B0C18');
      drawText(ctx, redRole, 293, 49, 9, atkTeam === TEAM_RED ? '#FFE600' : '#FF8AA8', 'center', '#0B0C18');
    }

    function drawCastleArenaBackground(ctx) {
      var defTeam = getDefendingTeam();
      var defColors = TEAM_COLORS[defTeam];

      // Outer pixel arena border
      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#121324', '#3E4782', '#070812');

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      // Night sky behind top castle battlements (y: 77..152)
      ctx.fillStyle = '#0D1024';
      ctx.fillRect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, 78);

      // Twinkling pixel stars above the fortress
      for (var s = 0; s < bgStars.length; s++) {
        var st = bgStars[s];
        var alpha = 0.35 + 0.55 * Math.abs(Math.sin(animTime * 2.2 + st.phase));
        ctx.fillStyle = 'rgba(244, 246, 255, ' + alpha.toFixed(2) + ')';
        ctx.fillRect(st.x, st.y, st.size, st.size);
      }

      // Castle courtyard stone floor (y: 146..505)
      ctx.fillStyle = '#15182E';
      ctx.fillRect(ARENA_X + 3, 146, ARENA_W - 6, 360);

      // Crisp pixel flagstone tile grid
      ctx.fillStyle = '#1B1F3B';
      for (var gy = 152; gy < 498; gy += 24) {
        var rowOff = ((gy / 24) % 2) * 18;
        for (var gx = INNER_L + rowOff; gx < INNER_R - 8; gx += 36) {
          ctx.fillRect(gx, gy, 32, 20);
        }
      }

      // Subtle glowing moat/siege divider line between defense & battlefield
      ctx.fillStyle = '#252B4F';
      ctx.fillRect(INNER_L, 226, INNER_R - INNER_L, 4);
      for (var dx = INNER_L + 4; dx < INNER_R - 4; dx += 16) {
        ctx.fillStyle = defColors.dark;
        ctx.fillRect(dx, 227, 8, 2);
      }

      // Left & Right Stone Fortress Side Walls (bouncers!)
      ctx.fillStyle = '#262C4F';
      ctx.fillRect(ARENA_X + 3, ARENA_Y + 3, 6, ARENA_H - 6);
      ctx.fillRect(ARENA_X + ARENA_W - 9, ARENA_Y + 3, 6, ARENA_H - 6);
      // Brick bevel highlights on side walls
      for (var wy = ARENA_Y + 8; wy < ARENA_Y + ARENA_H - 8; wy += 16) {
        ctx.fillStyle = '#424D82';
        ctx.fillRect(ARENA_X + 4, wy, 3, 8);
        ctx.fillRect(ARENA_X + ARENA_W - 7, wy, 3, 8);
      }

      // Upper Castle Rampart & Battlements (y: 122..152)
      ctx.fillStyle = '#23284A';
      ctx.fillRect(INNER_L, 126, INNER_R - INNER_L, 24);
      ctx.fillStyle = '#333A68';
      ctx.fillRect(INNER_L, 126, INNER_R - INNER_L, 4);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(INNER_L, 148, INNER_R - INNER_L, 3);

      // Left & Right Corner Castle Towers
      var towers = [INNER_L + 4, INNER_R - 42];
      for (var t = 0; t < 2; t++) {
        var tx = towers[t];
        ctx.fillStyle = '#29305A';
        ctx.fillRect(tx, 84, 38, 66);
        ctx.fillStyle = '#3D4780';
        ctx.fillRect(tx + 2, 86, 34, 4);
        // Crenellations on tower top
        ctx.fillStyle = '#29305A';
        ctx.fillRect(tx, 79, 10, 7);
        ctx.fillRect(tx + 14, 79, 10, 7);
        ctx.fillRect(tx + 28, 79, 10, 7);
        // Team-colored glowing tower banner
        ctx.fillStyle = defColors.main;
        ctx.fillRect(tx + 14, 98, 10, 22);
        ctx.fillStyle = defColors.light;
        ctx.fillRect(tx + 17, 101, 4, 14);
        // Flickering pixel torch on tower base
        var flicker = Math.sin(animTime * 14 + t * 2.7) > 0 ? 1 : 0;
        ctx.fillStyle = '#FF9933';
        ctx.fillRect(tx + 16, 130 - flicker, 6, 7 + flicker);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(tx + 17, 132 - flicker, 4, 4);
      }

      // Shield Guide Rails (y = SHIELD_Y[0] and SHIELD_Y[1])
      for (var r = 0; r < 2; r++) {
        var ry = SHIELD_Y[r];
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(INNER_L + 4, ry - 2, INNER_R - INNER_L - 8, 4);
        for (var rx = INNER_L + 10; rx < INNER_R - 10; rx += 12) {
          ctx.fillStyle = defColors.dark;
          ctx.fillRect(rx, ry - 1, 5, 2);
        }
      }

      // Siege Ground Platform at bottom (y: 416..502)
      var atkColors = TEAM_COLORS[getAttackingTeam()];
      ctx.fillStyle = '#181C36';
      ctx.fillRect(INNER_L, 416, INNER_R - INNER_L, 86);
      ctx.fillStyle = atkColors.dark;
      ctx.fillRect(INNER_L, 416, INNER_R - INNER_L, 3);

      ctx.restore();
    }

    function drawCastleCore(ctx) {
      var defTeam = getDefendingTeam();
      var dc = TEAM_COLORS[defTeam];
      var pulse = Math.sin(corePulse * 4.5) * 3;
      var flash = coreFlash > 0.05;

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      // Core outer aura glow
      ctx.fillStyle = flash ? 'rgba(255, 230, 0, 0.35)' : (defTeam === TEAM_BLUE ? 'rgba(0, 240, 255, 0.16)' : 'rgba(255, 51, 102, 0.18)');
      ctx.fillRect(
        Math.round(CORE_LEFT - 8 - pulse * 0.5),
        Math.round(CORE_CY - CORE_HALF_H - 6 - pulse * 0.3),
        Math.round(CORE_HALF_W * 2 + 16 + pulse),
        Math.round(CORE_HALF_H * 2 + 12 + pulse * 0.6)
      );

      // Armored shrine base around the glowing core
      var boxFill = flash ? '#FFF4B8' : dc.deep;
      var boxBorder = flash ? '#FFE600' : dc.main;
      drawBox(ctx, CORE_LEFT, CORE_CY - CORE_HALF_H, CORE_HALF_W * 2, CORE_HALF_H * 2, boxFill, boxBorder, '#0B0C18');

      // Animated pixel energy core interior bars
      var barW = Math.round(CORE_HALF_W * 2 - 14);
      ctx.fillStyle = flash ? '#FFFFFF' : dc.dark;
      ctx.fillRect(CORE_LEFT + 7, CORE_CY - 12, barW, 24);

      // Glowing crystal chevron energy segments
      var segColor = flash ? '#FFE600' : dc.main;
      var hiColor = flash ? '#FFFFFF' : dc.light;
      var scan = Math.floor(animTime * 28) % 16;
      for (var sx = CORE_LEFT + 10; sx < CORE_RIGHT - 14; sx += 16) {
        ctx.fillStyle = segColor;
        ctx.fillRect(sx, CORE_CY - 9, 10, 18);
        ctx.fillStyle = hiColor;
        ctx.fillRect(sx + 2, CORE_CY - 6 + ((sx + scan) % 4), 4, 8);
      }

      // Center diamond pixel crystal crest
      var crestPalette = {
        K: '#0B0C18',
        W: flash ? '#FFFFFF' : '#F4F6FF',
        C: flash ? '#FFE600' : dc.main
      };
      drawPixelSprite(ctx, SPRITE_CORE_CREST.rows, crestPalette, CORE_CX, CORE_CY, 3);

      // Core label above shrine
      drawText(ctx, 'KALE \u00c7EK\u0130RDE\u011e\u0130 (+20)', CORE_CX, 87, 8, flash ? '#FFE600' : dc.light, 'center', '#0B0C18');

      // Expanding hit rings
      for (var ri = 0; ri < coreDamageRings.length; ri++) {
        var ring = coreDamageRings[ri];
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = clamp(ring.alpha, 0, 1);
        ctx.lineWidth = 3;
        ctx.strokeRect(
          Math.round(CORE_CX - CORE_HALF_W - ring.r * 0.6),
          Math.round(CORE_CY - CORE_HALF_H - ring.r * 0.35),
          Math.round(CORE_HALF_W * 2 + ring.r * 1.2),
          Math.round(CORE_HALF_H * 2 + ring.r * 0.7)
        );
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    function drawShields(ctx) {
      var defTeam = getDefendingTeam();
      var dc = TEAM_COLORS[defTeam];
      var lp = getLocalPlayer();

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      for (var i = 0; i < 2; i++) {
        var sh = shields[i];
        var sx = Math.round(sh.x - SHIELD_HALF_W);
        var sy = Math.round(sh.y - SHIELD_HALF_H);
        var isMine = lp && getPlayerRole(lp) === 'defender' && sh.ownerId === lp.id;
        var flash = sh.flash > 0.08;

        // Soft shield aura
        ctx.fillStyle = flash
          ? 'rgba(255, 255, 255, 0.45)'
          : (isMine ? 'rgba(255, 230, 0, 0.25)' : (defTeam === TEAM_BLUE ? 'rgba(0, 240, 255, 0.22)' : 'rgba(255, 51, 102, 0.22)'));
        ctx.fillRect(sx - 3, sy - 3, SHIELD_W + 6, SHIELD_H + 6);

        // Shield body
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(sx, sy, SHIELD_W, SHIELD_H);

        // Neon energy bar
        ctx.fillStyle = flash ? '#FFFFFF' : dc.main;
        ctx.fillRect(sx + 2, sy + 2, SHIELD_W - 4, SHIELD_H - 4);

        // Inner bright plasma core line
        ctx.fillStyle = flash ? '#FFE600' : '#F4F6FF';
        ctx.fillRect(sx + 8, sy + 5, SHIELD_W - 16, 4);

        // Armored pixel end-caps
        ctx.fillStyle = isMine ? '#FFE600' : '#7B88BD';
        ctx.fillRect(sx + 1, sy + 1, 7, SHIELD_H - 2);
        ctx.fillRect(sx + SHIELD_W - 8, sy + 1, 7, SHIELD_H - 2);
        ctx.fillStyle = '#1B1E38';
        ctx.fillRect(sx + 3, sy + 4, 3, SHIELD_H - 8);
        ctx.fillRect(sx + SHIELD_W - 6, sy + 4, 3, SHIELD_H - 8);

        // Owner tag pill
        var owner = findPlayer(sh.ownerId);
        var tag = isMine ? 'SEN' : (owner ? owner.name.slice(0, 5) : ('K' + (i + 1)));
        var tagY = i === 0 ? (sy - 8) : (sy + SHIELD_H + 9);
        drawText(ctx, tag, sh.x, tagY, 7.5, isMine ? '#FFE600' : dc.light, 'center', '#0B0C18');
      }

      ctx.restore();
    }

    function drawTrajectoryPreview(ctx, cat, angle, color) {
      var x = cat.x + Math.cos(angle) * 18;
      var y = cat.y + Math.sin(angle) * 18;
      var vx = Math.cos(angle);
      var vy = Math.sin(angle);
      var minX = INNER_L + PROJ_RADIUS;
      var maxX = INNER_R - PROJ_RADIUS;
      var step = 12;
      var bounces = 0;

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      for (var d = 0; d < 28; d++) {
        x += vx * step;
        y += vy * step;
        if (x < minX) {
          x = minX + (minX - x);
          vx = Math.abs(vx);
          bounces++;
        } else if (x > maxX) {
          x = maxX - (x - maxX);
          vx = -Math.abs(vx);
          bounces++;
        }
        if (y < CORE_CY - 8 || bounces > 1) break;
        var alpha = Math.max(0.18, 0.92 - d * 0.028);
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        var dotSz = d % 2 === 0 ? 4 : 3;
        ctx.fillRect(Math.round(x - dotSz / 2), Math.round(y - dotSz / 2), dotSz, dotSz);
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    }

    function drawCatapults(ctx) {
      var atkTeam = getAttackingTeam();
      var ac = TEAM_COLORS[atkTeam];
      var lp = getLocalPlayer();

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      for (var i = 0; i < 2; i++) {
        var cat = catapults[i];
        var isMine = lp && getPlayerRole(lp) === 'attacker' && cat.ownerId === lp.id;
        var ready = cat.cooldown <= 0.001;
        var chargeFrac = ready ? 1 : clamp(1 - cat.cooldown / FIRE_COOLDOWN, 0, 1);

        // Draw aim trajectory preview for local attacker while aiming or ready
        if (isMine && swapPauseTimer <= 0) {
          var previewAng = pointerState.active && pointerState.mode === 'aim' ? pointerState.angle : cat.angle;
          drawTrajectoryPreview(ctx, cat, previewAng, pointerState.active ? '#FFE600' : ac.main);
        }

        // Catapult Stone/Wood Base
        var bx = Math.round(cat.x - 24);
        var by = Math.round(cat.y - 8);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(bx - 2, by - 2, 52, 26);
        ctx.fillStyle = '#382B42';
        ctx.fillRect(bx, by, 48, 22);
        // Team neon accent trim on chassis
        ctx.fillStyle = isMine ? '#FFE600' : ac.main;
        ctx.fillRect(bx + 2, by + 2, 44, 4);

        // Pixel Wheels
        ctx.fillStyle = '#1B1E38';
        ctx.fillRect(bx - 4, by + 6, 8, 16);
        ctx.fillRect(bx + 44, by + 6, 8, 16);
        ctx.fillStyle = '#7E8BC2';
        ctx.fillRect(bx - 2, by + 10, 4, 8);
        ctx.fillRect(bx + 46, by + 10, 4, 8);

        // Rotating Catapult Arm & Neon Payload Cup
        var recoilOffset = cat.recoil * 6;
        var armLen = 22 - recoilOffset;
        var tipX = cat.x + Math.cos(cat.angle) * armLen;
        var tipY = cat.y + Math.sin(cat.angle) * armLen;

        ctx.strokeStyle = '#0B0C18';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(Math.round(cat.x), Math.round(cat.y));
        ctx.lineTo(Math.round(tipX), Math.round(tipY));
        ctx.stroke();

        ctx.strokeStyle = '#B88958';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(Math.round(cat.x), Math.round(cat.y));
        ctx.lineTo(Math.round(tipX), Math.round(tipY));
        ctx.stroke();

        // Center pivot bolt
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(Math.round(cat.x - 4), Math.round(cat.y - 4), 8, 8);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(Math.round(cat.x - 2), Math.round(cat.y - 2), 4, 4);

        // Loaded Fireball in cup when ready
        if (ready) {
          ctx.fillStyle = ac.main;
          ctx.fillRect(Math.round(tipX - 6), Math.round(tipY - 6), 12, 12);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(Math.round(tipX - 4), Math.round(tipY - 4), 8, 8);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(Math.round(tipX - 2), Math.round(tipY - 2), 4, 4);
        } else {
          ctx.fillStyle = '#2B3154';
          ctx.fillRect(Math.round(tipX - 4), Math.round(tipY - 4), 8, 8);
        }

        // 0.85s Cooldown Charge Bar beneath catapult
        var barX = Math.round(cat.x - 26);
        var barY = Math.round(cat.y + 18);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(barX, barY, 52, 8);
        ctx.fillStyle = ready ? '#00FF9D' : '#FF9933';
        ctx.fillRect(barX + 2, barY + 2, Math.round(48 * chargeFrac), 4);

        // Owner label
        var owner = findPlayer(cat.ownerId);
        var cTag = isMine ? (ready ? 'SEN (HAZIR)' : 'DOLUYOR...') : (owner ? owner.name.slice(0, 6) : ('M' + (i + 1)));
        drawText(ctx, cTag, cat.x, barY + 16, 8, isMine ? '#FFE600' : ac.light, 'center', '#0B0C18');
      }

      // Draw pullback slingshot elastic indicator when dragging in slingshot mode
      if (pointerState.active && pointerState.mode === 'aim' && pointerState.slingshot) {
        ctx.strokeStyle = '#FFE600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.round(pointerState.downX), Math.round(pointerState.downY));
        ctx.lineTo(Math.round(pointerState.curX), Math.round(pointerState.curY));
        ctx.stroke();

        ctx.fillStyle = '#FFE600';
        ctx.fillRect(Math.round(pointerState.downX - 4), Math.round(pointerState.downY - 4), 8, 8);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(Math.round(pointerState.curX - 5), Math.round(pointerState.curY - 5), 10, 10);
      }

      ctx.restore();
    }

    function drawProjectiles(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      for (var i = 0; i < projectiles.length; i++) {
        var pr = projectiles[i];
        var tc = TEAM_COLORS[pr.team] || TEAM_COLORS.blue;

        // Pixel flame trail
        for (var t = 0; t < pr.trail.length; t++) {
          var pt = pr.trail[t];
          var frac = (t + 1) / (pr.trail.length + 1);
          var sz = Math.max(3, Math.round(frac * 10));
          ctx.fillStyle = t % 2 === 0 ? '#FF9933' : tc.main;
          ctx.globalAlpha = frac * 0.65;
          ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
        }
        ctx.globalAlpha = 1;

        // Outer fiery pixel glow
        ctx.fillStyle = pr.team === TEAM_BLUE ? 'rgba(0, 240, 255, 0.28)' : 'rgba(255, 51, 102, 0.3)';
        ctx.fillRect(Math.round(pr.x - 11), Math.round(pr.y - 11), 22, 22);

        // 10x10 Pixel Fireball / Neon Rock Sprite (2px per pixel = 20x20)
        var firePal = {
          O: '#FF9933',
          Y: '#FFE600',
          W: '#FFFFFF',
          C: tc.main
        };
        drawPixelSprite(ctx, SPRITE_FIREBALL.rows, firePal, pr.x, pr.y, 2);
      }

      ctx.restore();
    }

    function drawLocalParticles(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      for (var i = 0; i < localParticles.length; i++) {
        var pt = localParticles[i];
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    function drawLocalControlHint(ctx) {
      var lp = getLocalPlayer();
      if (!lp) return;
      var role = getPlayerRole(lp);

      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X + 3, ARENA_Y + 3, ARENA_W - 6, ARENA_H - 6);
      ctx.clip();

      if (role === 'defender') {
        var myShield = getShieldForPlayer(lp.id);
        var dc = TEAM_COLORS[getDefendingTeam()];
        // Crisp mobile touch slider track at bottom of playfield so thumb never hides shield
        drawBox(ctx, 26, 474, 308, 24, '#0D1024', dc.main, null);
        drawText(ctx, '\u25c0  KALKANINI KAYDIR  \u25b6', 180, 486, 8.5, '#FFE600', 'center', '#0B0C18');
        if (myShield) {
          var knobX = clamp(myShield.x, 42, 318);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(Math.round(knobX - 14), 477, 28, 4);
          ctx.fillRect(Math.round(knobX - 14), 491, 28, 4);
        }
      } else {
        drawText(ctx, 'GER\u0130 \u00c7EK VEYA BO\u015eLU\u011eA DOKUN!', 180, 492, 8.5, '#FFE600', 'center', '#0B0C18');
      }

      ctx.restore();
    }

    function drawHalftimeOverlay(ctx) {
      if (swapBannerTimer <= 0) return;
      var lp = getLocalPlayer();
      var newRole = getPlayerRole(lp);
      var atkCol = TEAM_COLORS[getAttackingTeam()];
      var defCol = TEAM_COLORS[getDefendingTeam()];

      var alpha = swapBannerTimer < 0.4 ? (swapBannerTimer / 0.4) : 1;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);

      drawBox(ctx, 32, 232, 296, 120, '#121324', '#FFE600', '#070812');
      drawText(ctx, 'DEVRE ARASI!', 180, 256, 18, '#FFE600', 'center', '#0B0C18');
      drawText(ctx, 'ROLLER DE\u011e\u0130\u015eT\u0130!', 180, 280, 12, '#F4F6FF', 'center', '#0B0C18');
      drawText(ctx, atkCol.label + ' SALDIRI  \u2022  ' + defCol.label + ' SAVUNMA', 180, 304, 9, '#00FF9D', 'center', '#0B0C18');
      var myMsg = newRole === 'attacker' ? '\u015e\u0130MD\u0130 SALDIRGANSIN!' : '\u015e\u0130MD\u0130 SAVUNMACISIN!';
      drawText(ctx, myMsg, 180, 330, 11, newRole === 'attacker' ? '#FF9933' : '#00F0FF', 'center', '#0B0C18');

      ctx.restore();
    }

    function drawPlayerCards(ctx) {
      var atkTeam = getAttackingTeam();
      var count = Math.min(4, players.length);

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP_X;
        var p = i < count ? players[i] : null;
        if (!p) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#121324', '#262C4F', '#070812');
          drawText(ctx, '---', cx + CARD_W / 2, CARD_Y + CARD_H / 2, 10, '#4C5696', 'center', '#0B0C18');
          continue;
        }

        var tc = TEAM_COLORS[p.team];
        var isAtk = p.team === atkTeam;
        var borderCol = p.isLocal ? '#FFE600' : tc.main;
        var fillCol = p.isLocal ? '#1D2242' : '#14172D';

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, fillCol, borderCol, '#070812');

        // Team accent bar inside card top
        ctx.fillStyle = tc.main;
        ctx.fillRect(cx + 4, CARD_Y + 4, CARD_W - 8, 4);

        // Role badge (>= 14px from top border 514)
        var roleTag = tc.short + '\u00b7' + (isAtk ? 'SLD' : 'SVN');
        drawText(ctx, roleTag, cx + CARD_W / 2, CARD_Y + 18, 8, isAtk ? '#FF9933' : '#00FF9D', 'center', '#0B0C18');

        // Pixel Avatar (26x26) via api.drawAvatar using p.avatarId
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, Math.round(cx + (CARD_W - 26) / 2), CARD_Y + 26, 26);
        } else {
          ctx.fillStyle = tc.main;
          ctx.fillRect(Math.round(cx + (CARD_W - 24) / 2), CARD_Y + 27, 24, 24);
        }

        // Truncated player name (<= 7 chars)
        var shortName = p.name.slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W / 2, CARD_Y + 64, 9, p.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

        // Live Score
        drawText(ctx, String(p.score), cx + CARD_W / 2, CARD_Y + 82, 13, tc.main, 'center', '#0B0C18');

        // Individual Hits / Blocks stat line (>= 14px from bottom border 626)
        var statStr = '\u2605' + p.hits + ' \u25c6' + p.blocks;
        drawText(ctx, statStr, cx + CARD_W / 2, CARD_Y + 98, 8, '#9AA6D6', 'center', '#0B0C18');
      }
    }

    // ------------------------------------------------------------------
    // PUBLIC INSTANCE INTERFACE
    // ------------------------------------------------------------------
    var instance = {
      start: function () {
        started = true;
        swapTriggered = false;
        half = 1;
        swapPauseTimer = 0;
        swapBannerTimer = 0;
        projectiles = [];
        assignEquipmentOwners();
        if (api && api.sfx && typeof api.sfx.start === 'function') {
          api.sfx.start();
        }
        if (api && api.isHost) {
          broadcastStateSnapshot();
        }
      },

      update: function (dt, tl) {
        if (destroyed) return;
        var safeDt = clamp(Number(dt) || 0.016, 0, 0.05);
        animTime += safeDt;
        corePulse += safeDt;

        if (typeof tl === 'number' && !isNaN(tl)) {
          timeLeft = Math.max(0, tl);
        }

        if (coreFlash > 0) coreFlash = Math.max(0, coreFlash - safeDt * 3.0);
        if (swapBannerTimer > 0) swapBannerTimer = Math.max(0, swapBannerTimer - safeDt);

        for (var r = coreDamageRings.length - 1; r >= 0; r--) {
          coreDamageRings[r].r += safeDt * 95;
          coreDamageRings[r].alpha -= safeDt * 2.2;
          if (coreDamageRings[r].alpha <= 0) coreDamageRings.splice(r, 1);
        }

        for (var pi = localParticles.length - 1; pi >= 0; pi--) {
          var pt = localParticles[pi];
          pt.x += pt.vx * safeDt;
          pt.y += pt.vy * safeDt;
          pt.vx *= 0.94;
          pt.vy *= 0.94;
          pt.life -= safeDt;
          if (pt.life <= 0) localParticles.splice(pi, 1);
        }

        // Update catapult cooldowns & recoil
        for (var c = 0; c < 2; c++) {
          var cat = catapults[c];
          if (cat.cooldown > 0) {
            cat.cooldown = Math.max(0, cat.cooldown - safeDt);
          }
          if (cat.recoil > 0) {
            cat.recoil = Math.max(0, cat.recoil - safeDt * 4.5);
          }
        }

        if (!started) return;

        var isHost = !api || api.isHost !== false;

        // Halftime check at 25s remaining
        if (isHost && !swapTriggered && timeLeft <= HALFTIME_SEC) {
          triggerHalftimeSwap();
          broadcastStateSnapshot();
        }

        if (swapPauseTimer > 0) {
          swapPauseTimer = Math.max(0, swapPauseTimer - safeDt);
          return;
        }

        if (isHost) {
          // Process buffered near-ready shots
          for (var q = 0; q < 2; q++) {
            var qCat = catapults[q];
            if (qCat.queuedShot && qCat.cooldown <= 0.001) {
              var qs = qCat.queuedShot;
              qCat.queuedShot = null;
              fireCatapult(qCat, qs.angle, qs.speed, qs.ownerId);
            }
          }

          updateAttackerBots(safeDt);
          updateDefenderBots(safeDt);
          updateShieldMotion(safeDt);
          updateProjectiles(safeDt, true);

          netSyncAccum += safeDt;
          if (netSyncAccum >= 0.055 || pendingEvents.length > 0) {
            netSyncAccum = 0;
            broadcastStateSnapshot();
          }
        } else {
          // Client smooth visual prediction between host snapshots
          updateShieldMotion(safeDt);
          updateProjectiles(safeDt, false);
        }
      },

      render: function (ctx) {
        if (!ctx) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;

        // Deep midnight backdrop
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        drawTopBanner(ctx);
        drawCastleArenaBackground(ctx);
        drawCastleCore(ctx);
        drawShields(ctx);
        drawCatapults(ctx);
        drawProjectiles(ctx);
        drawLocalParticles(ctx);
        drawLocalControlHint(ctx);
        drawHalftimeOverlay(ctx);
        drawPlayerCards(ctx);

        ctx.restore();
      },

      onPointerDown: function (x, y, playerId) {
        if (!started || destroyed || swapPauseTimer > 0) return;
        if (y < ARENA_Y || y > ARENA_Y + ARENA_H) return;

        var pid = playerId != null ? playerId : (api ? api.localPlayerId : null);
        var p = findPlayer(pid) || getLocalPlayer();
        if (!p) return;
        var role = getPlayerRole(p);

        pointerState.active = true;
        pointerState.downX = x;
        pointerState.downY = y;
        pointerState.curX = x;
        pointerState.curY = y;

        if (role === 'defender') {
          pointerState.mode = 'shield';
          var sh = getShieldForPlayer(p.id);
          var tx = clamp(x, SHIELD_MIN_X, SHIELD_MAX_X);
          if (sh) sh.targetX = tx;
          if (!api || api.isHost) {
            // Host already applied directly
          } else {
            sendNetAction({ type: 'shield', x: Math.round(tx) }, true);
          }
        } else {
          pointerState.mode = 'aim';
          var cat = getCatapultForPlayer(p.id);
          if (!cat) return;
          var aim = computeAimFromPointer(cat, x, y, x, y);
          pointerState.angle = aim.angle;
          pointerState.speed = aim.speed;
          pointerState.slingshot = aim.slingshot;
          cat.angle = aim.angle;
          cat.aiming = true;
          sendNetAction({ type: 'aim', angle: Math.round(aim.angle * 100) / 100, aiming: true }, false);
        }
      },

      onPointerMove: function (x, y, playerId) {
        if (!started || destroyed || !pointerState.active || swapPauseTimer > 0) return;

        var pid = playerId != null ? playerId : (api ? api.localPlayerId : null);
        var p = findPlayer(pid) || getLocalPlayer();
        if (!p) return;
        var role = getPlayerRole(p);

        pointerState.curX = x;
        pointerState.curY = y;

        if (pointerState.mode === 'shield' && role === 'defender') {
          var sh = getShieldForPlayer(p.id);
          var tx = clamp(x, SHIELD_MIN_X, SHIELD_MAX_X);
          if (sh) sh.targetX = tx;
          if (api && !api.isHost) {
            sendNetAction({ type: 'shield', x: Math.round(tx) }, false);
          }
        } else if (pointerState.mode === 'aim' && role === 'attacker') {
          var cat = getCatapultForPlayer(p.id);
          if (!cat) return;
          var aim = computeAimFromPointer(cat, pointerState.downX, pointerState.downY, x, y);
          pointerState.angle = aim.angle;
          pointerState.speed = aim.speed;
          pointerState.slingshot = aim.slingshot;
          cat.angle = aim.angle;
          cat.aiming = true;
          sendNetAction({ type: 'aim', angle: Math.round(aim.angle * 100) / 100, aiming: true }, false);
        }
      },

      onPointerUp: function (x, y, playerId) {
        if (!pointerState.active) return;
        var mode = pointerState.mode;
        var downX = pointerState.downX;
        var downY = pointerState.downY;
        pointerState.active = false;
        pointerState.mode = null;
        pointerState.slingshot = false;

        if (!started || destroyed || swapPauseTimer > 0) return;

        var pid = playerId != null ? playerId : (api ? api.localPlayerId : null);
        var p = findPlayer(pid) || getLocalPlayer();
        if (!p) return;

        if (mode === 'aim' && getPlayerRole(p) === 'attacker') {
          var cat = getCatapultForPlayer(p.id);
          if (!cat) return;
          var aim = computeAimFromPointer(cat, downX, downY, x, y);
          cat.angle = aim.angle;
          cat.aiming = false;

          if (!api || api.isHost) {
            if (cat.cooldown <= 0.001) {
              fireCatapult(cat, aim.angle, aim.speed, p.id);
            } else if (cat.cooldown <= 0.18) {
              cat.queuedShot = { angle: aim.angle, speed: aim.speed, ownerId: p.id };
            }
          } else {
            sendNetAction({
              type: 'fire',
              angle: Math.round(aim.angle * 1000) / 1000,
              speed: Math.round(aim.speed)
            }, true);
          }
        }
      },

      onRemoteAction: function (playerId, action) {
        if (!started || destroyed) return;
        if (api && !api.isHost) return;
        applyRemoteAction(playerId, action);
      },

      onPrivateData: function () {
        // Public asymmetric state; no secret private data needed
      },

      onPublicData: function (payload) {
        if (!payload || typeof payload !== 'object' || (api && api.isHost)) return;

        if (typeof payload.half === 'number' && payload.half !== half) {
          half = payload.half;
          swapTriggered = half >= 2;
          pointerState.active = false;
          pointerState.mode = null;
          assignEquipmentOwners();
        }
        if (typeof payload.swapPause === 'number') swapPauseTimer = payload.swapPause;
        if (typeof payload.swapBanner === 'number') swapBannerTimer = payload.swapBanner;
        if (typeof payload.bs === 'number') teamScores.blue = payload.bs;
        if (typeof payload.rs === 'number') teamScores.red = payload.rs;

        if (Array.isArray(payload.sh)) {
          var lp = getLocalPlayer();
          for (var s = 0; s < 2 && s < payload.sh.length; s++) {
            var sd = payload.sh[s];
            var isLocalDef = lp && getPlayerRole(lp) === 'defender' && shields[s].ownerId === lp.id;
            if (!isLocalDef || !pointerState.active) {
              shields[s].targetX = clamp(sd[1], SHIELD_MIN_X, SHIELD_MAX_X);
            }
            shields[s].x += (sd[0] - shields[s].x) * 0.55;
            shields[s].flash = Math.max(shields[s].flash, sd[2] || 0);
          }
        }

        if (Array.isArray(payload.ct)) {
          for (var c = 0; c < 2 && c < payload.ct.length; c++) {
            var cd = payload.ct[c];
            catapults[c].angle = cd[0];
            catapults[c].cooldown = cd[1];
            catapults[c].aiming = Boolean(cd[2]);
          }
        }

        if (Array.isArray(payload.pr)) {
          var synced = [];
          for (var p = 0; p < payload.pr.length; p++) {
            var item = payload.pr[p];
            var existing = null;
            for (var e = 0; e < projectiles.length; e++) {
              if (projectiles[e].id === item[0]) {
                existing = projectiles[e];
                break;
              }
            }
            synced.push({
              id: item[0],
              x: item[1],
              y: item[2],
              vx: item[3],
              vy: item[4],
              r: PROJ_RADIUS,
              team: item[5] === 0 ? TEAM_BLUE : TEAM_RED,
              bounces: item[6] || 0,
              trail: existing ? existing.trail : [],
              age: existing ? existing.age : 0
            });
          }
          projectiles = synced;
        }

        if (Array.isArray(payload.st)) {
          for (var k = 0; k < payload.st.length; k++) {
            var stRow = payload.st[k];
            var pl = findPlayer(stRow[0]);
            if (pl) {
              pl.score = stRow[1];
              pl.hits = stRow[2];
              pl.blocks = stRow[3];
              if (api && typeof api.setScore === 'function') {
                api.setScore(pl.id, pl.score);
              }
            }
          }
        }

        if (Array.isArray(payload.ev)) {
          for (var vi = 0; vi < payload.ev.length; vi++) {
            var ev = payload.ev[vi];
            if (ev.type === 'fire') {
              spawnLocalSparks(ev.x, ev.y, TEAM_COLORS[ev.team].main, 7, 90);
              if (api && api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
            } else if (ev.type === 'block') {
              spawnLocalSparks(ev.x, ev.y, TEAM_COLORS[ev.team].main, 12, 140);
              if (api && typeof api.burst === 'function') api.burst(ev.x, ev.y, TEAM_COLORS[ev.team].main, 10);
              if (api && typeof api.popup === 'function') api.popup(ev.x, ev.y, '+12 BLOK!', TEAM_COLORS[ev.team].main);
              if (api && api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
              if (api && typeof api.shake === 'function') api.shake(4);
            } else if (ev.type === 'coreHit') {
              coreFlash = 1.0;
              coreDamageRings.push({ r: 16, alpha: 1.0, color: TEAM_COLORS[ev.team].main });
              spawnLocalSparks(ev.x, ev.y, '#FFE600', 14, 160);
              if (api && typeof api.burst === 'function') api.burst(ev.x, ev.y, TEAM_COLORS[ev.team].main, 16);
              if (api && typeof api.popup === 'function') api.popup(ev.x, ev.y, '+20 \u00c7EK\u0130RDEK!', '#FFE600');
              if (api && api.sfx && typeof api.sfx.combo === 'function') api.sfx.combo(4);
              if (api && typeof api.shake === 'function') api.shake(9);
            } else if (ev.type === 'halftime') {
              coreFlash = 1.0;
              if (api && api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
              if (api && typeof api.shake === 'function') api.shake(8);
            }
          }
        }
      },

      onKeyDown: function (key) {
        if (!started || destroyed || swapPauseTimer > 0) return;
        var lp = getLocalPlayer();
        if (!lp) return;
        var role = getPlayerRole(lp);
        var k = String(key || '').toLowerCase();

        if (role === 'defender') {
          var sh = getShieldForPlayer(lp.id);
          if (!sh) return;
          var delta = 0;
          if (k === 'arrowleft' || k === 'a') delta = -26;
          if (k === 'arrowright' || k === 'd') delta = 26;
          if (delta !== 0) {
            sh.targetX = clamp(sh.targetX + delta, SHIELD_MIN_X, SHIELD_MAX_X);
            if (api && !api.isHost) {
              sendNetAction({ type: 'shield', x: Math.round(sh.targetX) }, true);
            }
          }
        } else {
          var cat = getCatapultForPlayer(lp.id);
          if (!cat) return;
          if (k === 'arrowleft' || k === 'a') {
            cat.angle = clamp(cat.angle - 0.12, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
            sendNetAction({ type: 'aim', angle: Math.round(cat.angle * 100) / 100, aiming: true }, false);
          } else if (k === 'arrowright' || k === 'd') {
            cat.angle = clamp(cat.angle + 0.12, MIN_AIM_ANGLE, MAX_AIM_ANGLE);
            sendNetAction({ type: 'aim', angle: Math.round(cat.angle * 100) / 100, aiming: true }, false);
          } else if (k === ' ' || k === 'space' || k === 'enter' || k === 'arrowup' || k === 'w') {
            if (!api || api.isHost) {
              if (cat.cooldown <= 0.001) {
                fireCatapult(cat, cat.angle, PROJ_SPEED_TAP, lp.id);
              }
            } else {
              sendNetAction({
                type: 'fire',
                angle: Math.round(cat.angle * 1000) / 1000,
                speed: PROJ_SPEED_TAP
              }, true);
            }
          }
        }
      },

      destroy: function () {
        destroyed = true;
        projectiles = [];
        localParticles = [];
        coreDamageRings = [];
        pointerState.active = false;
      }
    };

    return instance;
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
