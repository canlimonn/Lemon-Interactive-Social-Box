/* Lemon Interactive - Social Box
 * Mini Game 31: Tepsi Dengesi (Fizik - Restoran Denge Kaosu)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'tepsi-dengesi';
  var GAME_NUMBER = '31';
  var GAME_TITLE = 'Tepsi Dengesi';
  var GAME_GENRE = 'Fizik';
  var GAME_CATEGORY = 'Fizik';
  var GAME_DURATION = 40;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = 'E\u011fim s\u00fcrg\u00fcs\u00fcyle sallanan 5 barda\u011f\u0131 r\u00fczg\u00e2rda devirmeden dengede tut!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Strict layout bounds inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var PLAY_X = 10;
  var PLAY_Y = 74;
  var PLAY_W = 340;
  var PLAY_H = 434;

  var SALON_X = 12;
  var SALON_Y = 76;
  var SALON_W = 336;
  var SALON_H = 342;
  var FLOOR_Y = 398;

  var TRAY_PIVOT_X = 180;
  var TRAY_PIVOT_Y = 316;
  var TRAY_HALF_W = 104;
  var TRAY_H = 12;

  var SLIDER_BOX_X = 16;
  var SLIDER_BOX_Y = 422;
  var SLIDER_BOX_W = 328;
  var SLIDER_BOX_H = 80;
  var SLIDER_TRACK_L = 42;
  var SLIDER_TRACK_R = 318;
  var SLIDER_TRACK_Y = 468;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Gameplay & Physics constants
  var SAFE_ANGLE_DEG = 26;
  var WARN_ANGLE_DEG = 18;
  var MAX_ANGLE_DEG = 46;
  var SCORE_TICK_SEC = 0.5;
  var POINTS_PER_GLASS = 2;
  var FALL_PENALTY = -8;
  var RESPAWN_DURATION = 2.0;

  var PLAYER_TORQUE = 165;
  var ANGULAR_DAMPING = 1.35;
  var INSTABILITY_GAIN = 2.65;
  var COM_TORQUE_GAIN = 0.36;

  var GLASS_SLOTS = [-76, -38, 0, 38, 76];
  var GLASS_EDGE_LIMIT = 98;
  var GLASS_W = 20;
  var GLASS_H = 34;

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  var DRINK_SPECS = [
    { name: 'Limon', fill: '#FFE600', bright: '#FFF9A6', dark: '#B89B00', straw: '#FF3366', garnish: 'lemon' },
    { name: 'Cilek', fill: '#FF3366', bright: '#FF8AA8', dark: '#A8153B', straw: '#00F0FF', garnish: 'berry' },
    { name: 'Lagun', fill: '#00F0FF', bright: '#A8FCFF', dark: '#008EA3', straw: '#FFE600', garnish: 'ice' },
    { name: 'Mojito', fill: '#00FF9D', bright: '#ADFFDC', dark: '#009E60', straw: '#FFFFFF', garnish: 'leaf' },
    { name: 'Iksir', fill: '#B366FF', bright: '#E0BDFF', dark: '#6E29B8', straw: '#00FF9D', garnish: 'berry' }
  ];

  // Bot PD controller difficulty profiles
  var BOT_PROFILES = {
    hard: {
      delay: 0.115,
      kp: 0.034,
      kd: 0.013,
      kf: 0.0026,
      noise: 0.085,
      slew: 5.8
    },
    normal: {
      delay: 0.20,
      kp: 0.034,
      kd: 0.008,
      kf: 0.0014,
      noise: 0.135,
      slew: 4.3
    },
    easy: {
      delay: 0.235,
      kp: 0.034,
      kd: 0.0064,
      kf: 0.0008,
      noise: 0.165,
      slew: 3.8
    }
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

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 31042025;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Deterministic shared wind timeline across the 40s match
  function buildWindTimeline(rng, totalDuration) {
    var segments = [];
    // Brief calm warm-up
    segments.push({ start: 0, end: 1.8, target: 0, dir: 0, label: 'SAK\u0130N' });
    var t = 1.8;
    var dir = rng() < 0.5 ? -1 : 1;
    var idx = 0;

    while (t < totalDuration + 4) {
      var progress = clamp(t / Math.max(1, totalDuration), 0, 1);
      var isCalmBreak = (idx > 0 && idx % 3 === 2 && progress < 0.78);
      if (isCalmBreak) {
        var calmLen = 1.15 + rng() * 0.55;
        segments.push({
          start: t,
          end: t + calmLen,
          target: dir * (8 + rng() * 8),
          dir: 0,
          label: 'HAF\u0130F'
        });
        t += calmLen;
        dir = -dir;
        idx++;
        continue;
      }

      // Flip direction mostly, occasional double push for spice
      if (idx > 0) {
        dir = rng() < 0.78 ? -dir : dir;
      }

      var baseMag = 46 + progress * 44; // 46 -> 90
      var mag = baseMag + (rng() * 18 - 6);
      if (progress > 0.72) {
        mag += 8; // Climax rush
      }
      mag = clamp(mag, 38, 98);

      var segLen = (2.7 - progress * 0.75) + rng() * 1.05;
      segments.push({
        start: t,
        end: t + segLen,
        target: dir * mag,
        dir: dir,
        label: dir < 0 ? 'SOL ES\u0130NT\u0130' : 'SA\u011e ES\u0130NT\u0130'
      });
      t += segLen;
      idx++;
    }
    return segments;
  }

  function createFreshGlasses() {
    var arr = [];
    for (var i = 0; i < 5; i++) {
      arr.push({
        id: i,
        slotX: GLASS_SLOTS[i],
        x: GLASS_SLOTS[i],
        vx: 0,
        wobble: 0,
        wobbleVel: 0,
        slosh: 0,
        state: 'standing', // 'standing' | 'falling' | 'broken'
        wx: TRAY_PIVOT_X + GLASS_SLOTS[i],
        wy: TRAY_PIVOT_Y - TRAY_H * 0.5 - GLASS_H * 0.5,
        wvx: 0,
        wvy: 0,
        rot: 0,
        vrot: 0,
        popScale: 0.25
      });
    }
    return arr;
  }

  function createGame(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;
    var seed = Number(api.seed) || 3131;
    var windRng = createSeededRng((seed ^ 0x2F6E2B1) >>> 0);
    var botBaseRng = createSeededRng((seed ^ 0x5A3C91E7) >>> 0);
    var vfxRng = createSeededRng((seed ^ 0x71B4A9) >>> 0);

    var windTimeline = buildWindTimeline(windRng, duration);

    var started = false;
    var elapsed = 0;
    var animTime = 0;
    var currentWind = 0;
    var targetWind = 0;
    var nextWindDir = 0;
    var telegraphTimer = 0;
    var windPhaseText = 'HAZIRLAN';

    var lampSwing = 0;
    var lampSwingVel = 0;

    // Network sync timers
    var publicSyncTimer = 0;
    var actionSendTimer = 0;
    var lastSentSlider = 0;

    // Local input state
    var pointer = {
      active: false,
      mode: 'slider', // 'slider' | 'relative'
      startX: 0,
      startSlider: 0
    };
    var keyHoldTimer = 0;

    // Ambient salon wind streaks & shattered glass effects (for local player view)
    var windParticles = [];
    for (var wp = 0; wp < 26; wp++) {
      windParticles.push({
        x: SALON_X + vfxRng() * SALON_W,
        y: SALON_Y + 14 + vfxRng() * (SALON_H - 36),
        len: 10 + Math.floor(vfxRng() * 18),
        spd: 0.7 + vfxRng() * 0.7,
        kind: wp % 4 === 0 ? 'spark' : 'streak',
        color: wp % 3 === 0 ? '#00F0FF' : (wp % 3 === 1 ? '#F4F6FF' : '#FFE600')
      });
    }

    var shards = [];   // { x, y, vx, vy, size, color, life, maxLife }
    var splashes = []; // { x, y, w, color, life, maxLife }
    var floatMsgs = []; // { x, y, text, color, life, maxLife }
    var skylineStars = [];
    for (var si = 0; si < 18; si++) {
      skylineStars.push({
        x: 34 + ((si * 47) % 292),
        y: 94 + ((si * 29) % 72),
        phase: si * 0.9,
        color: si % 3 === 0 ? '#FFE600' : (si % 3 === 1 ? '#00F0FF' : '#F4F6FF')
      });
    }

    // Per-player tray states
    var trays = [];
    var trayById = {};

    function initTrays() {
      trays = [];
      trayById = {};
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var diff = p.difficulty || 'normal';
        var prof = BOT_PROFILES[diff] || BOT_PROFILES.normal;
        var botSeed = ((seed + (i + 1) * 7919) ^ 0x13579BDF) >>> 0;
        var brng = createSeededRng(botSeed);

        var t = {
          id: p.id,
          player: p,
          index: i,
          color: p.color || SEAT_FALLBACK_COLORS[i % SEAT_FALLBACK_COLORS.length],
          isBot: Boolean(p.isBot),
          isLocal: p.id === localId,
          angle: 0,
          angVel: 0,
          slider: 0,
          remoteSlider: 0,
          glasses: createFreshGlasses(),
          standingCount: 5,
          respawnTimer: 0,
          scoreTickTimer: 0,
          streakTicks: 0,
          scoreFlash: 0,
          lastDelta: 0,
          trayBounce: 0,
          // Bot delayed PD memory
          botProfile: {
            delay: prof.delay * (0.9 + brng() * 0.2),
            kp: prof.kp * (0.92 + brng() * 0.16),
            kd: prof.kd * (0.9 + brng() * 0.2),
            kf: prof.kf * (0.85 + brng() * 0.3),
            noise: prof.noise,
            slew: prof.slew
          },
          botRng: brng,
          botNoiseVal: 0,
          botNoiseTimer: 0,
          history: [] // { t, angle, angVel, wind }
        };
        trays.push(t);
        trayById[p.id] = t;
      }
    }

    initTrays();

    function getLocalTray() {
      return trayById[localId] || trays[0] || null;
    }

    function spawnShards(x, y, color, count) {
      var n = count || 12;
      for (var i = 0; i < n; i++) {
        var ang = -Math.PI * (0.1 + vfxRng() * 0.8);
        var spd = 45 + vfxRng() * 135;
        shards.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          size: i % 3 === 0 ? 5 : 3,
          color: i % 4 === 0 ? '#F4F6FF' : color,
          life: 0.45 + vfxRng() * 0.35,
          maxLife: 0.8
        });
      }
      splashes.push({
        x: clamp(x, SALON_X + 18, SALON_X + SALON_W - 18),
        y: FLOOR_Y + 4,
        w: 22 + Math.floor(vfxRng() * 14),
        color: color,
        life: 3.4,
        maxLife: 3.4
      });
      if (splashes.length > 10) {
        splashes.shift();
      }
    }

    function pushLocalFloat(x, y, text, color) {
      floatMsgs.push({
        x: clamp(x, 34, LOGICAL_W - 34),
        y: y,
        text: text,
        color: color || '#FFE600',
        life: 0.85,
        maxLife: 0.85
      });
    }

    function updateWind(dt) {
      var seg = windTimeline[windTimeline.length - 1];
      var nextSeg = null;
      for (var i = 0; i < windTimeline.length; i++) {
        if (elapsed >= windTimeline[i].start && elapsed < windTimeline[i].end) {
          seg = windTimeline[i];
          nextSeg = windTimeline[i + 1] || null;
          break;
        }
      }

      // Add subtle natural turbulence wave on top of segment target
      var wave = Math.sin(elapsed * 2.7) * 5.5 + Math.cos(elapsed * 4.3) * 3.0;
      targetWind = seg.target + (seg.dir !== 0 ? wave : wave * 0.35);

      var timeToSwitch = seg.end - elapsed;
      if (nextSeg && nextSeg.dir !== 0 && nextSeg.dir !== seg.dir && timeToSwitch <= 0.85) {
        telegraphTimer = timeToSwitch;
        nextWindDir = nextSeg.dir;
      } else {
        telegraphTimer = 0;
        nextWindDir = seg.dir;
      }

      if (Math.abs(currentWind) < 10) {
        windPhaseText = 'SAK\u0130N HAVA';
      } else if (currentWind < 0) {
        windPhaseText = Math.abs(currentWind) > 52 ? 'SERT SOL R\u00dcZG\u00c2R!' : 'SOL R\u00dcZG\u00c2R';
      } else {
        windPhaseText = Math.abs(currentWind) > 52 ? 'SERT SA\u011e R\u00dcZG\u00c2R!' : 'SA\u011e R\u00dcZG\u00c2R';
      }

      // Smooth wind force transition
      var windLerp = 1 - Math.exp(-5.0 * dt);
      currentWind += (targetWind - currentWind) * windLerp;

      // Ceiling lamps pendulum response to wind
      var targetLamp = clamp(currentWind * 0.0046, -0.34, 0.34);
      var lampAcc = (targetLamp - lampSwing) * 18 - lampSwingVel * 2.8;
      lampSwingVel += lampAcc * dt;
      lampSwing += lampSwingVel * dt;

      // Advance ambient wind particles
      var windSpd = currentWind * 4.2;
      for (var p = 0; p < windParticles.length; p++) {
        var wp = windParticles[p];
        var vx = (Math.abs(windSpd) < 16 ? (windSpd >= 0 ? 16 : -16) : windSpd) * wp.spd;
        wp.x += vx * dt;
        wp.y += Math.sin(animTime * 3 + p) * 10 * dt;
        if (wp.x > SALON_X + SALON_W + 24) {
          wp.x = SALON_X - 20;
          wp.y = SALON_Y + 14 + vfxRng() * (SALON_H - 40);
        } else if (wp.x < SALON_X - 24) {
          wp.x = SALON_X + SALON_W + 20;
          wp.y = SALON_Y + 14 + vfxRng() * (SALON_H - 40);
        }
      }
    }

    function updateBotControl(tray, dt) {
      // Record current physical state for delayed sensing
      tray.history.push({
        t: elapsed,
        angle: tray.angle,
        angVel: tray.angVel,
        wind: currentWind
      });
      // Trim old history beyond 0.6s
      var cutoff = elapsed - 0.6;
      while (tray.history.length > 2 && tray.history[0].t < cutoff) {
        tray.history.shift();
      }

      var prof = tray.botProfile;
      // Update low-frequency human-like hand jitter noise
      tray.botNoiseTimer -= dt;
      if (tray.botNoiseTimer <= 0) {
        tray.botNoiseTimer = 0.14 + tray.botRng() * 0.22;
        tray.botNoiseVal = (tray.botRng() * 2 - 1) * prof.noise;
      }

      // If respawning, drift slider gently back to center
      if (tray.respawnTimer > 0) {
        tray.slider += (0 - tray.slider) * Math.min(1, 5 * dt);
        return;
      }

      // Lookup delayed state at (elapsed - prof.delay)
      var queryT = elapsed - prof.delay;
      var sample = tray.history[0];
      for (var i = tray.history.length - 1; i >= 0; i--) {
        if (tray.history[i].t <= queryT) {
          sample = tray.history[i];
          break;
        }
      }

      // Delayed PD controller + wind feedforward + noise
      var desiredU = -(prof.kp * sample.angle + prof.kd * sample.angVel)
        - (prof.kf * sample.wind)
        + tray.botNoiseVal;

      desiredU = clamp(desiredU, -1, 1);

      // Slew-rate limit to emulate physical thumb movement speed
      var maxStep = prof.slew * dt;
      var diff = desiredU - tray.slider;
      if (Math.abs(diff) <= maxStep) {
        tray.slider = desiredU;
      } else {
        tray.slider += (diff > 0 ? maxStep : -maxStep);
      }
      tray.slider = clamp(tray.slider, -1, 1);
    }

    function stepTrayPhysics(tray, dt, applyScoring) {
      if (tray.scoreFlash > 0) {
        tray.scoreFlash = Math.max(0, tray.scoreFlash - dt);
      }
      if (tray.trayBounce > 0) {
        tray.trayBounce = Math.max(0, tray.trayBounce - dt * 3.2);
      }

      // Handle 2.0s respawn countdown when all 5 glasses have fallen
      if (tray.respawnTimer > 0) {
        tray.respawnTimer -= dt;
        // Gently level the empty tray while waiter prepares new one
        tray.angle *= Math.exp(-5.0 * dt);
        tray.angVel *= Math.exp(-6.0 * dt);
        updateFallingGlasses(tray, dt);

        if (tray.respawnTimer <= 0) {
          tray.respawnTimer = 0;
          tray.angle = 0;
          tray.angVel = 0;
          tray.glasses = createFreshGlasses();
          tray.standingCount = 5;
          tray.scoreTickTimer = 0;
          tray.streakTicks = 0;
          tray.trayBounce = 1.0;

          if (tray.isLocal) {
            if (api.sfx && api.sfx.start) api.sfx.start();
            if (api.burst) api.burst(TRAY_PIVOT_X, TRAY_PIVOT_Y - 26, '#00FF9D', 14);
            if (api.popup) api.popup(TRAY_PIVOT_X, TRAY_PIVOT_Y - 56, 'YEN\u0130 TEPS\u0130!', '#00FF9D');
          }
        }
        return;
      }

      // Compute center-of-mass offset of standing glasses
      var sumX = 0;
      var standCount = 0;
      for (var gi = 0; gi < tray.glasses.length; gi++) {
        var g = tray.glasses[gi];
        if (g.state === 'standing') {
          sumX += g.x;
          standCount++;
        }
      }
      var avgX = standCount > 0 ? (sumX / standCount) : 0;

      // Angular acceleration (deg/s^2)
      var sinAng = Math.sin((tray.angle * Math.PI) / 180);
      var windTorque = currentWind;
      var comTorque = avgX * COM_TORQUE_GAIN;
      var instability = tray.angle * INSTABILITY_GAIN;
      var playerTorque = tray.slider * PLAYER_TORQUE;
      var damping = -tray.angVel * ANGULAR_DAMPING;

      var angAcc = windTorque + comTorque + instability + playerTorque + damping;

      tray.angVel += angAcc * dt;
      tray.angVel = clamp(tray.angVel, -170, 170);
      tray.angle += tray.angVel * dt;

      if (tray.angle > MAX_ANGLE_DEG) {
        tray.angle = MAX_ANGLE_DEG;
        if (tray.angVel > 0) tray.angVel *= -0.2;
      } else if (tray.angle < -MAX_ANGLE_DEG) {
        tray.angle = -MAX_ANGLE_DEG;
        if (tray.angVel < 0) tray.angVel *= -0.2;
      }

      var absAngle = Math.abs(tray.angle);
      var rad = (tray.angle * Math.PI) / 180;
      var cosR = Math.cos(rad);
      var sinR = Math.sin(rad);

      // Update each glass on the tray
      var newlyFallen = 0;
      standCount = 0;
      for (var i = 0; i < tray.glasses.length; i++) {
        var gl = tray.glasses[i];
        if (gl.popScale < 1) {
          gl.popScale = Math.min(1, gl.popScale + dt * 4.5);
        }

        if (gl.state === 'standing') {
          // Liquid slosh & subtle glass wobble
          var targetSlosh = clamp(tray.angle * 0.045 + tray.angVel * 0.005, -0.75, 0.75);
          gl.slosh += (targetSlosh - gl.slosh) * Math.min(1, dt * 10);

          var wobbleForce = (tray.angle * 0.012 - gl.wobble) * 34 - gl.wobbleVel * 6.5;
          gl.wobbleVel += wobbleForce * dt;
          gl.wobble = clamp(gl.wobble + gl.wobbleVel * dt, -0.35, 0.35);

          // Sliding physics along tray surface
          // Static friction keeps glasses steady below ~11 deg; stronger slide above 14 deg, rapid beyond 26 deg
          var slideAcc = 0;
          if (absAngle > 11) {
            var excess = (absAngle - 11) / 15;
            var dirSign = tray.angle > 0 ? 1 : -1;
            var edgeBoost = 1 + (Math.abs(gl.x) / TRAY_HALF_W) * 0.45;
            slideAcc = dirSign * (44 * excess + 62 * excess * excess) * edgeBoost;
          } else {
            // Gentle grip/re-centering when player holds tray nicely level (< 11 deg)
            var homeDiff = gl.slotX - gl.x;
            slideAcc = clamp(homeDiff * 1.4, -22, 22);
          }

          // Friction damping along tray surface
          gl.vx += slideAcc * dt;
          gl.vx *= Math.exp((absAngle > SAFE_ANGLE_DEG ? -1.1 : -3.4) * dt);
          gl.x += gl.vx * dt;

          // Outer glasses slide right off the edge when tray tilts too far
          var tippedOff = Math.abs(gl.x) > GLASS_EDGE_LIMIT || (absAngle > 32 && Math.abs(gl.x) > 52 && gl.x * tray.angle > 0);
          if (tippedOff) {
            gl.state = 'falling';
            var worldX = TRAY_PIVOT_X + gl.x * cosR + (-(TRAY_H * 0.5 + GLASS_H * 0.5)) * (-sinR);
            var worldY = TRAY_PIVOT_Y + gl.x * sinR + (-(TRAY_H * 0.5 + GLASS_H * 0.5)) * cosR;
            gl.wx = worldX;
            gl.wy = worldY;
            var fallDir = gl.x >= 0 ? 1 : -1;
            gl.wvx = fallDir * (48 + Math.abs(gl.vx) * 0.65);
            gl.wvy = -25 + Math.abs(sinAng) * 20;
            gl.rot = rad;
            gl.vrot = fallDir * (4.2 + (i % 3) * 0.9);
            newlyFallen++;
          } else {
            standCount++;
          }
        }
      }

      updateFallingGlasses(tray, dt);
      tray.standingCount = standCount;

      // Apply fall penalties (-8 per fallen glass)
      if (newlyFallen > 0) {
        if (applyScoring && api.addScore) {
          var penalty = newlyFallen * FALL_PENALTY;
          var curScore = tray.player ? Number(tray.player.score || 0) : 0;
          // Allow score to drop cleanly (clamp at 0 floor so scoreboard stays tidy)
          var appliedDelta = curScore + penalty < 0 ? -curScore : penalty;
          if (appliedDelta !== 0) {
            api.addScore(tray.id, appliedDelta);
          }
          tray.lastDelta = penalty;
          tray.scoreFlash = 0.55;
        }
        tray.streakTicks = 0;

        if (tray.isLocal) {
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.shake) api.shake(7);
          var tipX = TRAY_PIVOT_X + (tray.angle >= 0 ? 84 : -84);
          if (api.popup) api.popup(tipX, TRAY_PIVOT_Y - 24, String(newlyFallen * FALL_PENALTY), '#FF3366');
        }

        // If ALL 5 glasses fell off, start 2.0s new tray respawn timer
        if (tray.standingCount <= 0) {
          tray.respawnTimer = RESPAWN_DURATION;
          tray.scoreTickTimer = 0;
          if (tray.isLocal && api.popup) {
            api.popup(TRAY_PIVOT_X, TRAY_PIVOT_Y - 62, 'TEPS\u0130 BO\u015eALDI!', '#FF9933');
          }
        }
      }

      // Scoring tick: every 0.5s while |angle| <= 26 deg and glasses remain standing
      if (tray.standingCount > 0 && absAngle <= SAFE_ANGLE_DEG) {
        tray.scoreTickTimer += dt;
        if (tray.scoreTickTimer >= SCORE_TICK_SEC) {
          tray.scoreTickTimer -= SCORE_TICK_SEC;
          var gain = tray.standingCount * POINTS_PER_GLASS;
          tray.streakTicks++;
          if (applyScoring && api.addScore) {
            api.addScore(tray.id, gain);
            tray.lastDelta = gain;
            tray.scoreFlash = 0.35;
          }
          if (tray.isLocal) {
            if (tray.standingCount === 5 && tray.streakTicks % 4 === 0) {
              if (api.sfx && api.sfx.combo) api.sfx.combo(Math.min(8, Math.floor(tray.streakTicks / 4)));
            } else {
              if (api.sfx && api.sfx.good) api.sfx.good();
            }
            pushLocalFloat(TRAY_PIVOT_X, TRAY_PIVOT_Y - 72, '+' + gain, tray.standingCount === 5 ? '#00FF9D' : '#FFE600');
            if (api.burst && tray.standingCount === 5) {
              api.burst(TRAY_PIVOT_X, TRAY_PIVOT_Y - 40, '#00FF9D', 6);
            }
          }
        }
      } else {
        // Decay tick progress slowly when out of safe zone
        tray.scoreTickTimer = Math.max(0, tray.scoreTickTimer - dt * 0.6);
      }
    }

    function updateFallingGlasses(tray, dt) {
      for (var i = 0; i < tray.glasses.length; i++) {
        var gl = tray.glasses[i];
        if (gl.state !== 'falling') continue;
        gl.wvy += 580 * dt;
        gl.wx += gl.wvx * dt;
        gl.wy += gl.wvy * dt;
        gl.rot += gl.vrot * dt;

        if (gl.wy >= FLOOR_Y - 6) {
          gl.state = 'broken';
          if (tray.isLocal) {
            var spec = DRINK_SPECS[gl.id % DRINK_SPECS.length];
            spawnShards(gl.wx, FLOOR_Y - 2, spec.fill, 14);
            if (api.burst) api.burst(gl.wx, FLOOR_Y - 4, spec.fill, 8);
          }
        }
      }
    }

    function updateVfx(dt) {
      for (var i = shards.length - 1; i >= 0; i--) {
        var s = shards[i];
        s.vy += 420 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > FLOOR_Y + 8) {
          s.y = FLOOR_Y + 8;
          s.vy *= -0.35;
          s.vx *= 0.6;
        }
        s.life -= dt;
        if (s.life <= 0) shards.splice(i, 1);
      }

      for (var j = splashes.length - 1; j >= 0; j--) {
        splashes[j].life -= dt;
        if (splashes[j].life <= 0) splashes.splice(j, 1);
      }

      for (var k = floatMsgs.length - 1; k >= 0; k--) {
        var fm = floatMsgs[k];
        fm.y -= 36 * dt;
        fm.life -= dt;
        if (fm.life <= 0) floatMsgs.splice(k, 1);
      }
    }

    function mapXToSlider(x) {
      var t = (x - SLIDER_TRACK_L) / (SLIDER_TRACK_R - SLIDER_TRACK_L);
      var val = clamp(t * 2 - 1, -1, 1);
      // Gentle deadzone snap at center 0
      if (Math.abs(val) < 0.04) val = 0;
      return val;
    }

    function sendSliderActionIfNeeded(force) {
      if (isHost) return;
      var localTray = getLocalTray();
      if (!localTray) return;
      var val = Math.round(localTray.slider * 100) / 100;
      if (force || Math.abs(val - lastSentSlider) >= 0.03) {
        lastSentSlider = val;
        if (api.sendAction) {
          api.sendAction({ type: 'slider', v: val });
        }
      }
    }

    function broadcastState() {
      if (!isHost || !api.broadcastPublic) return;
      var packed = [];
      for (var i = 0; i < trays.length; i++) {
        var tr = trays[i];
        var gMask = 0;
        for (var gi = 0; gi < tr.glasses.length; gi++) {
          if (tr.glasses[gi].state === 'standing') gMask |= (1 << gi);
        }
        packed.push([
          tr.id,
          Math.round(tr.angle * 10) / 10,
          Math.round(tr.angVel * 10) / 10,
          gMask,
          Math.round(tr.respawnTimer * 100) / 100,
          tr.player ? Math.round(Number(tr.player.score || 0)) : 0
        ]);
      }
      api.broadcastPublic({
        e: Math.round(elapsed * 100) / 100,
        w: Math.round(currentWind * 10) / 10,
        p: packed
      });
    }

    // ==================== RENDERING ====================

    function renderTopBanner(ctx) {
      var localTray = getLocalTray();
      var ang = localTray ? localTray.angle : 0;
      var absAng = Math.abs(ang);
      var inDanger = absAng > SAFE_ANGLE_DEG;
      var borderCol = inDanger ? '#FF3366' : (absAng > WARN_ANGLE_DEG ? '#FFE600' : GAME_ACCENT);

      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#121324', borderCol, '#070812');

      // Left block: Wind indicator (x: 20..124)
      var windAbs = Math.abs(currentWind);
      var windDir = currentWind < -5 ? -1 : (currentWind > 5 ? 1 : 0);
      var windCol = windDir === 0 ? '#9EA9D6' : (windAbs > 50 ? '#FF3366' : '#00F0FF');
      var windArrows = windDir < 0 ? '<<<' : (windDir > 0 ? '>>>' : '---');

      drawText(ctx, 'R\u00dcZG\u00c2R ' + windArrows, 70, 26, 10, windCol, 'center', '#090A14');

      // Wind strength bar (5 pixel segments)
      var barX = 24;
      var barY = 44;
      var filledBars = Math.min(5, Math.ceil(windAbs / 15));
      for (var b = 0; b < 5; b++) {
        var bx = barX + b * 18;
        ctx.fillStyle = '#090A14';
        ctx.fillRect(bx - 1, barY - 1, 15, 11);
        var active = b < filledBars;
        var segCol = b >= 4 ? '#FF3366' : (b >= 2 ? '#FFE600' : '#00F0FF');
        ctx.fillStyle = active ? segCol : '#1F2442';
        ctx.fillRect(bx, barY, 13, 9);
      }

      // Center block: Angle & status (x: 180)
      var angSign = ang > 0.4 ? '+' : (ang < -0.4 ? '-' : '');
      var angTxt = angSign + Math.round(absAng) + '\u00b0';
      var angCol = inDanger ? '#FF3366' : (absAng <= 12 ? '#00FF9D' : '#FFE600');
      drawText(ctx, angTxt, 180, 27, 17, angCol, 'center', '#090A14');

      var subTxt = '';
      var subCol = '#F4F6FF';
      if (localTray && localTray.respawnTimer > 0) {
        subTxt = 'YEN\u0130 TEPS\u0130 ' + localTray.respawnTimer.toFixed(1) + 's';
        subCol = '#FF9933';
      } else if (inDanger) {
        subTxt = 'KAYIYOR! D\u00dcZELT!';
        subCol = '#FF3366';
      } else {
        var cnt = localTray ? localTray.standingCount : 5;
        subTxt = cnt + '/5 BARDAK  +' + (cnt * POINTS_PER_GLASS);
        subCol = cnt === 5 ? '#00FF9D' : '#FFE600';
      }
      drawText(ctx, subTxt, 180, 50, 9.5, subCol, 'center', '#090A14');

      // Right block: 0.5s Point Tick Fill Gauge (x: 246..338)
      var tickRatio = localTray ? clamp(localTray.scoreTickTimer / SCORE_TICK_SEC, 0, 1) : 0;
      var tickLabel = inDanger ? 'DURDU!' : 'PUAN AKI\u015eI';
      drawText(ctx, tickLabel, 294, 26, 9.5, inDanger ? '#FF3366' : '#00FF9D', 'center', '#090A14');

      ctx.fillStyle = '#090A14';
      ctx.fillRect(250, 42, 88, 13);
      ctx.fillStyle = '#1D2240';
      ctx.fillRect(252, 44, 84, 9);
      var fillW = Math.round(84 * tickRatio);
      if (fillW > 0) {
        ctx.fillStyle = inDanger ? '#FF3366' : '#00FF9D';
        ctx.fillRect(252, 44, fillW, 9);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(252 + Math.max(0, fillW - 3), 44, 3, 9);
      }
    }

    function renderSalonBackdrop(ctx) {
      // Main playfield frame
      drawBox(ctx, PLAY_X, PLAY_Y, PLAY_W, PLAY_H, '#101226', '#333C70', '#070812');

      ctx.save();
      ctx.beginPath();
      ctx.rect(SALON_X, SALON_Y, SALON_W, SALON_H);
      ctx.clip();

      // Wall base with subtle pixel bistro stripes
      ctx.fillStyle = '#12152B';
      ctx.fillRect(SALON_X, SALON_Y, SALON_W, SALON_H);
      ctx.fillStyle = '#171B36';
      for (var sx = SALON_X; sx < SALON_X + SALON_W; sx += 24) {
        ctx.fillRect(sx, SALON_Y, 10, 260);
      }

      // Panoramic Night City Window in restaurant wall
      var winX = 28;
      var winY = 88;
      var winW = 304;
      var winH = 126;
      ctx.fillStyle = '#090B1A';
      ctx.fillRect(winX, winY, winW, winH);
      // Window pixel border
      ctx.fillStyle = '#2C3566';
      ctx.fillRect(winX, winY, winW, 4);
      ctx.fillRect(winX, winY + winH - 4, winW, 4);
      ctx.fillRect(winX, winY, 4, winH);
      ctx.fillRect(winX + winW - 4, winY, 4, winH);
      // Vertical window mullions
      ctx.fillRect(winX + 100, winY, 4, winH);
      ctx.fillRect(winX + 200, winY, 4, winH);

      // Twinkling night stars inside window
      for (var st = 0; st < skylineStars.length; st++) {
        var star = skylineStars[st];
        var tw = Math.sin(animTime * 3.5 + star.phase);
        if (tw > -0.25) {
          ctx.fillStyle = star.color;
          ctx.fillRect(star.x, star.y, tw > 0.5 ? 3 : 2, tw > 0.5 ? 3 : 2);
        }
      }

      // Pixel city skyline silhouette inside window
      var buildings = [
        [34, 152, 26, 58], [62, 138, 30, 72], [96, 162, 24, 48],
        [124, 144, 34, 66], [162, 156, 26, 54], [192, 134, 32, 76],
        [228, 150, 28, 60], [260, 140, 34, 70], [298, 158, 30, 52]
      ];
      for (var bi = 0; bi < buildings.length; bi++) {
        var bd = buildings[bi];
        ctx.fillStyle = '#151936';
        ctx.fillRect(bd[0], bd[1], bd[2], bd[3]);
        // Lit tiny pixel windows
        ctx.fillStyle = bi % 2 === 0 ? '#FFE600' : '#00F0FF';
        for (var wy = bd[1] + 8; wy < bd[1] + bd[3] - 10; wy += 12) {
          for (var wx = bd[0] + 5; wx < bd[0] + bd[2] - 6; wx += 9) {
            if (((wx + wy + bi) % 3) !== 0) {
              ctx.fillRect(wx, wy, 4, 5);
            }
          }
        }
      }

      // Neon Bistro Sign in center-top of wall
      var neonPulse = 0.8 + 0.2 * Math.sin(animTime * 5);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(126, 102, 108, 28);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(126, 102, 108, 2);
      ctx.fillRect(126, 128, 108, 2);
      ctx.fillRect(126, 102, 2, 28);
      ctx.fillRect(232, 102, 2, 28);
      ctx.save();
      ctx.globalAlpha = neonPulse;
      drawText(ctx, 'BISTRO 31', 180, 116, 11.5, '#FFE600', 'center', '#4A0C22');
      ctx.restore();

      // Wainscoting wood/indigo wall panels (y: 332..376)
      ctx.fillStyle = '#1D2142';
      ctx.fillRect(SALON_X, 332, SALON_W, 44);
      ctx.fillStyle = '#38437D';
      ctx.fillRect(SALON_X, 332, SALON_W, 4);
      for (var px = SALON_X + 10; px < SALON_X + SALON_W - 10; px += 42) {
        ctx.fillStyle = '#151833';
        ctx.fillRect(px, 342, 32, 26);
        ctx.fillStyle = '#29305C';
        ctx.fillRect(px, 342, 32, 2);
      }

      // Bistro Checkered Floor (y: 376..418)
      var tileW = 24;
      var tileH = 14;
      for (var fy = 376; fy < SALON_Y + SALON_H; fy += tileH) {
        var rowIdx = Math.floor((fy - 376) / tileH);
        for (var fx = SALON_X; fx < SALON_X + SALON_W; fx += tileW) {
          var colIdx = Math.floor((fx - SALON_X) / tileW);
          ctx.fillStyle = (rowIdx + colIdx) % 2 === 0 ? '#181C38' : '#262C54';
          ctx.fillRect(fx, fy, tileW, tileH);
        }
      }
      // Floor trim line
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(SALON_X, 376, SALON_W, 2);

      // Swaying Ceiling Bistro Lamps (left & right)
      drawHangingLamp(ctx, 64, SALON_Y, '#FFE600');
      drawHangingLamp(ctx, 296, SALON_Y, '#00F0FF');

      // Spilled neon puddles on the checkered floor
      for (var sp = 0; sp < splashes.length; sp++) {
        var spl = splashes[sp];
        var alpha = clamp(spl.life / spl.maxLife, 0, 1) * 0.78;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = spl.color;
        ctx.fillRect(Math.round(spl.x - spl.w * 0.5), Math.round(spl.y), spl.w, 5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(spl.x - spl.w * 0.25), Math.round(spl.y + 1), Math.max(4, Math.round(spl.w * 0.35)), 2);
        ctx.restore();
      }

      // Wind streaks & gust particles
      renderWindParticles(ctx);

      // Floating Wind Direction Banner / Gust Telegraph inside upper salon
      renderSalonWindHud(ctx);

      ctx.restore();
    }

    function drawHangingLamp(ctx, anchorX, anchorY, glowColor) {
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(lampSwing);

      // Cord
      ctx.fillStyle = '#4B568F';
      ctx.fillRect(-1, 0, 3, 28);
      // Warm neon cone glow
      ctx.fillStyle = glowColor;
      ctx.globalAlpha = 0.10;
      ctx.beginPath();
      ctx.moveTo(-14, 38);
      ctx.lineTo(14, 38);
      ctx.lineTo(40, 118);
      ctx.lineTo(-40, 118);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // Pixel lampshade
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(-15, 26, 30, 14);
      ctx.fillStyle = '#2A3159';
      ctx.fillRect(-13, 28, 26, 10);
      ctx.fillStyle = glowColor;
      ctx.fillRect(-11, 36, 22, 4);
      // Glowing bulb
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, 40, 8, 4);

      ctx.restore();
    }

    function renderWindParticles(ctx) {
      var intensity = clamp(Math.abs(currentWind) / 55, 0.15, 1);
      for (var i = 0; i < windParticles.length; i++) {
        var wp = windParticles[i];
        ctx.save();
        ctx.globalAlpha = intensity * (wp.kind === 'spark' ? 0.78 : 0.42);
        ctx.fillStyle = wp.color;
        if (wp.kind === 'spark') {
          ctx.fillRect(Math.round(wp.x), Math.round(wp.y), 4, 4);
        } else {
          var len = Math.max(6, Math.round(wp.len * (0.4 + intensity * 0.9)));
          ctx.fillRect(Math.round(wp.x), Math.round(wp.y), len, 2);
        }
        ctx.restore();
      }
    }

    function renderSalonWindHud(ctx) {
      var y = 148;
      // Gust shift warning telegraph
      if (started && telegraphTimer > 0 && nextWindDir !== 0) {
        var blink = Math.floor(animTime * 12) % 2 === 0;
        if (blink) {
          var warnTxt = nextWindDir < 0 ? '\u25c0\u25c0 SOL ES\u0130NT\u0130 GEL\u0130YOR!' : 'SA\u011e ES\u0130NT\u0130 GEL\u0130YOR! \u25b6\u25b6';
          drawBox(ctx, 72, y - 14, 216, 28, '#2E1024', '#FF9933', '#090A14');
          drawText(ctx, warnTxt, 180, y, 9.5, '#FFE600', 'center', '#090A14');
          return;
        }
      }

      if (Math.abs(currentWind) < 12) return;

      var dir = currentWind < 0 ? -1 : 1;
      var strong = Math.abs(currentWind) > 50;
      var col = strong ? '#FF3366' : '#00F0FF';
      var arrowStr = dir < 0 ? '\u25c0\u25c0\u25c0' : '\u25b6\u25b6\u25b6';
      var shift = Math.sin(animTime * 10) * 4 * dir;

      drawText(ctx, arrowStr + '  ' + windPhaseText + '  ' + arrowStr, 180 + shift, y, 10, col, 'center', '#090A14');
    }

    function renderBalanceArc(ctx, angleDeg) {
      // Crisp pixel protractor arc behind the tray showing ±26° safe zone
      var arcR = 114;
      var cx = TRAY_PIVOT_X;
      var cy = TRAY_PIVOT_Y - 4;
      var steps = 25;

      for (var i = 0; i <= steps; i++) {
        var deg = -44 + (88 * i) / steps;
        var rad = ((deg - 90) * Math.PI) / 180;
        var px = Math.round(cx + Math.cos(rad) * arcR);
        var py = Math.round(cy + Math.sin(rad) * arcR);
        var absD = Math.abs(deg);

        var col = absD <= 14 ? '#00FF9D' : (absD <= SAFE_ANGLE_DEG ? '#FFE600' : '#FF3366');
        var isZoneBoundary = Math.abs(absD - SAFE_ANGLE_DEG) < 2.2 || absD < 1.5;
        var sz = isZoneBoundary ? 6 : 3;

        ctx.fillStyle = '#090A14';
        ctx.fillRect(px - Math.floor(sz / 2) - 1, py - Math.floor(sz / 2) - 1, sz + 2, sz + 2);
        ctx.fillStyle = col;
        ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
      }

      // Live angle marker diamond on the arc
      var curRad = ((clamp(angleDeg, -44, 44) - 90) * Math.PI) / 180;
      var mx = Math.round(cx + Math.cos(curRad) * (arcR - 10));
      var my = Math.round(cy + Math.sin(curRad) * (arcR - 10));
      var mCol = Math.abs(angleDeg) > SAFE_ANGLE_DEG ? '#FF3366' : '#FFFFFF';
      ctx.fillStyle = '#090A14';
      ctx.fillRect(mx - 5, my - 5, 10, 10);
      ctx.fillStyle = mCol;
      ctx.fillRect(mx - 3, my - 3, 6, 6);
    }

    function renderWaiterAndTray(ctx, tray) {
      if (!tray) return;

      var bounceY = Math.sin(tray.trayBounce * Math.PI) * -10;
      var pivotX = TRAY_PIVOT_X;
      var pivotY = TRAY_PIVOT_Y + bounceY;
      var rad = (tray.angle * Math.PI) / 180;
      var absAng = Math.abs(tray.angle);
      var danger = absAng > SAFE_ANGLE_DEG;

      // Pixel Waiter Arm & Tuxedo Cuff holding up the tray
      var handShiftX = Math.round(tray.slider * 10);
      ctx.save();
      // Tuxedo forearm pedestal
      ctx.fillStyle = '#090A14';
      ctx.fillRect(pivotX - 15 + handShiftX, pivotY + 26, 30, 74);
      ctx.fillStyle = '#1C223D';
      ctx.fillRect(pivotX - 12 + handShiftX, pivotY + 28, 24, 72);
      // White shirt cuff + cyan cufflink
      ctx.fillStyle = '#F4F6FF';
      ctx.fillRect(pivotX - 13 + handShiftX, pivotY + 22, 26, 12);
      ctx.fillStyle = '#C8D3F5';
      ctx.fillRect(pivotX - 13 + handShiftX, pivotY + 30, 26, 4);
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(pivotX + 5 + handShiftX, pivotY + 25, 4, 4);

      // Cute red pixel bowtie accent at bottom edge of sleeve
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(pivotX - 10 + handShiftX, pivotY + 72, 8, 8);
      ctx.fillRect(pivotX + 2 + handShiftX, pivotY + 72, 8, 8);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(pivotX - 2 + handShiftX, pivotY + 74, 4, 4);

      // White-gloved waiter hand supporting tray center
      ctx.fillStyle = '#090A14';
      ctx.fillRect(pivotX - 22, pivotY + 5, 44, 20);
      ctx.fillStyle = '#F4F6FF';
      ctx.fillRect(pivotX - 19, pivotY + 7, 38, 15);
      ctx.fillStyle = '#C8D3F5';
      ctx.fillRect(pivotX - 19, pivotY + 17, 38, 5);
      // Finger grooves
      ctx.fillStyle = '#8F9CC7';
      ctx.fillRect(pivotX - 10, pivotY + 8, 2, 8);
      ctx.fillRect(pivotX, pivotY + 8, 2, 8);
      ctx.fillRect(pivotX + 10, pivotY + 8, 2, 8);
      ctx.restore();

      // Draw rotated Tray + Standing Glasses
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(rad);

      // Tray metallic body
      var tw = TRAY_HALF_W * 2;
      var th = TRAY_H;
      // Dark outline
      ctx.fillStyle = '#090A14';
      ctx.fillRect(-TRAY_HALF_W - 4, -th * 0.5 - 4, tw + 8, th + 8);
      // Raised side bumpers
      ctx.fillStyle = '#9AA9DB';
      ctx.fillRect(-TRAY_HALF_W - 2, -th * 0.5 - 4, 6, th + 4);
      ctx.fillRect(TRAY_HALF_W - 4, -th * 0.5 - 4, 6, th + 4);
      // Silver platter body
      ctx.fillStyle = '#7382B0';
      ctx.fillRect(-TRAY_HALF_W, -th * 0.5, tw, th);
      // Bright top surface
      ctx.fillStyle = '#E6ECFF';
      ctx.fillRect(-TRAY_HALF_W + 2, -th * 0.5, tw - 4, 4);
      // Neon underglow strip (cyan -> yellow -> red on danger)
      var stripCol = danger ? '#FF3366' : (absAng > WARN_ANGLE_DEG ? '#FFE600' : '#00F0FF');
      ctx.fillStyle = stripCol;
      ctx.fillRect(-TRAY_HALF_W + 4, th * 0.5 - 3, tw - 8, 3);
      // Slot tick marks on tray top
      ctx.fillStyle = '#4B5785';
      for (var si = 0; si < GLASS_SLOTS.length; si++) {
        ctx.fillRect(GLASS_SLOTS[si] - 6, -th * 0.5 + 1, 12, 2);
      }

      // Draw standing glasses on tray
      for (var gi = 0; gi < tray.glasses.length; gi++) {
        var gl = tray.glasses[gi];
        if (gl.state !== 'standing') continue;
        var spec = DRINK_SPECS[gl.id % DRINK_SPECS.length];
        var nearEdge = Math.abs(gl.x) > 78;

        ctx.save();
        ctx.translate(gl.x, -th * 0.5);
        ctx.scale(gl.popScale, gl.popScale);
        ctx.rotate(gl.wobble);
        drawPixelDrinkGlass(ctx, spec, gl.slosh, nearEdge);
        ctx.restore();
      }

      ctx.restore();

      // Draw falling glasses in world space
      for (var fi = 0; fi < tray.glasses.length; fi++) {
        var fg = tray.glasses[fi];
        if (fg.state !== 'falling') continue;
        var fspec = DRINK_SPECS[fg.id % DRINK_SPECS.length];
        ctx.save();
        ctx.translate(fg.wx, fg.wy);
        ctx.rotate(fg.rot);
        drawPixelDrinkGlass(ctx, fspec, 0.5, false);
        ctx.restore();
      }

      // Respawn overlay inside salon when all 5 glasses dropped
      if (tray.respawnTimer > 0) {
        drawBox(ctx, 54, 212, 252, 68, '#19142E', '#FF9933', '#090A14');
        drawText(ctx, 'YEN\u0130 TEPS\u0130 GEL\u0130YOR!', 180, 234, 12, '#FFE600', 'center', '#090A14');
        var pct = 1 - clamp(tray.respawnTimer / RESPAWN_DURATION, 0, 1);
        ctx.fillStyle = '#090A14';
        ctx.fillRect(76, 250, 208, 16);
        ctx.fillStyle = '#2A224A';
        ctx.fillRect(78, 252, 204, 12);
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(78, 252, Math.round(204 * pct), 12);
        drawText(ctx, tray.respawnTimer.toFixed(1) + 's', 180, 258, 9.5, '#FFFFFF', 'center', '#090A14');
      }
    }

    function drawPixelDrinkGlass(ctx, spec, slosh, nearEdge) {
      // Origin is bottom-center of glass resting on tray surface
      var hw = GLASS_W * 0.5;
      var h = GLASS_H;

      // Striped straw sticking out top
      ctx.fillStyle = '#090A14';
      ctx.fillRect(1, -h - 10, 5, 13);
      ctx.fillStyle = spec.straw;
      ctx.fillRect(2, -h - 9, 3, 11);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(2, -h - 6, 3, 2);

      // Outer dark pixel border
      ctx.fillStyle = '#090A14';
      ctx.fillRect(-hw - 2, -h - 2, GLASS_W + 4, h + 3);
      // Rim flare
      ctx.fillRect(-hw - 3, -h - 2, GLASS_W + 6, 5);

      // Glass interior backdrop
      ctx.fillStyle = '#1B2347';
      ctx.fillRect(-hw, -h, GLASS_W, h - 1);

      // Neon liquid fill (height ~22px with slosh difference left/right)
      var sloshPx = clamp(Math.round(slosh * 6), -5, 5);
      var baseLiqH = 22;
      var leftH = clamp(baseLiqH - sloshPx, 10, h - 4);
      var rightH = clamp(baseLiqH + sloshPx, 10, h - 4);

      // Draw liquid in 4 crisp pixel columns to show smooth slosh
      var cols = 4;
      var colW = GLASS_W / cols;
      for (var c = 0; c < cols; c++) {
        var t = c / (cols - 1);
        var ch = Math.round(leftH + (rightH - leftH) * t);
        var cx = Math.round(-hw + c * colW);
        var cw = Math.ceil(colW);
        ctx.fillStyle = spec.fill;
        ctx.fillRect(cx, -ch - 2, cw, ch);
        // Darker bottom shadow
        ctx.fillStyle = spec.dark;
        ctx.fillRect(cx, -7, cw, 5);
        // Bright neon foam/surface highlight
        ctx.fillStyle = spec.bright;
        ctx.fillRect(cx, -ch - 2, cw, 3);
      }

      // Ice cubes floating inside liquid
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-5, -20, 4, 4);
      ctx.fillRect(2, -16, 4, 4);

      // Glass vertical specular shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(-hw + 2, -h + 2, 2, h - 6);

      // Glass base thick bottom
      ctx.fillStyle = '#C8D3F5';
      ctx.fillRect(-hw, -3, GLASS_W, 3);

      // Garnish pixel accent on rim
      if (spec.garnish === 'lemon') {
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(-hw - 3, -h - 3, 6, 6);
        ctx.fillStyle = '#FFF9A6';
        ctx.fillRect(-hw - 2, -h - 2, 3, 3);
      } else if (spec.garnish === 'leaf') {
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(-hw - 2, -h - 4, 5, 4);
      } else if (spec.garnish === 'berry') {
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(-hw - 2, -h - 4, 5, 5);
      }

      // Danger blinking "!" above glass when sliding close to edge
      if (nearEdge && Math.floor(animTime * 14) % 2 === 0) {
        drawText(ctx, '!', 0, -h - 16, 13, '#FF3366', 'center', '#090A14');
      }
    }

    function renderVfx(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(SALON_X, SALON_Y, SALON_W, SALON_H);
      ctx.clip();

      for (var i = 0; i < shards.length; i++) {
        var s = shards[i];
        var alpha = clamp(s.life / s.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#090A14';
        ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, s.size + 2, s.size + 2);
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      }
      ctx.globalAlpha = 1;

      for (var k = 0; k < floatMsgs.length; k++) {
        var fm = floatMsgs[k];
        ctx.globalAlpha = clamp(fm.life / fm.maxLife, 0, 1);
        drawText(ctx, fm.text, fm.x, fm.y, 15, fm.color, 'center', '#090A14');
      }
      ctx.restore();
    }

    function renderTiltSlider(ctx, tray) {
      var u = tray ? tray.slider : 0;
      var active = pointer.active;
      var borderCol = active ? '#FFE600' : '#00F0FF';

      drawBox(ctx, SLIDER_BOX_X, SLIDER_BOX_Y, SLIDER_BOX_W, SLIDER_BOX_H, '#14172E', borderCol, '#080914');

      // Top instruction row (y: 438 -> 16px from top border 422)
      drawText(ctx, '\u25c0 SOL E\u011e', 62, 438, 9.5, u < -0.1 ? '#FFE600' : '#8E99C7', 'center', '#090A14');
      drawText(ctx, 'E\u011e\u0130M S\u00dcRG\u00dcS\u00dc', 180, 438, 10, '#F4F6FF', 'center', '#090A14');
      drawText(ctx, 'SA\u011e E\u011e \u25b6', 298, 438, 9.5, u > 0.1 ? '#FFE600' : '#8E99C7', 'center', '#090A14');

      // Slider rail track (y: 468)
      var trackW = SLIDER_TRACK_R - SLIDER_TRACK_L;
      var centerX = Math.round((SLIDER_TRACK_L + SLIDER_TRACK_R) * 0.5);
      var knobX = Math.round(SLIDER_TRACK_L + ((u + 1) * 0.5) * trackW);

      // Rail outer shadow & track groove
      ctx.fillStyle = '#090A14';
      ctx.fillRect(SLIDER_TRACK_L - 4, SLIDER_TRACK_Y - 10, trackW + 8, 20);
      ctx.fillStyle = '#20264A';
      ctx.fillRect(SLIDER_TRACK_L, SLIDER_TRACK_Y - 7, trackW, 14);

      // Tick notches along track
      for (var ti = -4; ti <= 4; ti++) {
        var tx = Math.round(centerX + (ti / 4) * (trackW * 0.5));
        ctx.fillStyle = ti === 0 ? '#00FF9D' : '#3C467A';
        ctx.fillRect(tx - 1, SLIDER_TRACK_Y - 13, 3, ti === 0 ? 26 : 5);
        if (ti !== 0) {
          ctx.fillRect(tx - 1, SLIDER_TRACK_Y + 8, 3, 5);
        }
      }

      // Active power fill from center to knob
      var fillL = Math.min(centerX, knobX);
      var fillW = Math.abs(knobX - centerX);
      if (fillW > 2) {
        var powerCol = Math.abs(u) > 0.72 ? '#FFE600' : '#00F0FF';
        ctx.fillStyle = powerCol;
        ctx.fillRect(fillL, SLIDER_TRACK_Y - 5, fillW, 10);
      }

      // Tactile 32-bit pixel Slider Knob (46x34 visual, huge hit box)
      var kw = 46;
      var kh = 34;
      var kx = knobX - Math.floor(kw * 0.5);
      var ky = SLIDER_TRACK_Y - Math.floor(kh * 0.5);

      ctx.fillStyle = '#070812';
      ctx.fillRect(kx + 2, ky + 4, kw, kh);
      ctx.fillStyle = active ? '#FFE600' : '#F4F6FF';
      ctx.fillRect(kx, ky, kw, kh);
      ctx.fillStyle = active ? '#FF9933' : '#00F0FF';
      ctx.fillRect(kx + 3, ky + 3, kw - 6, kh - 6);
      ctx.fillStyle = '#1B2142';
      ctx.fillRect(kx + 6, ky + 6, kw - 12, kh - 12);

      // Grip stripes on knob
      ctx.fillStyle = active ? '#FFE600' : '#F4F6FF';
      ctx.fillRect(knobX - 8, SLIDER_TRACK_Y - 6, 3, 12);
      ctx.fillRect(knobX - 1, SLIDER_TRACK_Y - 6, 3, 12);
      ctx.fillRect(knobX + 6, SLIDER_TRACK_Y - 6, 3, 12);
    }

    function renderScoreboard(ctx) {
      // Find current leading score for crown badge
      var maxScore = -999999;
      for (var mi = 0; mi < players.length; mi++) {
        var sc = Number(players[mi].score || 0);
        if (sc > maxScore) maxScore = sc;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP_X;
        var p = players[i];

        if (!p) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#101222', '#222847', '#070812');
          drawText(ctx, 'BO\u015e', cx + CARD_W * 0.5, CARD_Y + CARD_H * 0.5, 10, '#444E7A', 'center', '#090A14');
          continue;
        }

        var tr = trayById[p.id];
        var isLocal = p.id === localId;
        var pCol = p.color || SEAT_FALLBACK_COLORS[i % SEAT_FALLBACK_COLORS.length];
        var inDanger = tr && (Math.abs(tr.angle) > SAFE_ANGLE_DEG || tr.respawnTimer > 0);
        var cardBorder = inDanger ? '#FF3366' : (isLocal ? '#FFE600' : pCol);
        var cardFill = isLocal ? '#1D2244' : '#14172E';

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, cardFill, cardBorder, '#070812');

        var centerX = cx + CARD_W * 0.5;
        var scoreVal = Math.round(Number(p.score || 0));
        var isLeader = scoreVal > 0 && scoreVal === maxScore;

        // Player name truncated to 7 chars (y: 527 -> 13px from top border 514)
        var shortName = String(p.name || 'Oyuncu').slice(0, 7);
        drawText(ctx, shortName, centerX, CARD_Y + 13, 9, isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090A14');

        // Leader mini pixel crown in top-right corner of card
        if (isLeader) {
          var crX = cx + CARD_W - 14;
          var crY = CARD_Y + 4;
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(crX, crY + 3, 9, 4);
          ctx.fillRect(crX, crY + 1, 2, 2);
          ctx.fillRect(crX + 3, crY, 3, 3);
          ctx.fillRect(crX + 7, crY + 1, 2, 2);
        }

        // Player avatar via api.drawAvatar using p.avatarId
        var avSize = 22;
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, Math.round(centerX - avSize * 0.5), CARD_Y + 23, avSize);
        }

        // Live mini-tray tilt gauge + 5 glass pips (y: 571)
        var miniY = CARD_Y + 57;
        var miniAngle = tr ? clamp(tr.angle, -38, 38) : 0;
        ctx.save();
        ctx.translate(centerX, miniY);
        ctx.rotate((miniAngle * Math.PI) / 180);
        ctx.fillStyle = '#090A14';
        ctx.fillRect(-26, -2, 52, 5);
        ctx.fillStyle = inDanger ? '#FF3366' : '#00F0FF';
        ctx.fillRect(-25, -1, 50, 3);

        // 5 mini glass pips sitting on the mini-tray
        for (var gi = 0; gi < 5; gi++) {
          var standing = tr && tr.glasses[gi] && tr.glasses[gi].state === 'standing';
          var gx = -20 + gi * 10;
          ctx.fillStyle = standing ? DRINK_SPECS[gi].fill : '#252B4D';
          ctx.fillRect(gx - 2, -7, 5, 6);
        }
        ctx.restore();

        // Live Score (y: 594)
        var scCol = tr && tr.scoreFlash > 0
          ? (tr.lastDelta < 0 ? '#FF3366' : '#00FF9D')
          : (isLeader ? '#FFE600' : '#F4F6FF');
        drawText(ctx, String(scoreVal), centerX, CARD_Y + 80, 15, scCol, 'center', '#090A14');

        // Bottom status line (y: 612 -> 14px from bottom border 626)
        var stTxt = '';
        var stCol = '#00FF9D';
        if (tr && tr.respawnTimer > 0) {
          stTxt = 'YEN\u0130:' + tr.respawnTimer.toFixed(1) + 's';
          stCol = '#FF9933';
        } else if (tr && Math.abs(tr.angle) > SAFE_ANGLE_DEG) {
          stTxt = 'TEHL\u0130KE!';
          stCol = '#FF3366';
        } else {
          var scnt = tr ? tr.standingCount : 5;
          stTxt = scnt + '/5 BARDAK';
          stCol = scnt === 5 ? '#00FF9D' : (scnt >= 3 ? '#FFE600' : '#FF9933');
        }
        drawText(ctx, stTxt, centerX, CARD_Y + 98, 8.5, stCol, 'center', '#090A14');
      }
    }

    return {
      start: function () {
        started = true;
        elapsed = 0;
        currentWind = 0;
        targetWind = 0;
        telegraphTimer = 0;
        publicSyncTimer = 0;
        actionSendTimer = 0;
        keyHoldTimer = 0;
        for (var i = 0; i < trays.length; i++) {
          trays[i].angle = 0;
          trays[i].angVel = 0;
          trays[i].slider = 0;
          trays[i].glasses = createFreshGlasses();
          trays[i].standingCount = 5;
          trays[i].respawnTimer = 0;
          trays[i].scoreTickTimer = 0;
          trays[i].streakTicks = 0;
          trays[i].history = [];
        }
      },

      update: function (dt, timeLeft) {
        var stepDt = Math.min(0.05, Math.max(0.001, Number(dt) || 0.016));
        animTime += stepDt;
        if (!started) return;

        elapsed += stepDt;
        if (keyHoldTimer > 0) {
          keyHoldTimer = Math.max(0, keyHoldTimer - stepDt);
        }

        // Gently return local player slider toward center when released & no keyboard input
        var localTray = getLocalTray();
        if (localTray && !pointer.active && keyHoldTimer <= 0) {
          localTray.slider *= Math.exp(-5.5 * stepDt);
          if (Math.abs(localTray.slider) < 0.015) localTray.slider = 0;
        }

        updateWind(stepDt);

        if (isHost) {
          for (var i = 0; i < trays.length; i++) {
            var tr = trays[i];
            if (tr.isBot) {
              updateBotControl(tr, stepDt);
            } else if (!tr.isLocal) {
              // Smooth remote human slider updates
              tr.slider += (tr.remoteSlider - tr.slider) * Math.min(1, stepDt * 18);
            }
            stepTrayPhysics(tr, stepDt, true);
          }

          publicSyncTimer += stepDt;
          if (publicSyncTimer >= 0.08) {
            publicSyncTimer = 0;
            broadcastState();
          }
        } else {
          // Non-host client: responsive local prediction + remote sync
          for (var j = 0; j < trays.length; j++) {
            var ct = trays[j];
            if (ct.isLocal) {
              stepTrayPhysics(ct, stepDt, false);
            } else {
              if (ct.scoreFlash > 0) ct.scoreFlash = Math.max(0, ct.scoreFlash - stepDt);
              updateFallingGlasses(ct, stepDt);
            }
          }
          actionSendTimer += stepDt;
          if (actionSendTimer >= 0.055) {
            actionSendTimer = 0;
            sendSliderActionIfNeeded(false);
          }
        }

        updateVfx(stepDt);

        if (typeof timeLeft === 'number' && timeLeft <= 0) {
          if (isHost) broadcastState();
        }
      },

      render: function (ctx) {
        if (!ctx) return;
        if (!started) {
          animTime += 0.016;
        }

        // Base dark canvas
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        var localTray = getLocalTray();

        renderTopBanner(ctx);
        renderSalonBackdrop(ctx);

        ctx.save();
        ctx.beginPath();
        ctx.rect(SALON_X, SALON_Y, SALON_W, SALON_H);
        ctx.clip();
        renderBalanceArc(ctx, localTray ? localTray.angle : 0);
        renderWaiterAndTray(ctx, localTray);
        ctx.restore();

        renderVfx(ctx);
        renderTiltSlider(ctx, localTray);
        renderScoreboard(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (!started) return;
        if (playerId && playerId !== localId) return;
        var localTray = getLocalTray();
        if (!localTray) return;

        // Touching slider panel snaps immediately; touching salon above drags smoothly relative
        if (y >= 404 && y <= 512) {
          pointer.active = true;
          pointer.mode = 'slider';
          pointer.startX = x;
          localTray.slider = mapXToSlider(x);
          if (api.sfx && api.sfx.tap) api.sfx.tap();
          sendSliderActionIfNeeded(true);
        } else if (y >= PLAY_Y && y < 404) {
          pointer.active = true;
          pointer.mode = 'relative';
          pointer.startX = x;
          pointer.startSlider = localTray.slider;
        }
      },

      onPointerMove: function (x, y, playerId) {
        if (!started || !pointer.active) return;
        if (playerId && playerId !== localId) return;
        var localTray = getLocalTray();
        if (!localTray) return;

        if (pointer.mode === 'slider') {
          localTray.slider = mapXToSlider(x);
        } else {
          var dx = x - pointer.startX;
          localTray.slider = clamp(pointer.startSlider + dx / 110, -1, 1);
          if (Math.abs(localTray.slider) < 0.03) localTray.slider = 0;
        }
      },

      onPointerUp: function (x, y, playerId) {
        if (playerId && playerId !== localId) return;
        if (!pointer.active) return;
        pointer.active = false;
        sendSliderActionIfNeeded(true);
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !started || !action) return;
        if (action.type === 'slider') {
          var tr = trayById[playerId];
          if (!tr || tr.isBot) return;
          tr.remoteSlider = clamp(Number(action.v) || 0, -1, 1);
        }
      },

      onPrivateData: function () {
        // No hidden private roles in Tepsi Dengesi
      },

      onPublicData: function (payload) {
        if (isHost || !payload) return;
        if (typeof payload.e === 'number') {
          elapsed = payload.e;
        }
        if (typeof payload.w === 'number') {
          currentWind = payload.w;
        }
        if (Array.isArray(payload.p)) {
          for (var i = 0; i < payload.p.length; i++) {
            var row = payload.p[i];
            var tr = trayById[row[0]];
            if (!tr) continue;

            var hostAngle = Number(row[1]) || 0;
            var hostVel = Number(row[2]) || 0;
            var gMask = Number(row[3]) || 0;
            var hostRespawn = Number(row[4]) || 0;
            var hostScore = Number(row[5]);

            if (tr.isLocal) {
              // Gentle reconciliation for local player's predicted tray
              var err = Math.abs(hostAngle - tr.angle);
              var alpha = err > 10 ? 0.85 : 0.35;
              tr.angle += (hostAngle - tr.angle) * alpha;
              tr.angVel += (hostVel - tr.angVel) * alpha;
            } else {
              tr.angle = hostAngle;
              tr.angVel = hostVel;
            }

            // Reconcile glass standing bitmask
            var prevCount = tr.standingCount;
            var stand = 0;
            for (var gi = 0; gi < 5; gi++) {
              var shouldStand = Boolean(gMask & (1 << gi));
              var gl = tr.glasses[gi];
              if (shouldStand) {
                if (gl.state !== 'standing') {
                  gl.state = 'standing';
                  gl.x = gl.slotX;
                  gl.vx = 0;
                  gl.popScale = 0.35;
                }
                stand++;
              } else if (gl.state === 'standing') {
                gl.state = 'falling';
                var rad = (tr.angle * Math.PI) / 180;
                gl.wx = TRAY_PIVOT_X + gl.x * Math.cos(rad);
                gl.wy = TRAY_PIVOT_Y + gl.x * Math.sin(rad) - 22;
                gl.wvx = (gl.x >= 0 ? 1 : -1) * 60;
                gl.wvy = -20;
                gl.rot = rad;
                gl.vrot = (gl.x >= 0 ? 1 : -1) * 5;
              }
            }
            tr.standingCount = stand;
            if (tr.isLocal && stand < prevCount) {
              if (api.sfx && api.sfx.bad) api.sfx.bad();
              if (api.shake) api.shake(6);
            }
            tr.respawnTimer = hostRespawn;

            if (!isNaN(hostScore) && tr.player && api.setScore) {
              var oldSc = Number(tr.player.score || 0);
              if (hostScore !== oldSc) {
                tr.lastDelta = hostScore - oldSc;
                tr.scoreFlash = 0.4;
                api.setScore(tr.id, hostScore);
              }
            }
          }
        }
      },

      onKeyDown: function (key) {
        if (!started || !key) return;
        var localTray = getLocalTray();
        if (!localTray) return;
        var k = String(key).toLowerCase();

        if (k === 'arrowleft' || k === 'a') {
          localTray.slider = clamp(localTray.slider - 0.24, -1, 1);
          keyHoldTimer = 0.42;
          sendSliderActionIfNeeded(true);
        } else if (k === 'arrowright' || k === 'd') {
          localTray.slider = clamp(localTray.slider + 0.24, -1, 1);
          keyHoldTimer = 0.42;
          sendSliderActionIfNeeded(true);
        } else if (k === ' ' || k === 'arrowdown' || k === 's') {
          localTray.slider = 0;
          keyHoldTimer = 0.2;
          sendSliderActionIfNeeded(true);
        }
      },

      destroy: function () {
        pointer.active = false;
        shards = [];
        splashes = [];
        floatMsgs = [];
        trays = [];
        trayById = {};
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
