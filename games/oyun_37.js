/* Lemon Interactive - Social Box
 * Mini Game 37: Çengel Yarışı (Fizik - Kanyon Sapan Sarkaç Yarışı)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'cengel-yarisi';
  var GAME_NUMBER = '37';
  var GAME_TITLE = '\u00c7engel Yar\u0131\u015f\u0131';
  var GAME_GENRE = 'Fizik';
  var GAME_CATEGORY = 'Fizik';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = 'Bas\u0131l\u0131 tutup kanca at, sarka\u00e7la sallan\u0131p b\u0131rakarak portala u\u00e7!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout strictly inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var ARENA_X = 10;
  var ARENA_Y = 74;
  var ARENA_W = 340;
  var ARENA_H = 434;

  var VIEW_X = ARENA_X + 3;
  var VIEW_Y = ARENA_Y + 3;
  var VIEW_W = ARENA_W - 6;
  var VIEW_H = ARENA_H - 6;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // World & Physics constants (worldY maps directly into 0..VIEW_H)
  var GRAVITY = 570;
  var SUBSTEPS = 2;
  var CEILING_Y = 48;
  var FALL_Y = 392;
  var MIN_ROPE = 68;
  var MAX_ROPE = 225;
  var TARGET_MIN_ROPE = 92;
  var TARGET_MAX_ROPE = 162;
  var REEL_SPEED = 115;
  var MAX_ANGLE = 1.44; // ~82.5 deg
  var SWEET_MIN_DEG = 22;
  var SWEET_MAX_DEG = 45;

  var NUM_RINGS = 14;
  var RING_START_X = 175;
  var RING_BASE_SPACING = 172;
  var RESPAWN_TIME = 0.7;

  var PTS_RING = 10;
  var PTS_COIN = 8;
  var PTS_PORTAL = 35;
  var PTS_FALL = -5;

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];
  var SYNC_INTERVAL = 0.07;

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

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hypot(dx, dy) {
    return Math.sqrt(dx * dx + dy * dy);
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 37042026;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildCourse(seed) {
    var rng = createSeededRng((seed || 3701) ^ 0x5A37C91);
    var rings = [];
    var coins = [];
    var stalactites = [];
    var bgMesas = [];
    var midCliffs = [];
    var stars = [];

    var curX = RING_START_X;
    for (var i = 0; i < NUM_RINGS; i++) {
      var ry = 66 + Math.round((rng() - 0.5) * 26);
      ry = clamp(ry, 54, 82);
      rings.push({
        idx: i,
        x: Math.round(curX),
        y: ry
      });
      if (i < NUM_RINGS - 1) {
        var spacing = RING_BASE_SPACING + Math.round((rng() - 0.5) * 28);
        var nextX = curX + spacing;
        var midX = (curX + nextX) * 0.5;
        var pattern = i % 3;
        if (pattern === 0) {
          coins.push({ id: coins.length, x: Math.round(midX - 24), y: 162 + Math.round((rng() - 0.5) * 24), phase: rng() * 6.28 });
          coins.push({ id: coins.length, x: Math.round(midX + 22), y: 146 + Math.round((rng() - 0.5) * 22), phase: rng() * 6.28 });
        } else if (pattern === 1) {
          coins.push({ id: coins.length, x: Math.round(curX + 18), y: ry + 138, phase: rng() * 6.28 });
          coins.push({ id: coins.length, x: Math.round(midX + 10), y: 175 + Math.round((rng() - 0.5) * 26), phase: rng() * 6.28 });
        } else {
          coins.push({ id: coins.length, x: Math.round(midX - 28), y: 196, phase: rng() * 6.28 });
          coins.push({ id: coins.length, x: Math.round(midX), y: 158, phase: rng() * 6.28 });
          coins.push({ id: coins.length, x: Math.round(midX + 28), y: 144, phase: rng() * 6.28 });
        }
        curX = nextX;
      }
    }

    var lastRing = rings[rings.length - 1];
    var portalX = lastRing.x + 190;
    // Bonus coins leading into the portal
    coins.push({ id: coins.length, x: Math.round(lastRing.x + 76), y: 186, phase: 0.4 });
    coins.push({ id: coins.length, x: Math.round(lastRing.x + 124), y: 162, phase: 1.5 });

    // Ceiling rock teeth across the entire canyon
    for (var sx = -80; sx < portalX + 260; sx += 28) {
      stalactites.push({
        x: sx,
        w: 22 + Math.floor(rng() * 14),
        h: 18 + Math.floor(rng() * 24),
        lit: rng() > 0.68
      });
    }

    // Parallax far mesas
    for (var mx = -60; mx < 900; mx += 64) {
      bgMesas.push({
        x: mx,
        w: 56 + Math.floor(rng() * 44),
        h: 95 + Math.floor(rng() * 125),
        step: 14 + Math.floor(rng() * 18)
      });
    }

    // Mid-ground canyon pillars with neon crystal veins
    for (var cx = -40; cx < 1600; cx += 92) {
      midCliffs.push({
        x: cx,
        w: 44 + Math.floor(rng() * 40),
        h: 120 + Math.floor(rng() * 140),
        veinColor: rng() > 0.5 ? '#00F0FF' : '#B366FF',
        veinY: 36 + Math.floor(rng() * 70)
      });
    }

    // Sky pixel stars
    for (var st = 0; st < 28; st++) {
      stars.push({
        x: Math.floor(rng() * VIEW_W),
        y: 44 + Math.floor(rng() * 150),
        size: rng() > 0.7 ? 3 : 2,
        phase: rng() * 6.28
      });
    }

    return {
      rings: rings,
      coins: coins,
      portalX: portalX,
      portalY: 218,
      stalactites: stalactites,
      bgMesas: bgMesas,
      midCliffs: midCliffs,
      stars: stars
    };
  }

  function hasCoinBit(masks, coinId) {
    if (coinId < 30) return ((masks[0] >>> coinId) & 1) === 1;
    var hi = coinId - 30;
    if (hi < 30) return ((masks[1] >>> hi) & 1) === 1;
    return false;
  }

  function setCoinBit(masks, coinId) {
    if (coinId < 30) {
      masks[0] = (masks[0] | (1 << coinId)) >>> 0;
    } else {
      var hi = coinId - 30;
      if (hi < 30) masks[1] = (masks[1] | (1 << hi)) >>> 0;
    }
  }

  function drawPixelLine(ctx, x0, y0, x1, y1, step, size, color) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1) return;
    var count = Math.max(1, Math.floor(dist / step));
    var half = Math.floor(size * 0.5);
    ctx.fillStyle = color;
    for (var i = 0; i <= count; i++) {
      var t = i / count;
      var px = Math.round(x0 + dx * t);
      var py = Math.round(y0 + dy * t);
      ctx.fillRect(px - half, py - half, size, size);
    }
  }

  function drawCoinPixel(ctx, x, y, phase, elapsed) {
    var bob = Math.sin(elapsed * 4.5 + phase) * 3;
    var spin = Math.cos(elapsed * 5.2 + phase);
    var halfW = Math.max(2, Math.round(Math.abs(spin) * 6));
    var cx = Math.round(x);
    var cy = Math.round(y + bob);

    // Outer pixel outline
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(cx - halfW - 2, cy - 8, (halfW + 2) * 2, 16);
    ctx.fillRect(cx - halfW, cy - 9, halfW * 2, 18);

    // Gold body
    ctx.fillStyle = '#FF9933';
    ctx.fillRect(cx - halfW, cy - 6, halfW * 2, 12);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(cx - Math.max(1, halfW - 1), cy - 7, Math.max(2, (halfW - 1) * 2), 14);

    // Specular shine
    if (halfW >= 4) {
      ctx.fillStyle = '#FFFCE0';
      ctx.fillRect(cx - halfW + 2, cy - 5, 2, 4);
      ctx.fillStyle = '#FF9933';
      ctx.fillRect(cx - 1, cy - 3, 2, 6);
    } else {
      ctx.fillStyle = '#FFFCE0';
      ctx.fillRect(cx - 1, cy - 5, 2, 10);
    }
  }

  function drawRingPixel(ctx, sx, sy, stateColor, isTarget, isPassed, elapsed) {
    var cx = Math.round(sx);
    var cy = Math.round(sy);

    // Ceiling anchor mount
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(cx - 6, Math.max(0, cy - 28), 12, 20);
    ctx.fillStyle = '#3E4782';
    ctx.fillRect(cx - 4, Math.max(0, cy - 26), 8, 16);
    ctx.fillStyle = '#7D96D9';
    ctx.fillRect(cx - 2, Math.max(0, cy - 24), 3, 12);

    // Pulsing target brackets
    if (isTarget) {
      var pulse = Math.round(Math.sin(elapsed * 10) * 2);
      var r = 15 + pulse;
      ctx.fillStyle = '#FFE600';
      // Top-left corner
      ctx.fillRect(cx - r, cy - r, 6, 2);
      ctx.fillRect(cx - r, cy - r, 2, 6);
      // Top-right corner
      ctx.fillRect(cx + r - 6, cy - r, 6, 2);
      ctx.fillRect(cx + r - 2, cy - r, 2, 6);
      // Bottom-left corner
      ctx.fillRect(cx - r, cy + r - 2, 6, 2);
      ctx.fillRect(cx - r, cy + r - 6, 2, 6);
      // Bottom-right corner
      ctx.fillRect(cx + r - 6, cy + r - 2, 6, 2);
      ctx.fillRect(cx + r - 2, cy + r - 6, 2, 6);
    }

    // Neon ring pixel geometry (18x18 hollow octagon)
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(cx - 9, cy - 11, 18, 22);
    ctx.fillRect(cx - 11, cy - 9, 22, 18);

    ctx.fillStyle = stateColor;
    ctx.fillRect(cx - 7, cy - 9, 14, 18);
    ctx.fillRect(cx - 9, cy - 7, 18, 14);

    // Inner hollow dark center
    ctx.fillStyle = '#121324';
    ctx.fillRect(cx - 4, cy - 5, 8, 10);
    ctx.fillRect(cx - 5, cy - 4, 10, 8);

    // Center neon core dot
    ctx.fillStyle = isPassed ? '#00FF9D' : '#F4F6FF';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
  }

  function createGame(api) {
    var course = buildCourse(api.seed || 3701);
    var botRng = createSeededRng(((api.seed || 3701) + 9973) >>> 0);

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var syncAccum = 0;
    var portalFlash = 0;
    var fallFlash = 0;
    var localHoldByPointer = false;
    var localHoldByKey = false;
    var activeKey = null;

    var racers = [];
    var racerById = {};
    var localRacer = null;

    // Visual-only canyon embers
    var embers = [];
    for (var ei = 0; ei < 18; ei++) {
      embers.push({
        x: Math.floor(botRng() * VIEW_W),
        y: FALL_Y - Math.floor(botRng() * 55),
        vy: 18 + botRng() * 28,
        size: botRng() > 0.6 ? 3 : 2,
        color: botRng() > 0.45 ? '#FF9933' : '#FF3366'
      });
    }

    function createRacer(p, index) {
      var color = p.color || SEAT_FALLBACK_COLORS[index % SEAT_FALLBACK_COLORS.length];
      var r = {
        id: p.id,
        slot: p.slot !== undefined ? p.slot : index,
        name: p.name || ('Oyuncu ' + (index + 1)),
        avatarId: p.avatarId !== undefined ? p.avatarId : (index % 8),
        color: color,
        isLocal: !!p.isLocal || p.id === api.localPlayerId,
        isBot: !!p.isBot,
        difficulty: p.difficulty || 'normal',
        playerRef: p,

        // Physics state
        x: 84,
        y: 176,
        vx: 138,
        vy: -145,
        holding: false,
        hookRingIdx: -1,
        theta: 0,
        omega: 0,
        ropeLen: 120,
        state: 'air', // 'air' | 'swing' | 'respawn'
        respawnTimer: 0,
        spawnShield: 0,
        airTime: 0,

        // Race progress
        lap: 1,
        maxPassedRing: -1,
        lastSafeRingIdx: 0,
        coinMasks: [0, 0],
        ringFlashIdx: -1,
        ringFlashTimer: 0,

        // Visual trail
        trail: [],
        trailTimer: 0,

        // Bot brain state
        botReleaseDeg: 34,
        botMinAirTime: 0.24,
        botNextCatchDist: -95,
        botEmergencyY: 265,
        botHesitateTimer: 0
      };
      return r;
    }

    function resetRacerForLap(r, keepMomentum) {
      var startRing = course.rings[0];
      r.x = startRing.x - 92;
      r.y = startRing.y + 108;
      r.vx = keepMomentum ? 175 : 138;
      r.vy = keepMomentum ? -155 : -145;
      r.hookRingIdx = -1;
      r.state = 'air';
      r.respawnTimer = 0;
      r.spawnShield = 0.65;
      r.airTime = 0;
      r.maxPassedRing = -1;
      r.lastSafeRingIdx = 0;
      r.coinMasks[0] = 0;
      r.coinMasks[1] = 0;
      r.trail = [];
      pickBotAirParams(r);
    }

    function pickBotSwingParams(r) {
      if (r.difficulty === 'hard') {
        r.botReleaseDeg = 26 + botRng() * 10; // +26..+36 deg optimal sweet spot through coin arcs
      } else if (r.difficulty === 'easy') {
        // Easy releases noticeably too early or too late (often stalling past apex)
        if (botRng() < 0.5) {
          r.botReleaseDeg = -2 + botRng() * 14; // early -2..+12 deg
        } else {
          r.botReleaseDeg = 54 + botRng() * 16; // late +54..+70 deg
        }
      } else {
        // Normal: +22..+45 deg
        r.botReleaseDeg = SWEET_MIN_DEG + botRng() * (SWEET_MAX_DEG - SWEET_MIN_DEG);
      }
    }

    function pickBotAirParams(r) {
      if (r.difficulty === 'hard') {
        r.botMinAirTime = 0.22 + botRng() * 0.05;
        r.botNextCatchDist = -(88 + botRng() * 28);
        r.botEmergencyY = 248;
        r.botHesitateTimer = 0;
      } else if (r.difficulty === 'easy') {
        r.botMinAirTime = 0.24 + botRng() * 0.34;
        r.botNextCatchDist = -(30 + botRng() * 75);
        r.botEmergencyY = 342 + botRng() * 38;
        r.botHesitateTimer = 0.14 + botRng() * 0.28;
      } else {
        r.botMinAirTime = 0.26 + botRng() * 0.18;
        r.botNextCatchDist = -(58 + botRng() * 54);
        r.botEmergencyY = 295;
        r.botHesitateTimer = 0.05 + botRng() * 0.12;
      }
    }

    var rawPlayers = api.players || [];
    for (var pi = 0; pi < rawPlayers.length; pi++) {
      var racer = createRacer(rawPlayers[pi], pi);
      resetRacerForLap(racer, false);
      racers.push(racer);
      racerById[racer.id] = racer;
      if (racer.isLocal) localRacer = racer;
    }
    if (!localRacer && racers.length > 0) {
      localRacer = racers[0];
    }

    var camX = localRacer ? (localRacer.x - 102) : 0;

    function findTargetRing(r) {
      var bestIdx = -1;
      var bestScore = 1e9;
      var rings = course.rings;

      // First pass: prefer forward ceiling rings within grapple reach
      for (var i = 0; i < rings.length; i++) {
        var ring = rings[i];
        var dx = ring.x - r.x;
        var dy = r.y - ring.y;
        if (dx >= -18 && dx <= 255) {
          var dist = hypot(dx, dy);
          if (dist <= 275) {
            // Favor nearest ring clearly ahead of the racer
            var score = dist - (dx > 20 && dx < 165 ? 36 : 0);
            if (score < bestScore) {
              bestScore = score;
              bestIdx = i;
            }
          }
        }
      }

      // Fallback: nearest ring slightly behind if player is near portal or overshot
      if (bestIdx < 0) {
        for (var j = 0; j < rings.length; j++) {
          var ring2 = rings[j];
          var dx2 = ring2.x - r.x;
          var dy2 = r.y - ring2.y;
          var dist2 = hypot(dx2, dy2);
          if (dx2 >= -110 && dx2 <= 285 && dist2 <= 295) {
            if (dist2 < bestScore) {
              bestScore = dist2;
              bestIdx = j;
            }
          }
        }
      }
      return bestIdx;
    }

    function attachHook(r) {
      if (r.state === 'respawn' || r.hookRingIdx >= 0) return false;
      var idx = findTargetRing(r);
      if (idx < 0) return false;

      var ring = course.rings[idx];
      var dx = r.x - ring.x;
      var dy = r.y - ring.y;
      var dist = hypot(dx, dy);
      var ropeLen = clamp(dist, MIN_ROPE, MAX_ROPE);

      // Angle measured from straight down: negative = left/behind, positive = right/ahead
      var theta = Math.atan2(dx, Math.max(12, dy));
      theta = clamp(theta, -MAX_ANGLE, MAX_ANGLE);

      // Project linear velocity onto increasing-theta tangent: (cos(theta), -sin(theta))
      var vt = r.vx * Math.cos(theta) - r.vy * Math.sin(theta);
      // Give a clean swing catch momentum floor when latching from behind
      if (theta < -0.08 && vt < 135) {
        vt = Math.max(vt + 65, 135);
      }
      var omega = clamp(vt / ropeLen, -4.4, 4.8);

      r.hookRingIdx = idx;
      r.ropeLen = ropeLen;
      r.theta = theta;
      r.omega = omega;
      r.state = 'swing';
      r.airTime = 0;

      // Sync position onto rope arc immediately
      r.x = ring.x + r.ropeLen * Math.sin(r.theta);
      r.y = ring.y + r.ropeLen * Math.cos(r.theta);

      if (r.isBot) {
        pickBotSwingParams(r);
      }
      if (r.isLocal) {
        api.sfx.tap();
        var screenRx = VIEW_X + (ring.x - camX);
        var screenRy = VIEW_Y + ring.y;
        if (screenRx >= VIEW_X && screenRx <= VIEW_X + VIEW_W) {
          api.burst(screenRx, screenRy, r.color, 6);
        }
      }
      return true;
    }

    function releaseHook(r) {
      if (r.hookRingIdx < 0) return;
      var ring = course.rings[r.hookRingIdx];
      var vt = r.omega * r.ropeLen;
      var vx = vt * Math.cos(r.theta);
      var vy = -vt * Math.sin(r.theta);

      var deg = r.theta * 180 / Math.PI;
      var isSweet = r.omega > 0.45 && deg >= SWEET_MIN_DEG && deg <= SWEET_MAX_DEG;

      if (isSweet) {
        vx = clamp(vx * 1.15 + 18, 165, 445);
        vy = Math.min(vy * 1.14 - 22, -145);
        if (r.isLocal) {
          api.sfx.good();
          api.burst(VIEW_X + (r.x - camX), VIEW_Y + r.y, '#00FF9D', 8);
        }
      } else if (r.omega > 0.25 && deg > 6) {
        vx = clamp(vx * 1.07, 110, 415);
        vy = Math.min(vy * 1.05, -95);
        if (r.isLocal) {
          api.sfx.tap();
        }
      } else {
        vx = clamp(vx, -240, 380);
        vy = clamp(vy, -360, 260);
      }

      r.vx = vx;
      r.vy = vy;
      r.hookRingIdx = -1;
      r.state = 'air';
      r.airTime = 0;

      if (r.isBot) {
        pickBotAirParams(r);
      }
      void ring;
    }

    function setRacerHolding(r, active) {
      if (!r) return;
      var next = !!active;
      if (r.holding === next) return;
      r.holding = next;
      if (!started) return;
      if (next) {
        if (r.state === 'air') {
          attachHook(r);
        }
      } else {
        if (r.state === 'swing') {
          releaseHook(r);
        }
      }
    }

    function updateBotDecision(r, dt) {
      if (r.state === 'respawn') {
        r.holding = false;
        return;
      }

      if (r.state === 'swing') {
        var deg = r.theta * 180 / Math.PI;
        if (r.difficulty === 'easy') {
          if (r.botReleaseDeg <= 15) {
            if (r.omega > 0.2 && deg >= r.botReleaseDeg) {
              setRacerHolding(r, false);
              return;
            }
          } else {
            // Late release: hold until stalling past apex or reaching high angle
            if (deg >= r.botReleaseDeg || (deg > 42 && r.omega <= 0.12)) {
              setRacerHolding(r, false);
              return;
            }
          }
          if (r.hookRingIdx >= course.rings.length - 1 && r.omega > 0.5 && deg >= 24) {
            setRacerHolding(r, false);
          }
          return;
        }
        // Normal / Hard: release when swinging forward into peak launch angle
        var minOmega = r.difficulty === 'hard' ? 0.95 : 0.72;
        if (r.omega >= minOmega && deg >= r.botReleaseDeg) {
          setRacerHolding(r, false);
          return;
        }
        // If already near portal on final ring and flying forward, release into portal
        if (r.hookRingIdx >= course.rings.length - 1 && r.omega > 0.7 && deg >= 22) {
          setRacerHolding(r, false);
        }
        return;
      }

      // Airborne decision: pick when to fire grapple at next ceiling ring
      if (r.botHesitateTimer > 0) {
        r.botHesitateTimer -= dt;
        return;
      }

      // If close to portal and heading straight in, don't hook backward
      if (course.portalX - r.x < 175 && r.vx > 115 && r.y < 320) {
        return;
      }

      if (r.airTime < r.botMinAirTime && r.y < r.botEmergencyY) {
        return;
      }

      var targetIdx = findTargetRing(r);
      if (targetIdx < 0) return;
      var ring = course.rings[targetIdx];
      var dx = r.x - ring.x; // negative means behind the ring

      var inCatchWindow = dx >= -165 && dx <= r.botNextCatchDist + 48 && r.y > ring.y + 72;
      var fallingLow = r.vy > 35 && r.y >= r.botEmergencyY;

      if (inCatchWindow || fallingLow) {
        // Easy bot occasionally hesitates near bottom
        if (r.difficulty === 'easy' && fallingLow && botRng() < 0.08) {
          r.botHesitateTimer = 0.26;
          return;
        }
        setRacerHolding(r, true);
      }
    }

    function checkProgressAndPickups(r, authoritative) {
      if (r.state === 'respawn') return;

      // 1) Ring passing (+10 each)
      var rings = course.rings;
      for (var i = r.maxPassedRing + 1; i < rings.length; i++) {
        if (r.x >= rings[i].x) {
          r.maxPassedRing = i;
          r.lastSafeRingIdx = i;
          r.ringFlashIdx = i;
          r.ringFlashTimer = 0.45;
          if (authoritative) {
            api.addScore(r.id, PTS_RING);
          }
          if (r.isLocal) {
            api.sfx.good();
            var sx = VIEW_X + (rings[i].x - camX);
            var sy = VIEW_Y + rings[i].y + 18;
            api.popup(clamp(sx, 48, 312), clamp(sy, 95, 450), '+10', '#00F0FF');
            api.burst(clamp(sx, 20, 340), VIEW_Y + rings[i].y, '#00FF9D', 8);
          }
        } else {
          break;
        }
      }

      // 2) Golden coins (+8 each)
      var coins = course.coins;
      for (var ci = 0; ci < coins.length; ci++) {
        if (hasCoinBit(r.coinMasks, ci)) continue;
        var c = coins[ci];
        var cdx = r.x - c.x;
        if (cdx < -30 || cdx > 30) continue;
        var cdy = r.y - c.y;
        if (cdx * cdx + cdy * cdy <= 26 * 26) {
          setCoinBit(r.coinMasks, ci);
          if (authoritative) {
            api.addScore(r.id, PTS_COIN);
          }
          if (r.isLocal) {
            api.sfx.combo(2);
            var csx = VIEW_X + (c.x - camX);
            var csy = VIEW_Y + c.y;
            api.popup(clamp(csx, 48, 312), clamp(csy - 10, 95, 450), '+8', '#FFE600');
            api.burst(clamp(csx, 20, 340), clamp(csy, 85, 495), '#FFE600', 10);
          }
        }
      }

      // 3) Canyon end portal (+35 bonus & start next lap)
      if (r.x >= course.portalX - 20 && r.y < FALL_Y - 4) {
        r.lap += 1;
        if (authoritative) {
          api.addScore(r.id, PTS_PORTAL);
        }
        if (r.isLocal) {
          portalFlash = 0.55;
          api.sfx.combo(Math.min(5, r.lap + 2));
          api.shake(8);
          api.popup(180, 210, '+35 PORTAL! TUR ' + r.lap, '#00FF9D');
          api.burst(VIEW_X + VIEW_W - 45, VIEW_Y + course.portalY, '#B366FF', 22);
          api.burst(VIEW_X + VIEW_W - 45, VIEW_Y + course.portalY, '#00F0FF', 14);
        }
        resetRacerForLap(r, true);
        if (r.isLocal) {
          camX = r.x - 95;
        }
      }
    }

    function triggerFall(r, authoritative) {
      if (r.state === 'respawn') return;
      r.state = 'respawn';
      r.respawnTimer = RESPAWN_TIME;
      r.hookRingIdx = -1;
      r.vx = 0;
      r.vy = 0;
      r.trail = [];
      if (authoritative) {
        api.addScore(r.id, PTS_FALL);
      }
      if (r.isLocal) {
        fallFlash = 0.45;
        api.sfx.bad();
        api.shake(7);
        var sx = clamp(VIEW_X + (r.x - camX), 48, 312);
        api.popup(sx, VIEW_Y + FALL_Y - 26, '-5 D\u00dc\u015eT\u00dc!', '#FF3366');
        api.burst(sx, VIEW_Y + FALL_Y - 4, '#FF3366', 14);
      }
    }

    function stepRacerPhysics(r, dt, authoritative) {
      if (r.ringFlashTimer > 0) {
        r.ringFlashTimer = Math.max(0, r.ringFlashTimer - dt);
      }
      if (r.spawnShield > 0) {
        r.spawnShield = Math.max(0, r.spawnShield - dt);
      }

      if (r.state === 'respawn') {
        r.respawnTimer -= dt;
        if (r.respawnTimer <= 0) {
          var safeRing = course.rings[clamp(r.lastSafeRingIdx, 0, course.rings.length - 1)];
          r.x = safeRing.x - 44;
          r.y = safeRing.y + 108;
          r.vx = 135;
          r.vy = -152;
          r.state = 'air';
          r.respawnTimer = 0;
          r.spawnShield = 0.6;
          r.airTime = 0;
          r.hookRingIdx = -1;
          if (r.isBot) {
            pickBotAirParams(r);
          }
          if (r.holding) {
            attachHook(r);
          }
          if (r.isLocal) {
            api.sfx.tap();
            api.burst(clamp(VIEW_X + (r.x - camX), 30, 330), VIEW_Y + r.y, '#00F0FF', 10);
          }
        }
        return;
      }

      var subDt = dt / SUBSTEPS;
      for (var s = 0; s < SUBSTEPS; s++) {
        if (r.state === 'swing' && r.hookRingIdx >= 0) {
          var ring = course.rings[r.hookRingIdx];

          // Gently reel rope into comfortable swing radius so near-floor saves work
          if (r.ropeLen > TARGET_MAX_ROPE) {
            r.ropeLen = Math.max(TARGET_MAX_ROPE, r.ropeLen - REEL_SPEED * subDt);
          } else if (r.ropeLen < TARGET_MIN_ROPE) {
            r.ropeLen = Math.min(TARGET_MIN_ROPE, r.ropeLen + REEL_SPEED * 0.65 * subDt);
          }

          // Real pendulum angular acceleration: alpha = -(g / L) * sin(theta)
          var alpha = -(GRAVITY / r.ropeLen) * Math.sin(r.theta);

          // Energetic swing pump while holding on forward swing
          if (r.theta < 0.72 && r.omega > -0.45 && r.omega < 3.4) {
            alpha += 1.85;
          }

          r.omega += alpha * subDt;
          r.omega *= Math.pow(0.92, subDt); // subtle air resistance
          r.omega = clamp(r.omega, -4.5, 4.9);
          r.theta += r.omega * subDt;

          if (r.theta > MAX_ANGLE) {
            r.theta = MAX_ANGLE;
            if (r.omega > 0) r.omega *= -0.25;
          } else if (r.theta < -MAX_ANGLE) {
            r.theta = -MAX_ANGLE;
            if (r.omega < 0) r.omega *= -0.25;
          }

          r.x = ring.x + r.ropeLen * Math.sin(r.theta);
          r.y = ring.y + r.ropeLen * Math.cos(r.theta);
          r.vx = r.omega * r.ropeLen * Math.cos(r.theta);
          r.vy = -r.omega * r.ropeLen * Math.sin(r.theta);

          if (r.y >= FALL_Y) {
            triggerFall(r, authoritative);
            break;
          }
        } else {
          // Free-flight ballistic arc
          r.airTime += subDt;
          r.vy += GRAVITY * subDt;
          r.vx *= (1 - 0.06 * subDt);
          r.x += r.vx * subDt;
          r.y += r.vy * subDt;

          if (r.x < 28) {
            r.x = 28;
            if (r.vx < 0) r.vx *= -0.5;
          }
          if (r.y < CEILING_Y) {
            r.y = CEILING_Y;
            if (r.vy < 0) r.vy *= -0.35;
          }
          if (r.holding && r.airTime > 0.04) {
            attachHook(r);
          }
          if (r.y >= FALL_Y) {
            triggerFall(r, authoritative);
            break;
          }
        }
      }

      // Check rings, coins, portal
      checkProgressAndPickups(r, authoritative);

      // Update speed trail
      r.trailTimer += dt;
      var spd = hypot(r.vx, r.vy);
      if (r.trailTimer >= 0.035 && spd > 180 && r.state !== 'respawn') {
        r.trailTimer = 0;
        r.trail.push({ x: r.x, y: r.y, life: 0.22 });
        if (r.trail.length > 6) r.trail.shift();
      }
      for (var ti = r.trail.length - 1; ti >= 0; ti--) {
        r.trail[ti].life -= dt;
        if (r.trail[ti].life <= 0) r.trail.splice(ti, 1);
      }
    }

    function sendLocalHold(active) {
      if (!localRacer) return;
      if (api.isHost) {
        setRacerHolding(localRacer, active);
      } else {
        setRacerHolding(localRacer, active);
        api.sendAction({ type: 'hold', holding: !!active });
      }
    }

    function updateLocalHoldState() {
      sendLocalHold(localHoldByPointer || localHoldByKey);
    }

    function handleGlobalPointerRelease() {
      if (!localHoldByPointer) return;
      localHoldByPointer = false;
      updateLocalHoldState();
    }

    function handleGlobalKeyUp(e) {
      if (!activeKey) return;
      if (e.key === activeKey || e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'Enter') {
        activeKey = null;
        localHoldByKey = false;
        updateLocalHoldState();
      }
    }

    function handleWindowBlur() {
      if (localHoldByPointer || localHoldByKey) {
        localHoldByPointer = false;
        localHoldByKey = false;
        activeKey = null;
        updateLocalHoldState();
      }
    }

    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('pointerup', handleGlobalPointerRelease);
      window.addEventListener('pointercancel', handleGlobalPointerRelease);
      window.addEventListener('keyup', handleGlobalKeyUp);
      window.addEventListener('blur', handleWindowBlur);
    }

    function broadcastState() {
      if (!api.isHost) return;
      var packed = [];
      for (var i = 0; i < racers.length; i++) {
        var r = racers[i];
        packed.push([
          r.id,
          Math.round(r.x),
          Math.round(r.y),
          Math.round(r.vx),
          Math.round(r.vy),
          r.hookRingIdx,
          Math.round(r.theta * 1000),
          Math.round(r.omega * 1000),
          Math.round(r.ropeLen),
          r.state === 'swing' ? 1 : (r.state === 'respawn' ? 2 : 0),
          Math.round(r.respawnTimer * 100),
          r.lap,
          r.maxPassedRing,
          r.lastSafeRingIdx,
          r.holding ? 1 : 0,
          r.coinMasks[0],
          r.coinMasks[1],
          r.playerRef ? r.playerRef.score : 0
        ]);
      }
      api.broadcastPublic({ type: 'state', ps: packed });
    }

    function getRacerRank(target) {
      var rank = 1;
      var tScore = target.playerRef ? target.playerRef.score : 0;
      var tDist = (target.lap - 1) * course.portalX + target.x;
      for (var i = 0; i < racers.length; i++) {
        var o = racers[i];
        if (o.id === target.id) continue;
        var oScore = o.playerRef ? o.playerRef.score : 0;
        var oDist = (o.lap - 1) * course.portalX + o.x;
        if (oScore > tScore || (oScore === tScore && oDist > tDist)) {
          rank += 1;
        }
      }
      return rank;
    }

    function getLeaderId() {
      var best = null;
      var bestScore = -1e9;
      for (var i = 0; i < racers.length; i++) {
        var s = racers[i].playerRef ? racers[i].playerRef.score : 0;
        if (s > bestScore) {
          bestScore = s;
          best = racers[i].id;
        }
      }
      return best;
    }

    function renderTopBanner(ctx) {
      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#121324', '#00F0FF', '#090A14');

      var lapNum = localRacer ? localRacer.lap : 1;
      var rank = localRacer ? getRacerRank(localRacer) : 1;
      var rankCol = rank === 1 ? '#00FF9D' : (rank === 2 ? '#FFE600' : (rank === 3 ? '#FF9933' : '#FF3366'));

      // Top text row (y=24 -> 14px from top border y=10)
      drawText(ctx, 'TUR ' + lapNum + ' \u2022 KANYON MESAFE', 22, 24, 10.5, '#F4F6FF', 'left', '#090A14');
      drawText(ctx, rank + '. SIRA', 338, 24, 11, rankCol, 'right', '#090A14');

      // 4-player canyon distance race track (y: 36..58)
      var trackX = 20;
      var trackY = 38;
      var trackW = 316;
      var trackH = 18;

      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(trackX, trackY, trackW, trackH);
      ctx.fillStyle = '#2F3666';
      ctx.fillRect(trackX, trackY, trackW, 2);
      ctx.fillRect(trackX, trackY + trackH - 2, trackW, 2);
      ctx.fillRect(trackX, trackY, 2, trackH);
      ctx.fillRect(trackX + trackW - 2, trackY, 2, trackH);

      // Quarter checkpoint lines
      ctx.fillStyle = '#23284A';
      for (var q = 1; q <= 3; q++) {
        var qx = Math.round(trackX + (trackW - 14) * (q / 4));
        ctx.fillRect(qx, trackY + 3, 2, trackH - 6);
      }

      // Local player subtle progress bar fill
      if (localRacer) {
        var localPct = clamp(localRacer.x / course.portalX, 0, 1);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
        ctx.fillRect(trackX + 3, trackY + 4, Math.round((trackW - 18) * localPct), trackH - 8);
      }

      // Portal mini icon at right end of race bar
      var pxEnd = trackX + trackW - 12;
      ctx.fillStyle = '#B366FF';
      ctx.fillRect(pxEnd, trackY + 3, 8, trackH - 6);
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(pxEnd + 2, trackY + 5, 4, trackH - 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(pxEnd + 3, trackY + 7, 2, trackH - 14);

      // Draw non-local players first, local player on top
      var drawOrder = [];
      for (var i = 0; i < racers.length; i++) {
        if (!racers[i].isLocal) drawOrder.push(racers[i]);
      }
      if (localRacer) drawOrder.push(localRacer);

      for (var di = 0; di < drawOrder.length; di++) {
        var r = drawOrder[di];
        var pct = clamp(r.x / course.portalX, 0, 1);
        var mx = Math.round(trackX + 7 + (trackW - 24) * pct);
        var my = trackY + Math.round(trackH * 0.5);
        if (r.isLocal) {
          // Local player highlighted bright marker
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(mx - 6, my - 6, 12, 12);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(mx - 5, my - 5, 10, 10);
          ctx.fillStyle = r.color;
          ctx.fillRect(mx - 3, my - 3, 6, 6);
        } else {
          var offsetY = ((r.slot % 3) - 1) * 2;
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(mx - 4, my - 4 + offsetY, 8, 8);
          ctx.fillStyle = r.color;
          ctx.fillRect(mx - 3, my - 3 + offsetY, 6, 6);
        }
      }
    }

    function renderCanyonPlayfield(ctx) {
      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#0B0C18', '#3E4782', '#090A14');

      ctx.save();
      ctx.beginPath();
      ctx.rect(VIEW_X, VIEW_Y, VIEW_W, VIEW_H);
      ctx.clip();
      ctx.translate(VIEW_X, VIEW_Y);

      // 1) Twilight canyon sky bands (crisp 32-bit pixel strips)
      var skyBands = [
        { y: 0, h: 72, col: '#0B0C18' },
        { y: 72, h: 76, col: '#121324' },
        { y: 148, h: 76, col: '#1B1E38' },
        { y: 224, h: 74, col: '#281C3D' },
        { y: 298, h: 66, col: '#3B1E3E' },
        { y: 364, h: 64, col: '#4F1E37' }
      ];
      for (var sb = 0; sb < skyBands.length; sb++) {
        ctx.fillStyle = skyBands[sb].col;
        ctx.fillRect(0, skyBands[sb].y, VIEW_W, skyBands[sb].h);
      }

      // Twinkling pixel stars
      for (var si = 0; si < course.stars.length; si++) {
        var st = course.stars[si];
        var sx = ((st.x - Math.floor(camX * 0.06)) % VIEW_W + VIEW_W) % VIEW_W;
        var blink = Math.sin(elapsed * 3.2 + st.phase);
        ctx.fillStyle = blink > 0.35 ? '#F4F6FF' : '#58659E';
        ctx.fillRect(sx, st.y, st.size, st.size);
      }

      // 2) Far parallax mesas (0.16x)
      var farScroll = camX * 0.16;
      for (var mi = 0; mi < course.bgMesas.length; mi++) {
        var m = course.bgMesas[mi];
        var mx = Math.round(m.x - farScroll);
        if (mx + m.w < -20 || mx > VIEW_W + 20) continue;
        var topY = VIEW_H - 30 - m.h;
        ctx.fillStyle = '#191533';
        ctx.fillRect(mx, topY, m.w, m.h + 30);
        ctx.fillStyle = '#261E4A';
        ctx.fillRect(mx + 6, topY - m.step, m.w - 12, m.step + 6);
        ctx.fillStyle = '#382963';
        ctx.fillRect(mx + 6, topY - m.step, m.w - 12, 3);
      }

      // 3) Mid-ground stepped canyon pillars with neon crystal veins (0.38x)
      var midScroll = camX * 0.38;
      for (var ci = 0; ci < course.midCliffs.length; ci++) {
        var cf = course.midCliffs[ci];
        var cfx = Math.round(cf.x - midScroll);
        if (cfx + cf.w < -20 || cfx > VIEW_W + 20) continue;
        var cTop = VIEW_H - 28 - cf.h;
        ctx.fillStyle = '#241835';
        ctx.fillRect(cfx, cTop, cf.w, cf.h + 28);
        ctx.fillStyle = '#362147';
        ctx.fillRect(cfx + 4, cTop, cf.w - 8, 8);
        ctx.fillStyle = cf.veinColor;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(cfx + Math.floor(cf.w * 0.35), cTop + cf.veinY, 3, 28);
        ctx.fillRect(cfx + Math.floor(cf.w * 0.35) + 3, cTop + cf.veinY + 12, 6, 3);
        ctx.globalAlpha = 1;
      }

      // 4) World-space Canyon Ceiling Rock Arch & Stalactites
      ctx.fillStyle = '#1B152C';
      ctx.fillRect(0, 0, VIEW_W, 24);
      ctx.fillStyle = '#362348';
      ctx.fillRect(0, 20, VIEW_W, 8);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(0, 28, VIEW_W, 3);

      for (var ti = 0; ti < course.stalactites.length; ti++) {
        var stc = course.stalactites[ti];
        var stx = Math.round(stc.x - camX);
        if (stx + stc.w < -10 || stx > VIEW_W + 10) continue;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(stx - 2, 16, stc.w + 4, stc.h + 2);
        ctx.fillStyle = '#2B1D3D';
        ctx.fillRect(stx, 16, stc.w, stc.h);
        ctx.fillStyle = '#472E5C';
        ctx.fillRect(stx + 3, 18, Math.max(4, stc.w - 10), Math.max(4, stc.h - 8));
        if (stc.lit) {
          ctx.fillStyle = '#00F0FF';
          ctx.globalAlpha = 0.5;
          ctx.fillRect(stx + Math.floor(stc.w * 0.5) - 1, 16 + stc.h - 6, 3, 4);
          ctx.globalAlpha = 1;
        }
      }

      // 5) End-of-Canyon Portal
      var portalScreenX = Math.round(course.portalX - camX);
      if (portalScreenX > -60 && portalScreenX < VIEW_W + 70) {
        var py = course.portalY;
        // Stone archway pillars
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(portalScreenX - 24, 24, 48, 366);
        ctx.fillStyle = '#2F3666';
        ctx.fillRect(portalScreenX - 20, 28, 40, 358);
        // Swirling vortex opening
        ctx.fillStyle = '#121324';
        ctx.fillRect(portalScreenX - 14, py - 118, 28, 236);
        var pPulse = Math.round(Math.sin(elapsed * 8) * 3);
        ctx.fillStyle = '#B366FF';
        ctx.fillRect(portalScreenX - 12, py - 112, 24, 224);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(portalScreenX - 8 + Math.round(pPulse * 0.4), py - 98, 16, 196);
        ctx.fillStyle = '#F4F6FF';
        ctx.fillRect(portalScreenX - 3, py - 84, 6, 168);

        // Orbiting pixel sparks along portal
        for (var sp = 0; sp < 6; sp++) {
          var ang = elapsed * 4.5 + sp * 1.05;
          var spx = portalScreenX + Math.round(Math.cos(ang) * 16);
          var spy = py + Math.round(Math.sin(ang * 1.3) * 95);
          ctx.fillStyle = sp % 2 === 0 ? '#FFE600' : '#00FF9D';
          ctx.fillRect(spx - 2, spy - 2, 4, 4);
        }

        if (portalScreenX >= 24 && portalScreenX <= VIEW_W - 24) {
          drawText(ctx, 'PORTAL', portalScreenX, py - 134, 11, '#FFE600', 'center', '#0B0C18');
          drawText(ctx, '+35', portalScreenX, py - 121, 10, '#00FF9D', 'center', '#0B0C18');
        }
      }

      // 6) Ceiling Grapple Rings
      var localTargetRing = (localRacer && localRacer.state === 'air') ? findTargetRing(localRacer) : -1;
      for (var ri = 0; ri < course.rings.length; ri++) {
        var ring = course.rings[ri];
        var rx = ring.x - camX;
        if (rx < -30 || rx > VIEW_W + 30) continue;
        var isPassed = localRacer ? (ri <= localRacer.maxPassedRing) : false;
        var isHooked = localRacer ? (localRacer.hookRingIdx === ri) : false;
        var isTarget = (ri === localTargetRing) && !isHooked;
        var ringCol = isHooked ? '#FFE600' : (isPassed ? '#00FF9D' : '#00F0FF');
        if (localRacer && localRacer.ringFlashIdx === ri && localRacer.ringFlashTimer > 0) {
          ringCol = '#FFFFFF';
        }
        drawRingPixel(ctx, rx, ring.y, ringCol, isTarget, isPassed, elapsed);

        // Faint dotted aim preview from local player to target ring
        if (isTarget && localRacer && localRacer.state === 'air') {
          ctx.save();
          ctx.globalAlpha = 0.35;
          drawPixelLine(ctx, localRacer.x - camX, localRacer.y, rx, ring.y, 12, 2, '#FFE600');
          ctx.restore();
        }
      }

      // 7) Golden Coins (filtered by local player's collected mask)
      for (var coi = 0; coi < course.coins.length; coi++) {
        if (localRacer && hasCoinBit(localRacer.coinMasks, coi)) continue;
        var coin = course.coins[coi];
        var cx = coin.x - camX;
        if (cx < -16 || cx > VIEW_W + 16) continue;
        drawCoinPixel(ctx, cx, coin.y, coin.phase, elapsed);
      }

      // 8) Draw Racers (rivals first, then local player on top)
      var ordered = [];
      for (var oi = 0; oi < racers.length; oi++) {
        if (!racers[oi].isLocal) ordered.push(racers[oi]);
      }
      if (localRacer) ordered.push(localRacer);

      for (var rdi = 0; rdi < ordered.length; rdi++) {
        var r = ordered[rdi];
        var px = r.x - camX;
        var py = r.y;

        // Respawn beacon at last safe ring
        if (r.state === 'respawn') {
          var sRing = course.rings[clamp(r.lastSafeRingIdx, 0, course.rings.length - 1)];
          var brx = sRing.x - 44 - camX;
          var bry = sRing.y + 108;
          if (brx > -24 && brx < VIEW_W + 24) {
            ctx.save();
            ctx.globalAlpha = r.isLocal ? 0.92 : 0.45;
            var ratio = clamp(1 - r.respawnTimer / RESPAWN_TIME, 0, 1);
            ctx.fillStyle = '#0B0C18';
            ctx.fillRect(Math.round(brx - 16), Math.round(bry - 16), 32, 32);
            ctx.fillStyle = r.color;
            ctx.fillRect(Math.round(brx - 14), Math.round(bry - 14), 28, 2);
            ctx.fillRect(Math.round(brx - 14), Math.round(bry + 12), 28, 2);
            ctx.fillRect(Math.round(brx - 14), Math.round(bry - 14), 2, 28);
            ctx.fillRect(Math.round(brx + 12), Math.round(bry - 14), 2, 28);
            // Fill progress bar inside beacon
            ctx.fillStyle = '#00F0FF';
            ctx.fillRect(Math.round(brx - 12), Math.round(bry + 17), Math.round(24 * ratio), 4);
            ctx.restore();
          }
          continue;
        }

        // Off-screen edge pip for nearby rivals
        if (!r.isLocal && (px < -18 || px > VIEW_W + 18)) {
          if (Math.abs(r.x - (localRacer ? localRacer.x : 0)) < 680) {
            var edgeX = px < 0 ? 10 : VIEW_W - 10;
            var edgeY = clamp(Math.round(py), 60, FALL_Y - 24);
            ctx.fillStyle = '#0B0C18';
            ctx.fillRect(edgeX - 6, edgeY - 6, 12, 12);
            ctx.fillStyle = r.color;
            ctx.fillRect(edgeX - 4, edgeY - 4, 8, 8);
            drawText(ctx, px < 0 ? '<' : '>', edgeX, edgeY, 9, '#0B0C18', 'center');
          }
          continue;
        }

        ctx.save();
        ctx.globalAlpha = r.isLocal ? 1.0 : 0.78;

        // Motion trail
        for (var tr = 0; tr < r.trail.length; tr++) {
          var tp = r.trail[tr];
          var ta = clamp(tp.life / 0.22, 0, 1) * (r.isLocal ? 0.5 : 0.28);
          ctx.save();
          ctx.globalAlpha = ta;
          ctx.fillStyle = r.color;
          ctx.fillRect(Math.round(tp.x - camX) - 4, Math.round(tp.y) - 4, 8, 8);
          ctx.restore();
        }

        // Laser grapple rope when swinging
        if (r.state === 'swing' && r.hookRingIdx >= 0) {
          var hRing = course.rings[r.hookRingIdx];
          var hrx = hRing.x - camX;
          var hry = hRing.y;
          var degNow = r.theta * 180 / Math.PI;
          var sweetNow = r.isLocal && r.omega > 0.45 && degNow >= SWEET_MIN_DEG && degNow <= SWEET_MAX_DEG;
          var beamCol = sweetNow ? '#00FF9D' : r.color;

          // Outer glow beam
          ctx.save();
          ctx.globalAlpha = r.isLocal ? 0.45 : 0.28;
          drawPixelLine(ctx, px, py, hrx, hry, 5, 6, beamCol);
          ctx.restore();

          // Crisp core laser
          drawPixelLine(ctx, px, py, hrx, hry, 4, 3, beamCol);
          drawPixelLine(ctx, px, py, hrx, hry, 7, 2, '#FFFFFF');

          // Sweet-spot tangent launch preview arrow for local player
          if (r.isLocal && r.omega > 0.35 && degNow > 10) {
            var dirX = Math.cos(r.theta);
            var dirY = -Math.sin(r.theta);
            var tipX = px + dirX * 36;
            var tipY = py + dirY * 36;
            drawPixelLine(ctx, px + dirX * 14, py + dirY * 14, tipX, tipY, 6, 3, sweetNow ? '#00FF9D' : '#FFE600');
            ctx.fillStyle = sweetNow ? '#00FF9D' : '#FFE600';
            ctx.fillRect(Math.round(tipX) - 3, Math.round(tipY) - 3, 6, 6);
          }
        }

        // Racer pixel harness pod & avatar
        var podR = r.isLocal ? 15 : 12;
        var avSize = r.isLocal ? 24 : 20;
        var rpx = Math.round(px);
        var rpy = Math.round(py);

        // Spawn shield aura
        if (r.spawnShield > 0) {
          ctx.fillStyle = 'rgba(0, 240, 255, 0.38)';
          ctx.fillRect(rpx - podR - 4, rpy - podR - 4, (podR + 4) * 2, (podR + 4) * 2);
        }

        // Dark outline + colored rim
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(rpx - podR - 2, rpy - podR, (podR + 2) * 2, podR * 2);
        ctx.fillRect(rpx - podR, rpy - podR - 2, podR * 2, (podR + 2) * 2);
        ctx.fillStyle = r.color;
        ctx.fillRect(rpx - podR, rpy - podR + 1, podR * 2, (podR - 1) * 2);
        ctx.fillRect(rpx - podR + 1, rpy - podR, (podR - 1) * 2, podR * 2);
        ctx.fillStyle = '#121324';
        ctx.fillRect(rpx - podR + 2, rpy - podR + 2, (podR - 2) * 2, (podR - 2) * 2);

        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, r.avatarId, rpx - Math.round(avSize * 0.5), rpy - Math.round(avSize * 0.5), avSize);
        }

        // Tiny tag above rival or local indicator
        if (!r.isLocal) {
          if (rpx >= 18 && rpx <= VIEW_W - 18 && rpy - podR - 8 >= 12) {
            drawText(ctx, r.name.slice(0, 5), rpx, rpy - podR - 8, 8.5, r.color, 'center', '#0B0C18');
          }
        } else {
          // Local bright corner pips
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(rpx - podR, rpy - podR, 3, 3);
          ctx.fillRect(rpx + podR - 3, rpy - podR, 3, 3);
        }

        ctx.restore();
      }

      // 9) Canyon Abyss Plasma Floor (y: FALL_Y..VIEW_H)
      var lavaWave = Math.floor(elapsed * 26);
      ctx.fillStyle = '#2B0D24';
      ctx.fillRect(0, FALL_Y + 4, VIEW_W, VIEW_H - FALL_Y);
      ctx.fillStyle = '#FF3366';
      for (var lx = 0; lx < VIEW_W; lx += 12) {
        var waveH = ((lx + lavaWave) % 24 < 12) ? 4 : 7;
        ctx.fillRect(lx, FALL_Y + waveH, 12, 8);
      }
      ctx.fillStyle = '#FF9933';
      for (var lx2 = 0; lx2 < VIEW_W; lx2 += 16) {
        var waveH2 = ((lx2 - lavaWave) % 32 + 32) % 32 < 16 ? 9 : 12;
        ctx.fillRect(lx2, FALL_Y + waveH2, 10, 6);
      }

      // Rising pixel embers
      for (var ebi = 0; ebi < embers.length; ebi++) {
        var em = embers[ebi];
        ctx.fillStyle = em.color;
        ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size);
      }

      // 10) Screen flashes (portal warp / fall)
      if (portalFlash > 0) {
        ctx.fillStyle = 'rgba(0, 255, 157, ' + (portalFlash * 0.45).toFixed(2) + ')';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      if (fallFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (fallFlash * 0.42).toFixed(2) + ')';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }

      // 11) Compact HUD badges inside playfield
      if (localRacer) {
        // Top-left ring counter chip
        var passedCount = Math.max(0, localRacer.maxPassedRing + 1);
        ctx.fillStyle = 'rgba(11, 12, 24, 0.78)';
        ctx.fillRect(8, 8, 92, 22);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(8, 8, 92, 2);
        ctx.fillRect(8, 28, 92, 2);
        drawText(ctx, 'HALKA ' + passedCount + '/' + NUM_RINGS, 54, 19, 9.5, '#00F0FF', 'center', '#0B0C18');

        // Bottom-center action cue pill (sits cleanly over abyss edge, out of flight path)
        var cueText = 'BASILI TUT: KANCA AT!';
        var cueCol = '#00F0FF';
        if (localRacer.state === 'respawn') {
          cueText = 'YEN\u0130DEN DO\u011eUYOR...';
          cueCol = '#FF3366';
        } else if (localRacer.state === 'swing') {
          var lDeg = localRacer.theta * 180 / Math.PI;
          if (localRacer.omega > 0.45 && lDeg >= SWEET_MIN_DEG && lDeg <= SWEET_MAX_DEG) {
            cueText = '\u015e\u0130MD\u0130 BIRAK: FIRLA!';
            cueCol = '#00FF9D';
          } else {
            cueText = 'SALLAN... BIRAKIP U\u00c7!';
            cueCol = '#FFE600';
          }
        }
        ctx.fillStyle = 'rgba(11, 12, 24, 0.86)';
        ctx.fillRect(58, VIEW_H - 28, 218, 22);
        ctx.fillStyle = cueCol;
        ctx.fillRect(58, VIEW_H - 28, 218, 2);
        ctx.fillRect(58, VIEW_H - 8, 218, 2);
        drawText(ctx, cueText, 167, VIEW_H - 17, 10, cueCol, 'center', '#0B0C18');
      }

      ctx.restore();
    }

    function renderScoreboardCards(ctx) {
      var leaderId = getLeaderId();
      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP_X;
        var cy = CARD_Y;
        var centerX = cx + Math.round(CARD_W * 0.5);
        var r = racers[i];

        if (!r) {
          drawBox(ctx, cx, cy, CARD_W, CARD_H, '#121324', '#262B4D', '#090A14');
          drawText(ctx, 'BO\u015e', centerX, cy + 56, 11, '#4C5582', 'center', '#090A14');
          continue;
        }

        var isLeader = r.id === leaderId && (r.playerRef ? r.playerRef.score : 0) > 0;
        var borderCol = r.isLocal ? '#FFE600' : (isLeader ? '#00FF9D' : r.color);
        var fillCol = r.isLocal ? '#1D2242' : '#15172E';

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, '#090A14');

        // Top color accent strip
        ctx.fillStyle = r.color;
        ctx.fillRect(cx + 4, cy + 4, CARD_W - 8, 3);

        // Name (y = 529 -> 15px from top border 514)
        var shortName = String(r.name || '').slice(0, 7);
        drawText(ctx, shortName, centerX, cy + 16, 10.5, r.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Avatar (30x30 centered at y: 540..570)
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, r.avatarId, centerX - 15, cy + 26, 30);
        }

        // Status / Lap & Progress (y = 583)
        var pct = Math.round(clamp(r.x / course.portalX, 0, 1) * 100);
        var statText = 'T' + r.lap + ' \u2022 ' + pct + '%';
        var statCol = '#9AA6D6';
        if (r.state === 'respawn') {
          statText = 'D\u00dc\u015eT\u00dc!';
          statCol = '#FF3366';
        } else if (r.state === 'swing') {
          statCol = '#00F0FF';
        }
        drawText(ctx, statText, centerX, cy + 69, 9.5, statCol, 'center', '#090A14');

        // Score (y = 606 -> 20px from bottom border 626)
        var scoreVal = r.playerRef ? r.playerRef.score : 0;
        drawText(ctx, String(scoreVal), centerX, cy + 92, 16, isLeader ? '#00FF9D' : '#FFE600', 'center', '#090A14');
      }
    }

    return {
      start: function () {
        started = true;
        elapsed = 0;
        syncAccum = 0;
        for (var i = 0; i < racers.length; i++) {
          resetRacerForLap(racers[i], false);
        }
        if (localRacer) {
          camX = localRacer.x - 95;
        }
      },

      update: function (dt, timeLeft) {
        if (destroyed) return;
        var safeDt = clamp(dt || 0.016, 0.001, 0.05);
        elapsed += safeDt;

        if (portalFlash > 0) portalFlash = Math.max(0, portalFlash - safeDt);
        if (fallFlash > 0) fallFlash = Math.max(0, fallFlash - safeDt);

        // Animate abyss embers
        for (var ei = 0; ei < embers.length; ei++) {
          var em = embers[ei];
          em.y -= em.vy * safeDt;
          if (em.y < FALL_Y - 58) {
            em.y = FALL_Y + 6;
            em.x = Math.floor(botRng() * VIEW_W);
          }
        }

        if (!started) return;

        var authoritative = !!api.isHost;
        for (var i = 0; i < racers.length; i++) {
          var r = racers[i];
          if (authoritative && r.isBot) {
            updateBotDecision(r, safeDt);
          }
          stepRacerPhysics(r, safeDt, authoritative);
        }

        // Smooth camera follow on local player with forward look-ahead
        if (localRacer) {
          var targetX;
          if (localRacer.state === 'respawn') {
            var sRing = course.rings[clamp(localRacer.lastSafeRingIdx, 0, course.rings.length - 1)];
            targetX = sRing.x - 135;
          } else {
            var lookAhead = clamp(localRacer.vx * 0.16, -20, 52);
            targetX = localRacer.x - 105 + lookAhead;
          }
          targetX = clamp(targetX, -24, course.portalX - VIEW_W + 78);
          camX += (targetX - camX) * Math.min(1, safeDt * 8.5);
        }

        // Host broadcasts live state to online clients
        if (authoritative) {
          syncAccum += safeDt;
          if (syncAccum >= SYNC_INTERVAL) {
            syncAccum = 0;
            broadcastState();
          }
        }
        void timeLeft;
      },

      render: function (ctx) {
        if (!ctx) return;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        renderTopBanner(ctx);
        renderCanyonPlayfield(ctx);
        renderScoreboardCards(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (!started || destroyed) return;
        if (playerId && localRacer && playerId !== localRacer.id) return;
        localHoldByPointer = true;
        updateLocalHoldState();
        void x;
        void y;
      },

      onPointerMove: function (x, y, playerId) {
        void x;
        void y;
        void playerId;
      },

      onPointerUp: function (x, y, playerId) {
        if (!started || destroyed) return;
        if (playerId && localRacer && playerId !== localRacer.id) return;
        localHoldByPointer = false;
        updateLocalHoldState();
        void x;
        void y;
      },

      onRemoteAction: function (playerId, action) {
        if (!api.isHost || !action) return;
        var r = racerById[playerId];
        if (!r || r.isBot) return;
        if (action.type === 'hold') {
          setRacerHolding(r, !!action.holding);
        }
      },

      onPrivateData: function (payload) {
        void payload;
      },

      onPublicData: function (payload) {
        if (api.isHost || !payload || payload.type !== 'state' || !payload.ps) return;
        var list = payload.ps;
        for (var i = 0; i < list.length; i++) {
          var row = list[i];
          var r = racerById[row[0]];
          if (!r) continue;
          var nx = row[1];
          var ny = row[2];
          var nvx = row[3];
          var nvy = row[4];
          var nhook = row[5];
          var ntheta = row[6] / 1000;
          var nomega = row[7] / 1000;
          var nrope = row[8];
          var nstate = row[9] === 1 ? 'swing' : (row[9] === 2 ? 'respawn' : 'air');
          var nresp = row[10] / 100;
          var nlap = row[11];
          var nmaxRing = row[12];
          var nsafe = row[13];
          var nhold = row[14] === 1;
          var cm0 = row[15] >>> 0;
          var cm1 = row[16] >>> 0;
          var nscore = row[17];

          var bigJump = Math.abs(nx - r.x) > 120 || nlap !== r.lap || nstate !== r.state;
          if (bigJump || !r.isLocal) {
            r.x = nx;
            r.y = ny;
          } else {
            r.x += (nx - r.x) * 0.45;
            r.y += (ny - r.y) * 0.45;
          }
          r.vx = nvx;
          r.vy = nvy;
          r.hookRingIdx = nhook;
          r.theta = ntheta;
          r.omega = nomega;
          r.ropeLen = nrope;
          r.state = nstate;
          r.respawnTimer = nresp;
          r.lap = nlap;
          r.maxPassedRing = nmaxRing;
          r.lastSafeRingIdx = nsafe;
          if (!r.isLocal) r.holding = nhold;
          r.coinMasks[0] = cm0;
          r.coinMasks[1] = cm1;
          if (typeof api.setScore === 'function') {
            api.setScore(r.id, nscore);
          }
        }
      },

      onKeyDown: function (key) {
        if (!started || destroyed) return;
        if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'Enter') {
          if (!localHoldByKey) {
            activeKey = key;
            localHoldByKey = true;
            updateLocalHoldState();
          }
        }
      },

      destroy: function () {
        destroyed = true;
        if (typeof window !== 'undefined' && window.removeEventListener) {
          window.removeEventListener('pointerup', handleGlobalPointerRelease);
          window.removeEventListener('pointercancel', handleGlobalPointerRelease);
          window.removeEventListener('keyup', handleGlobalKeyUp);
          window.removeEventListener('blur', handleWindowBlur);
        }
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
