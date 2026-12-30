/* Lemon Interactive - Social Box
 * Mini Game 47: Rüzgâr Yelkeni (Fizik - Takımada & Rüzgâr Yelken Yarışı)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'ruzgar-yelkeni';
  var GAME_NUMBER = '47';
  var GAME_TITLE = 'R\u00fczg\u00e2r Yelkeni';
  var GAME_GENRE = 'Fizik';
  var GAME_CATEGORY = 'Fizik';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = 'Yelken a\u00e7\u0131s\u0131n\u0131 s\u00fcr\u00fckleyip r\u00fczg\u00e2r\u0131 yakala, \u015famand\u0131ralar\u0131 ilk d\u00f6n!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Strict layout bounds inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var SEA_X = 10;
  var SEA_Y = 74;
  var SEA_W = 340;
  var SEA_H = 356;

  var WATER_L = 14;
  var WATER_T = 78;
  var WATER_W = 332;
  var WATER_H = 348;
  var WATER_R = WATER_L + WATER_W;
  var WATER_B = WATER_T + WATER_H;

  var BOAT_MIN_X = 28;
  var BOAT_MAX_X = 332;
  var BOAT_MIN_Y = 94;
  var BOAT_MAX_Y = 410;

  // Wide YELKEN AÇISI slider control panel (y: 436..508, h: 72 >= 44px touch target)
  var SLIDER_BOX_X = 10;
  var SLIDER_BOX_Y = 436;
  var SLIDER_BOX_W = 340;
  var SLIDER_BOX_H = 72;

  var TRACK_X = 24;
  var TRACK_Y = 466;
  var TRACK_W = 312;
  var TRACK_H = 26;
  var TRACK_CY = TRACK_Y + TRACK_H / 2;

  // Bottom 4-player live scoreboard cards (y: 514..626, w: 82, h: 112, x: 10 + i*86)
  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_START_X = 10;
  var CARD_STEP_X = 86;

  // Gameplay constants
  var BUOY_SCORE = 22;
  var LEADER_BONUS = 8;
  var WHIRLPOOL_PENALTY = 8;

  var BUOY_CAPTURE_R = 29;
  var WHIRLPOOL_CORE_R = 19;
  var WHIRLPOOL_PULL_R = 45;
  var WHIRLPOOL_COOLDOWN = 2.2;
  var WHIRLPOOL_SPIN_DUR = 0.65;

  var OPT_ZONE_HALF = 0.19;
  var GOOD_ZONE_HALF = 0.44;
  var MAX_TRIM = 1.0;

  var WIND_SHIFT_MIN = 6.0;
  var WIND_SHIFT_MAX = 8.0;
  var WIND_WARN_TIME = 1.35;

  var SEAT_COLORS = ['#00F0FF', '#FFE600', '#FF3366', '#00FF9D'];
  var SEAT_DARKS = ['#0A5B73', '#7A6800', '#7D1230', '#0A6642'];

  // 4 Lighthouse Buoys arranged in a vibrant archipelago regatta circuit
  var BUOYS = [
    { id: 0, x: 76, y: 134, label: 'KUZEYBATI', shortLabel: 'F1', accent: '#00F0FF' },
    { id: 1, x: 284, y: 140, label: 'KUZEYDO\u011eU', shortLabel: 'F2', accent: '#FFE600' },
    { id: 2, x: 278, y: 372, label: 'G\u00dcNEYDO\u011eU', shortLabel: 'F3', accent: '#FF3366' },
    { id: 3, x: 82, y: 366, label: 'G\u00dcNEYBATI', shortLabel: 'F4', accent: '#00FF9D' }
  ];

  // 2 Swirling Whirlpools orbiting gently near the upper & lower racing lanes
  var WHIRLPOOL_DEFS = [
    { baseX: 180, baseY: 168, ampX: 16, ampY: 10, freqX: 0.46, freqY: 0.62, phase: 0.3, dir: 1 },
    { baseX: 180, baseY: 336, ampX: 16, ampY: 10, freqX: 0.42, freqY: 0.58, phase: 3.1, dir: -1 }
  ];

  // Scenic pixel archipelago corner islets (strictly tucked outside racing lanes)
  var CORNER_ISLETS = [
    { cx: 30, cy: 92, rx: 22, ry: 16, palmX: 25, palmY: 88, rockX: 43, rockY: 96 },
    { cx: 330, cy: 92, rx: 22, ry: 16, palmX: 334, palmY: 88, rockX: 317, rockY: 98 },
    { cx: 330, cy: 412, rx: 22, ry: 16, palmX: 334, palmY: 408, rockX: 316, rockY: 414 },
    { cx: 30, cy: 412, rx: 22, ry: 16, palmX: 26, palmY: 408, rockX: 44, rockY: 415 }
  ];

  // Compass direction names (0 rad = East, PI/2 = South, PI = West, -PI/2 = North)
  var WIND_DIRS = [
    { name: 'DO\u011eU', short: 'D' },
    { name: 'G.DO\u011eU', short: 'GD' },
    { name: 'G\u00dcNEY', short: 'G' },
    { name: 'G.BATI', short: 'GB' },
    { name: 'BATI', short: 'B' },
    { name: 'K.BATI', short: 'KB' },
    { name: 'KUZEY', short: 'K' },
    { name: 'K.DO\u011eU', short: 'KD' }
  ];

  // ------------------------------------------------------------------
  // HELPERS & SAFE FALLBACKS
  // ------------------------------------------------------------------
  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
  }

  function getPA() {
    return (typeof window !== 'undefined' && window.PixelArt) ? window.PixelArt : null;
  }

  function pxFillCircle(ctx, cx, cy, r, fillCol, outlineCol, rimCol) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(1, Math.round(r));
    if (PA && typeof PA.fillPixelCircle === 'function') {
      PA.fillPixelCircle(ctx, rx, ry, rr, fillCol, outlineCol, rimCol);
      return;
    }
    var s = 2;
    var gr = Math.max(1, Math.round(rr / s));
    var r2 = gr * gr + Math.floor(gr * 0.4);
    var gx = Math.round(rx / s);
    var gy = Math.round(ry / s);
    if (outlineCol) {
      ctx.fillStyle = outlineCol;
      for (var oy = -gr; oy <= gr; oy++) {
        var omx = Math.floor(Math.sqrt(Math.max(0, r2 - oy * oy)));
        ctx.fillRect((gx - omx) * s, (gy + oy) * s, (omx * 2 + 1) * s, s);
      }
      gr = Math.max(1, gr - 1);
      r2 = gr * gr + Math.floor(gr * 0.35);
    }
    ctx.fillStyle = fillCol || '#1B1936';
    for (var dy = -gr; dy <= gr; dy++) {
      var mx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      ctx.fillRect((gx - mx) * s, (gy + dy) * s, (mx * 2 + 1) * s, s);
    }
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thick) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(1, Math.round(r));
    var t = Math.max(2, Math.round(thick || 2));
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, rx, ry, rr, col, t);
      return;
    }
    var s = 2;
    var steps = Math.max(16, Math.round((Math.PI * 2 * rr) / s));
    var half = Math.floor(t / 2);
    ctx.fillStyle = col || '#00F0FF';
    for (var i = 0; i < steps; i++) {
      var a = (Math.PI * 2 * i) / steps;
      var pxX = Math.round((rx + Math.cos(a) * rr) / s) * s;
      var pxY = Math.round((ry + Math.sin(a) * rr) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxArc(ctx, cx, cy, r, startAng, endAng, col, thick) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(1, Math.round(r));
    var t = Math.max(2, Math.round(thick || 2));
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, rx, ry, rr, startAng, endAng, col, t);
      return;
    }
    var s = 2;
    var steps = Math.max(6, Math.ceil((Math.abs(endAng - startAng) * rr) / s));
    var half = Math.floor(t / 2);
    ctx.fillStyle = col || '#00F0FF';
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((rx + Math.cos(a) * rr) / s) * s;
      var pxY = Math.round((ry + Math.sin(a) * rr) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxLine(ctx, x0, y0, x1, y1, col, thick) {
    var PA = getPA();
    var rx0 = Math.round(x0);
    var ry0 = Math.round(y0);
    var rx1 = Math.round(x1);
    var ry1 = Math.round(y1);
    var t = Math.max(2, Math.round(thick || 2));
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, rx0, ry0, rx1, ry1, col, t);
      return;
    }
    var s = 2;
    var dx = rx1 - rx0;
    var dy = ry1 - ry0;
    var steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / s));
    var half = Math.floor(t / 2);
    ctx.fillStyle = col || '#E8F9FF';
    for (var i = 0; i <= steps; i++) {
      var f = i / steps;
      var pxX = Math.round((rx0 + dx * f) / s) * s;
      var pxY = Math.round((ry0 + dy * f) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    var PA = getPA();
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, Math.round(cx), Math.round(cy), Math.round(rx), Math.round(ry));
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(2, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var PA = getPA();
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow);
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
    ctx.fillStyle = fill || '#121830';
    ctx.fillRect(rx + 3, ry + 3, Math.max(0, rw - 6), Math.max(0, rh - 6));
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 12) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 2, Math.round(y) + 2);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function normalizeAngle(a) {
    var pi2 = Math.PI * 2;
    a = ((a + Math.PI) % pi2 + pi2) % pi2 - Math.PI;
    return a;
  }

  function lerpAngle(a, b, t) {
    return normalizeAngle(a + normalizeAngle(b - a) * t);
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 47474747;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getWindDirInfo(angle) {
    var norm = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    var idx = Math.round(norm / (Math.PI / 4)) % 8;
    return WIND_DIRS[idx] || WIND_DIRS[0];
  }

  // Smooth, continuous optimal sail trim in [-0.82 .. +0.82] from wind vector & boat heading
  function computeOptimalTrim(windAngle, boatHeading) {
    var rel = normalizeAngle(windAngle - boatHeading);
    var opt = 0.72 * Math.sin(rel) + 0.16 * Math.sin(2 * rel);
    return clamp(opt, -0.82, 0.82);
  }

  function evaluateTrimQuality(sailTrim, optTrim) {
    var diff = Math.abs(sailTrim - optTrim);
    if (diff <= OPT_ZONE_HALF) {
      var coreRatio = 1 - diff / OPT_ZONE_HALF;
      return {
        zone: 'optimal',
        diff: diff,
        efficiency: 0.90 + 0.10 * coreRatio
      };
    }
    if (diff <= GOOD_ZONE_HALF) {
      var t = (diff - OPT_ZONE_HALF) / (GOOD_ZONE_HALF - OPT_ZONE_HALF);
      return {
        zone: 'good',
        diff: diff,
        efficiency: 0.84 - 0.36 * t
      };
    }
    var badT = clamp((diff - GOOD_ZONE_HALF) / 0.85, 0, 1);
    return {
      zone: 'bad',
      diff: diff,
      efficiency: 0.42 - 0.24 * badT
    };
  }

  // ------------------------------------------------------------------
  // GAME FACTORY
  // ------------------------------------------------------------------
  function createGame(api) {
    var rng = (api && typeof api.rng === 'function') ? api.rng : createSeededRng((api && api.seed) || 472026);
    var totalDuration = (api && Number(api.duration)) || GAME_DURATION;
    var rawPlayers = (api && Array.isArray(api.players) && api.players.length) ? api.players : [];

    // Ensure clean 4-seat representation even if previewed standalone
    var players = [];
    for (var i = 0; i < rawPlayers.length && i < 4; i++) {
      var rp = rawPlayers[i];
      var slot = typeof rp.slot === 'number' ? rp.slot : i;
      var diffStr = String(rp.difficulty || rp.botDifficulty || 'normal').toLowerCase();
      if (diffStr !== 'easy' && diffStr !== 'hard') diffStr = 'normal';
      players.push({
        id: rp.id,
        slot: slot,
        index: i,
        name: String(rp.name || ('P' + (i + 1))),
        avatarId: typeof rp.avatarId === 'number' ? rp.avatarId : (i % 8),
        color: rp.color || SEAT_COLORS[i % 4],
        darkColor: SEAT_DARKS[i % 4],
        isBot: Boolean(rp.isBot),
        isLocal: Boolean(rp.isLocal) || (api && rp.id === api.localPlayerId),
        difficulty: diffStr,
        score: Number(rp.score) || 0
      });
    }

    if (players.length === 0) {
      for (var fb = 0; fb < 4; fb++) {
        players.push({
          id: 'p' + fb,
          slot: fb,
          index: fb,
          name: fb === 0 ? 'KAPTAN' : ('BOT ' + fb),
          avatarId: fb,
          color: SEAT_COLORS[fb],
          darkColor: SEAT_DARKS[fb],
          isBot: fb > 0,
          isLocal: fb === 0,
          difficulty: fb === 1 ? 'easy' : (fb === 2 ? 'normal' : 'hard'),
          score: 0
        });
      }
    }

    function findPlayer(pid) {
      for (var k = 0; k < players.length; k++) {
        if (players[k].id === pid) return players[k];
      }
      return null;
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

    // ------------------------------------------------------------------
    // GAME STATE
    // ------------------------------------------------------------------
    var started = false;
    var destroyed = false;
    var finished = false;
    var animTime = 0;
    var timeLeft = totalDuration;

    // Wind system
    var initialWind = (Math.floor(rng() * 8) * Math.PI) / 4 + 0.35;
    var windAngle = normalizeAngle(initialWind);
    var targetWindAngle = windAngle;
    var nextWindAngle = normalizeAngle(windAngle + (rng() < 0.5 ? 1 : -1) * (1.25 + rng() * 1.1));
    var windShiftDuration = WIND_SHIFT_MIN + rng() * (WIND_SHIFT_MAX - WIND_SHIFT_MIN);
    var windShiftTimer = windShiftDuration;
    var windShiftBanner = 0;
    var windGustPulse = 0;

    // Track first finisher per buoy step (step -> playerId)
    var buoyStepFirstClaim = {};
    var buoyPulses = [];
    var particles = [];
    var windStreaks = [];

    // Whirlpools live state
    var whirlpools = [];
    for (var wi = 0; wi < WHIRLPOOL_DEFS.length; wi++) {
      var wd = WHIRLPOOL_DEFS[wi];
      whirlpools.push({
        id: wi,
        x: wd.baseX,
        y: wd.baseY,
        rot: wd.phase,
        dir: wd.dir,
        alert: 0,
        hitFlash: 0
      });
    }

    // Create 26 crisp white wind streaks across the sea
    for (var si = 0; si < 26; si++) {
      windStreaks.push({
        x: WATER_L + rng() * WATER_W,
        y: WATER_T + rng() * WATER_H,
        len: 14 + rng() * 20,
        speed: 55 + rng() * 45,
        alpha: 0.25 + rng() * 0.45,
        phase: rng() * Math.PI * 2
      });
    }

    // Boat entities (one per player)
    var boats = [];
    var startOffsets = [
      { x: 56, y: 248 },
      { x: 76, y: 274 },
      { x: 96, y: 252 },
      { x: 112, y: 278 }
    ];

    function buildBoats() {
      boats = [];
      for (var bi = 0; bi < players.length; bi++) {
        var pl = players[bi];
        var st = startOffsets[bi % startOffsets.length];
        var startHeading = Math.atan2(BUOYS[0].y - st.y, BUOYS[0].x - st.x);
        var startOpt = computeOptimalTrim(windAngle, startHeading);
        boats.push({
          playerId: pl.id,
          playerIndex: bi,
          x: st.x,
          y: st.y,
          vx: 0,
          vy: 0,
          heading: startHeading,
          speed: 38,
          sailTrim: pl.isBot ? startOpt : clamp(startOpt + (bi === 0 ? 0.14 : -0.14), -0.9, 0.9),
          targetSailTrim: pl.isBot ? startOpt : clamp(startOpt + (bi === 0 ? 0.14 : -0.14), -0.9, 0.9),
          steerBias: 0,
          buoyStep: 0,
          buoysPassed: 0,
          whirlpoolHits: 0,
          optimalHold: 0,
          boostEnergy: 0,
          boostActive: false,
          trimZone: 'good',
          spinTimer: 0,
          spinAngle: 0,
          whirlpoolCooldown: 0,
          cardFlash: 0,
          cardFlashColor: '#00FF9D',
          wakeTimer: 0,
          wake: [],
          // Bot brain state
          botErr: 0,
          botErrTarget: 0,
          botErrTimer: 0.4 + rng() * 0.6,
          botReactTimer: 0,
          botMemorizedWind: windAngle
        });
      }
    }
    buildBoats();

    function getBoatByPlayerId(pid) {
      for (var k = 0; k < boats.length; k++) {
        if (boats[k].playerId === pid) return boats[k];
      }
      return null;
    }

    function getLocalBoat() {
      var lp = getLocalPlayer();
      return lp ? getBoatByPlayerId(lp.id) : (boats[0] || null);
    }

    // Input state
    var pointer = {
      active: false,
      mode: null, // 'slider' or 'sea'
      lastX: 0,
      lastY: 0
    };
    var keysDown = {
      left: false,
      right: false,
      up: false,
      down: false
    };

    // Network sync state
    var netSendTimer = 0;
    var netBroadcastTimer = 0;
    var pendingEvents = [];

    function sendLocalTrim(force) {
      if (!api || api.isHost || typeof api.sendAction !== 'function') return;
      if (!force && netSendTimer > 0) return;
      var lb = getLocalBoat();
      if (!lb) return;
      netSendTimer = 0.05;
      api.sendAction({
        type: 'trim',
        trim: Math.round(lb.targetSailTrim * 1000) / 1000,
        steer: Math.round(lb.steerBias * 100) / 100
      });
    }

    // ------------------------------------------------------------------
    // PARTICLES & EFFECTS
    // ------------------------------------------------------------------
    function spawnParticles(x, y, color, count, speed, life) {
      for (var n = 0; n < count; n++) {
        var ang = rng() * Math.PI * 2;
        var sp = (0.35 + rng() * 0.85) * speed;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          color: color,
          size: rng() < 0.45 ? 4 : 3,
          life: (0.55 + rng() * 0.45) * life,
          maxLife: life
        });
      }
      if (particles.length > 140) {
        particles.splice(0, particles.length - 140);
      }
    }

    function pushBuoyPulse(x, y, color) {
      buoyPulses.push({ x: x, y: y, r: 14, maxR: 54, alpha: 1.0, color: color });
    }

    function playEventEffects(ev) {
      if (!ev) return;
      var pl = findPlayer(ev.pid);
      var bt = getBoatByPlayerId(ev.pid);
      if (ev.type === 'buoy') {
        var col = ev.leader ? '#FFE600' : (pl ? pl.color : '#00FF9D');
        pushBuoyPulse(ev.x, ev.y, col);
        spawnParticles(ev.x, ev.y, col, ev.leader ? 16 : 10, 95, 0.55);
        if (bt) {
          bt.cardFlash = 0.65;
          bt.cardFlashColor = col;
        }
        var isLocal = pl && pl.isLocal;
        if (api && typeof api.burst === 'function') {
          api.burst(ev.x, ev.y, col, ev.leader ? 16 : 10);
        }
        if (api && typeof api.popup === 'function') {
          var lbl = ev.leader ? ('+' + (BUOY_SCORE + LEADER_BONUS) + ' L\u0130DER!') : ('+' + BUOY_SCORE + ' \u015eAMANDIRA!');
          api.popup(ev.x, ev.y - 16, lbl, col);
        }
        if (api && api.sfx) {
          if (ev.leader && typeof api.sfx.combo === 'function') {
            api.sfx.combo(4);
          } else if (typeof api.sfx.good === 'function') {
            api.sfx.good();
          }
        }
        if (isLocal && api && typeof api.shake === 'function') {
          api.shake(ev.leader ? 5 : 3);
        }
      } else if (ev.type === 'whirlpool') {
        spawnParticles(ev.x, ev.y, '#FF33AA', 14, 115, 0.6);
        if (bt) {
          bt.cardFlash = 0.75;
          bt.cardFlashColor = '#FF3366';
        }
        if (typeof ev.wpId === 'number' && whirlpools[ev.wpId]) {
          whirlpools[ev.wpId].hitFlash = 0.65;
        }
        if (api && typeof api.burst === 'function') {
          api.burst(ev.x, ev.y, '#FF33AA', 12);
        }
        if (api && typeof api.popup === 'function') {
          api.popup(ev.x, ev.y - 14, '-' + WHIRLPOOL_PENALTY + ' G\u0130RDAP!', '#FF3366');
        }
        if (api && api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        if (pl && pl.isLocal && api && typeof api.shake === 'function') {
          api.shake(7);
        }
      } else if (ev.type === 'windShift') {
        windShiftBanner = 1.65;
        windGustPulse = 1.0;
        if (api && api.sfx && typeof api.sfx.tick === 'function') {
          api.sfx.tick();
        }
      } else if (ev.type === 'boost') {
        spawnParticles(ev.x, ev.y, '#00FF9D', 8, 70, 0.4);
        if (pl && pl.isLocal && api && api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
      }
    }

    // ------------------------------------------------------------------
    // WIND & WHIRLPOOL SIMULATION
    // ------------------------------------------------------------------
    function updateWhirlpools(dt) {
      for (var w = 0; w < whirlpools.length; w++) {
        var wp = whirlpools[w];
        var def = WHIRLPOOL_DEFS[w];
        wp.x = def.baseX + Math.sin(animTime * def.freqX + def.phase) * def.ampX;
        wp.y = def.baseY + Math.cos(animTime * def.freqY + def.phase) * def.ampY;
        wp.rot += wp.dir * dt * 3.1;
        if (wp.hitFlash > 0) wp.hitFlash = Math.max(0, wp.hitFlash - dt * 2.2);

        // Check if any boat is near this whirlpool for danger pulse
        var closest = 999;
        for (var bi = 0; bi < boats.length; bi++) {
          var dx = boats[bi].x - wp.x;
          var dy = boats[bi].y - wp.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < closest) closest = d;
        }
        var targetAlert = closest < 74 ? clamp(1 - (closest - 22) / 52, 0, 1) : 0;
        wp.alert += (targetAlert - wp.alert) * Math.min(1, dt * 8);
      }
    }

    function updateWind(dt, authoritative) {
      if (windShiftBanner > 0) windShiftBanner = Math.max(0, windShiftBanner - dt);
      if (windGustPulse > 0) windGustPulse = Math.max(0, windGustPulse - dt * 1.4);

      if (authoritative) {
        windShiftTimer -= dt;
        if (windShiftTimer <= 0) {
          targetWindAngle = nextWindAngle;
          var turnDir = rng() < 0.5 ? 1 : -1;
          var deltaAng = turnDir * (1.15 + rng() * 1.35);
          nextWindAngle = normalizeAngle(targetWindAngle + deltaAng);
          windShiftDuration = WIND_SHIFT_MIN + rng() * (WIND_SHIFT_MAX - WIND_SHIFT_MIN);
          windShiftTimer = windShiftDuration;

          var ev = { type: 'windShift', angle: Math.round(targetWindAngle * 100) / 100 };
          playEventEffects(ev);
          pendingEvents.push(ev);

          // Give bots reaction delay to new wind
          for (var bi = 0; bi < boats.length; bi++) {
            var pl = players[boats[bi].playerIndex];
            if (pl && pl.isBot) {
              if (pl.difficulty === 'easy') {
                boats[bi].botReactTimer = 0.65 + rng() * 0.45;
              } else if (pl.difficulty === 'hard') {
                boats[bi].botReactTimer = 0.12 + rng() * 0.14;
              } else {
                boats[bi].botReactTimer = 0.32 + rng() * 0.28;
              }
            }
          }
        }
      }

      // Smoothly rotate wind vector toward targetWindAngle
      windAngle = lerpAngle(windAngle, targetWindAngle, Math.min(1, dt * 4.8));

      // Animate sliding white wind streaks along windAngle
      var wdx = Math.cos(windAngle);
      var wdy = Math.sin(windAngle);
      var speedBoost = 1 + windGustPulse * 0.85;
      for (var si = 0; si < windStreaks.length; si++) {
        var s = windStreaks[si];
        s.x += wdx * s.speed * speedBoost * dt;
        s.y += wdy * s.speed * speedBoost * dt;

        // Wrap neatly around water bounds
        if (s.x < WATER_L - 26) s.x = WATER_R + 22;
        if (s.x > WATER_R + 26) s.x = WATER_L - 22;
        if (s.y < WATER_T - 26) s.y = WATER_B + 22;
        if (s.y > WATER_B + 26) s.y = WATER_T - 22;
      }
    }

    // ------------------------------------------------------------------
    // SMART BOT AI (WIND VECTOR + NEXT BUOY + WHIRLPOOL AVOIDANCE)
    // ------------------------------------------------------------------
    function computeBotControl(boat, pl, dt) {
      var buoy = BUOYS[boat.buoyStep % BUOYS.length];
      var toBuoyX = buoy.x - boat.x;
      var toBuoyY = buoy.y - boat.y;
      var distBuoy = Math.sqrt(toBuoyX * toBuoyX + toBuoyY * toBuoyY) || 1;
      var dirX = toBuoyX / distBuoy;
      var dirY = toBuoyY / distBuoy;

      // Difficulty parameters
      var diff = pl.difficulty || 'normal';
      var avoidRange = diff === 'hard' ? 88 : (diff === 'easy' ? 50 : 72);
      var avoidStrength = diff === 'hard' ? 1.45 : (diff === 'easy' ? 0.52 : 1.05);
      var maxErr = diff === 'hard' ? 0.08 : (diff === 'easy' ? 0.42 : 0.21);
      var minErr = diff === 'hard' ? 0.02 : (diff === 'easy' ? 0.16 : 0.06);
      var trackSpeed = diff === 'hard' ? 4.4 : (diff === 'easy' ? 1.55 : 2.75);

      // Compute whirlpool tangent avoidance vector
      var avoidX = 0;
      var avoidY = 0;
      for (var w = 0; w < whirlpools.length; w++) {
        var wp = whirlpools[w];
        var dx = boat.x - wp.x;
        var dy = boat.y - wp.y;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;

        if (dist < avoidRange) {
          // Check if whirlpool is roughly in front of boat or very close
          var toWpX = -dx / dist;
          var toWpY = -dy / dist;
          var forwardDot = toWpX * dirX + toWpY * dirY;
          if (forwardDot > -0.2 || dist < WHIRLPOOL_PULL_R + 12) {
            var urgency = clamp((avoidRange - dist) / avoidRange, 0, 1);
            // Perpendicular tangents around whirlpool
            var t1x = -dy / dist;
            var t1y = dx / dist;
            var t2x = -t1x;
            var t2y = -t1y;

            // Prefer tangent that moves toward next buoy AND keeps away from arena walls
            var score1 = t1x * dirX + t1y * dirY;
            var score2 = t2x * dirX + t2y * dirY;
            var probe1X = wp.x + t1x * 58;
            var probe1Y = wp.y + t1y * 58;
            var probe2X = wp.x + t2x * 58;
            var probe2Y = wp.y + t2y * 58;

            if (probe1X < BOAT_MIN_X + 12 || probe1X > BOAT_MAX_X - 12 || probe1Y < BOAT_MIN_Y + 12 || probe1Y > BOAT_MAX_Y - 12) {
              score1 -= 1.2;
            }
            if (probe2X < BOAT_MIN_X + 12 || probe2X > BOAT_MAX_X - 12 || probe2Y < BOAT_MIN_Y + 12 || probe2Y > BOAT_MAX_Y - 12) {
              score2 -= 1.2;
            }

            var chosenTx = score1 >= score2 ? t1x : t2x;
            var chosenTy = score1 >= score2 ? t1y : t2y;

            // Combine outward radial push + chosen smooth tangent
            avoidX += ((dx / dist) * 0.72 + chosenTx * 1.15) * urgency * avoidStrength;
            avoidY += ((dy / dist) * 0.72 + chosenTy * 1.15) * urgency * avoidStrength;
          }
        }
      }

      var desiredHeading = Math.atan2(dirY + avoidY, dirX + avoidX);

      // Bot reaction delay to wind shifts
      if (boat.botReactTimer > 0) {
        boat.botReactTimer = Math.max(0, boat.botReactTimer - dt);
      } else {
        boat.botMemorizedWind = lerpAngle(boat.botMemorizedWind, windAngle, Math.min(1, dt * (diff === 'hard' ? 10 : diff === 'easy' ? 2.5 : 5)));
      }

      // Periodically drift angular error (easy has wider sail angle deviation)
      boat.botErrTimer -= dt;
      if (boat.botErrTimer <= 0) {
        boat.botErrTimer = diff === 'hard' ? (0.45 + rng() * 0.45) : (0.7 + rng() * 0.9);
        var sign = rng() < 0.5 ? -1 : 1;
        boat.botErrTarget = sign * (minErr + rng() * (maxErr - minErr));
      }
      boat.botErr += (boat.botErrTarget - boat.botErr) * Math.min(1, dt * 3.2);

      // Compute optimal sail angle from wind vector and upcoming buoy/avoidance heading
      var optTrim = computeOptimalTrim(boat.botMemorizedWind, desiredHeading);
      var targetTrim = clamp(optTrim + boat.botErr, -MAX_TRIM, MAX_TRIM);
      boat.targetSailTrim = targetTrim;

      // Move sail toward targetTrim at difficulty-scaled tracking speed
      var deltaT = boat.targetSailTrim - boat.sailTrim;
      var maxStep = trackSpeed * dt;
      boat.sailTrim += clamp(deltaT, -maxStep, maxStep);

      return desiredHeading;
    }

    // ------------------------------------------------------------------
    // BOAT PHYSICS & SCORING (HOST AUTHORITATIVE)
    // ------------------------------------------------------------------
    function updateBoats(dt) {
      for (var bi = 0; bi < boats.length; bi++) {
        var b = boats[bi];
        var pl = players[b.playerIndex];
        var buoy = BUOYS[b.buoyStep % BUOYS.length];

        if (b.cardFlash > 0) b.cardFlash = Math.max(0, b.cardFlash - dt * 1.5);
        if (b.whirlpoolCooldown > 0) b.whirlpoolCooldown = Math.max(0, b.whirlpoolCooldown - dt);

        // Spin-out state after whirlpool hit
        if (b.spinTimer > 0) {
          b.spinTimer = Math.max(0, b.spinTimer - dt);
          b.spinAngle += dt * 15.5;
          b.x = clamp(b.x + b.vx * dt, BOAT_MIN_X, BOAT_MAX_X);
          b.y = clamp(b.y + b.vy * dt, BOAT_MIN_Y, BOAT_MAX_Y);
          b.vx *= Math.pow(0.18, dt);
          b.vy *= Math.pow(0.18, dt);
          b.boostActive = false;
          b.optimalHold = 0;
          continue;
        }

        var desiredHeading;
        if (pl.isBot) {
          desiredHeading = computeBotControl(b, pl, dt);
        } else {
          // Human player: smooth sail trim tracking + intuitive helm carve & sea steer bias
          b.sailTrim += (b.targetSailTrim - b.sailTrim) * Math.min(1, dt * 16);
          var rawBuoyHeading = Math.atan2(buoy.y - b.y, buoy.x - b.x);
          var optForHeading = computeOptimalTrim(windAngle, b.heading);
          // Slight natural weather/lee helm curve from sail offset + direct sea drag steerBias
          var helmOffset = clamp(b.sailTrim - optForHeading, -0.55, 0.55) * 0.62 + b.steerBias * 0.68;
          desiredHeading = normalizeAngle(rawBuoyHeading + helmOffset);
          // Decay temporary sea steerBias when not actively dragging on sea
          if (!pointer.active || pointer.mode !== 'sea') {
            b.steerBias *= Math.pow(0.08, dt);
          }
        }

        // Smooth rudder turn
        var headingDiff = normalizeAngle(desiredHeading - b.heading);
        var turnRate = 3.55;
        b.heading = normalizeAngle(b.heading + clamp(headingDiff, -turnRate * dt, turnRate * dt));

        // Evaluate sail trim against current wind & heading
        var optTrim = computeOptimalTrim(windAngle, b.heading);
        var qual = evaluateTrimQuality(b.sailTrim, optTrim);
        b.trimZone = qual.zone;

        // Speed burst buildup when holding optimal green sail angle
        var wasBoost = b.boostActive;
        if (qual.zone === 'optimal') {
          b.optimalHold = Math.min(1.2, b.optimalHold + dt);
          b.boostEnergy = clamp(b.boostEnergy + dt * 1.65, 0, 1);
          b.boostActive = b.optimalHold >= 0.30;
          if (b.boostActive && !wasBoost) {
            var bEv = { type: 'boost', pid: b.playerId, x: Math.round(b.x), y: Math.round(b.y) };
            playEventEffects(bEv);
            pendingEvents.push(bEv);
          }
        } else if (qual.zone === 'good') {
          b.optimalHold = Math.max(0, b.optimalHold - dt * 1.2);
          b.boostEnergy = Math.max(0, b.boostEnergy - dt * 0.9);
          b.boostActive = false;
        } else {
          // Reverse / stalled sail angle slows boat sharply
          b.optimalHold = 0;
          b.boostEnergy = Math.max(0, b.boostEnergy - dt * 2.1);
          b.boostActive = false;
        }

        // Target speed based on sail efficiency + wind gust + speed burst
        var baseMin = 19;
        var baseMax = 76;
        var targetSpeed = baseMin + (baseMax - baseMin) * qual.efficiency;
        if (b.boostActive) {
          targetSpeed += 17 + windGustPulse * 8;
        } else if (qual.zone === 'bad') {
          targetSpeed = 16 + qual.efficiency * 16;
        }

        b.speed += (targetSpeed - b.speed) * Math.min(1, dt * 4.5);

        // Forward propulsion + tiny realistic wind leeway
        var vx = Math.cos(b.heading) * b.speed + Math.cos(windAngle) * 3.2;
        var vy = Math.sin(b.heading) * b.speed + Math.sin(windAngle) * 3.2;

        // Whirlpool interaction (outer suction + inner -8 vortex hit)
        var hitWp = null;
        for (var w = 0; w < whirlpools.length; w++) {
          var wp = whirlpools[w];
          var wx = wp.x - b.x;
          var wy = wp.y - b.y;
          var wDist = Math.sqrt(wx * wx + wy * wy) || 1;

          if (wDist < WHIRLPOOL_PULL_R && b.whirlpoolCooldown <= 0) {
            // Optimal green boost keel resists outer suction strongly; stalled boats get sucked in!
            var pullStrength = (1 - wDist / WHIRLPOOL_PULL_R);
            var keelResistance = b.boostActive ? 0.34 : (qual.zone === 'optimal' ? 0.50 : (qual.zone === 'bad' ? 1.28 : 0.85));
            var radialPull = pullStrength * 56 * keelResistance;
            var swirlTang = pullStrength * 44 * wp.dir;

            vx += (wx / wDist) * radialPull + (-wy / wDist) * swirlTang;
            vy += (wy / wDist) * radialPull + (wx / wDist) * swirlTang;

            if (wDist < WHIRLPOOL_CORE_R) {
              hitWp = wp;
            }
          }
        }

        // Gentle boat-to-boat separation so all 4 pixel sailboats stay crisp and readable
        for (var oj = 0; oj < boats.length; oj++) {
          if (oj === bi) continue;
          var ob = boats[oj];
          var sdx = b.x - ob.x;
          var sdy = b.y - ob.y;
          var sDist = Math.sqrt(sdx * sdx + sdy * sdy);
          if (sDist > 0.1 && sDist < 19) {
            var push = (19 - sDist) * 2.2;
            vx += (sdx / sDist) * push;
            vy += (sdy / sDist) * push;
          }
        }

        b.vx = vx;
        b.vy = vy;
        b.x = clamp(b.x + vx * dt, BOAT_MIN_X, BOAT_MAX_X);
        b.y = clamp(b.y + vy * dt, BOAT_MIN_Y, BOAT_MAX_Y);

        // Apply whirlpool penalty (-8) & fling boat safely outward
        if (hitWp && b.whirlpoolCooldown <= 0) {
          b.whirlpoolHits++;
          b.whirlpoolCooldown = WHIRLPOOL_COOLDOWN;
          b.spinTimer = WHIRLPOOL_SPIN_DUR;
          b.spinAngle = b.heading;
          b.boostActive = false;
          b.optimalHold = 0;

          var outAng = Math.atan2(b.y - hitWp.y, b.x - hitWp.x);
          b.vx = Math.cos(outAng) * 120;
          b.vy = Math.sin(outAng) * 120;
          b.x = clamp(hitWp.x + Math.cos(outAng) * (WHIRLPOOL_CORE_R + 10), BOAT_MIN_X, BOAT_MAX_X);
          b.y = clamp(hitWp.y + Math.sin(outAng) * (WHIRLPOOL_CORE_R + 10), BOAT_MIN_Y, BOAT_MAX_Y);

          pl.score = Math.max(0, pl.score - WHIRLPOOL_PENALTY);
          if (api && typeof api.setScore === 'function') {
            api.setScore(pl.id, pl.score);
          }

          var wpEv = {
            type: 'whirlpool',
            pid: b.playerId,
            wpId: hitWp.id,
            x: Math.round(hitWp.x),
            y: Math.round(hitWp.y)
          };
          playEventEffects(wpEv);
          pendingEvents.push(wpEv);
          continue;
        }

        // Check active Lighthouse Buoy capture (+22, +8 leader bonus for 1st on that step!)
        var bdx = b.x - buoy.x;
        var bdy = b.y - buoy.y;
        if (bdx * bdx + bdy * bdy <= BUOY_CAPTURE_R * BUOY_CAPTURE_R) {
          var clearedStep = b.buoyStep;
          var isFirstLeader = !buoyStepFirstClaim[clearedStep];
          if (isFirstLeader) {
            buoyStepFirstClaim[clearedStep] = b.playerId;
          }

          var pts = BUOY_SCORE + (isFirstLeader ? LEADER_BONUS : 0);
          pl.score += pts;
          if (api && typeof api.setScore === 'function') {
            api.setScore(pl.id, pl.score);
          }

          b.buoyStep++;
          b.buoysPassed++;

          var buoyEv = {
            type: 'buoy',
            pid: b.playerId,
            buoyId: buoy.id,
            leader: isFirstLeader,
            x: Math.round(buoy.x),
            y: Math.round(buoy.y)
          };
          playEventEffects(buoyEv);
          pendingEvents.push(buoyEv);
        }

        // Record frothy pixel wake trail
        b.wakeTimer += dt;
        if (b.wakeTimer >= 0.055) {
          b.wakeTimer = 0;
          b.wake.push({
            x: b.x - Math.cos(b.heading) * 10,
            y: b.y - Math.sin(b.heading) * 10,
            boost: b.boostActive,
            life: 0.55
          });
          if (b.wake.length > 14) b.wake.shift();
        }
      }
    }

    function updateVisualTimers(dt) {
      for (var bi = 0; bi < boats.length; bi++) {
        var wk = boats[bi].wake;
        for (var wi = wk.length - 1; wi >= 0; wi--) {
          wk[wi].life -= dt;
          if (wk[wi].life <= 0) wk.splice(wi, 1);
        }
      }

      for (var pi = particles.length - 1; pi >= 0; pi--) {
        var p = particles[pi];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.18, dt);
        p.vy *= Math.pow(0.18, dt);
        p.life -= dt;
        if (p.life <= 0) particles.splice(pi, 1);
      }

      for (var ri = buoyPulses.length - 1; ri >= 0; ri--) {
        var rp = buoyPulses[ri];
        rp.r += dt * 78;
        rp.alpha -= dt * 1.9;
        if (rp.alpha <= 0) buoyPulses.splice(ri, 1);
      }
    }

    function broadcastSnapshot() {
      if (!api || !api.isHost || typeof api.broadcastPublic !== 'function') return;
      var bData = [];
      for (var i = 0; i < boats.length; i++) {
        var b = boats[i];
        var pl = players[b.playerIndex];
        bData.push([
          b.playerId,
          Math.round(b.x * 10) / 10,
          Math.round(b.y * 10) / 10,
          Math.round(b.heading * 100) / 100,
          Math.round(b.sailTrim * 100) / 100,
          b.buoyStep,
          b.buoysPassed,
          pl ? pl.score : 0,
          b.boostActive ? 1 : 0,
          b.spinTimer > 0 ? Math.round(b.spinTimer * 100) / 100 : 0,
          b.trimZone === 'optimal' ? 2 : (b.trimZone === 'good' ? 1 : 0)
        ]);
      }

      var payload = {
        t: Math.round(animTime * 100) / 100,
        wa: Math.round(windAngle * 100) / 100,
        twa: Math.round(targetWindAngle * 100) / 100,
        nwa: Math.round(nextWindAngle * 100) / 100,
        wt: Math.round(windShiftTimer * 100) / 100,
        wd: Math.round(windShiftDuration * 100) / 100,
        b: bData,
        ev: pendingEvents.length ? pendingEvents.slice() : null
      };
      pendingEvents.length = 0;
      api.broadcastPublic(payload);
    }

    // ------------------------------------------------------------------
    // INPUT MAPPING
    // ------------------------------------------------------------------
    function mapXToTrim(x) {
      var ratio = (x - TRACK_X) / TRACK_W;
      return clamp(ratio * 2 - 1, -MAX_TRIM, MAX_TRIM);
    }

    function applyPlayerTrim(pid, newTrim, steerBias) {
      var b = getBoatByPlayerId(pid);
      if (!b) return;
      b.targetSailTrim = clamp(newTrim, -MAX_TRIM, MAX_TRIM);
      if (typeof steerBias === 'number' && !isNaN(steerBias)) {
        b.steerBias = clamp(steerBias, -1, 1);
      }
    }

    // ------------------------------------------------------------------
    // RENDERING (32-BIT MODERN PIXEL ART ARCHIPELAGO)
    // ------------------------------------------------------------------
    function getSortedRanks() {
      var list = players.slice();
      list.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        var ba = getBoatByPlayerId(a.id);
        var bb = getBoatByPlayerId(b.id);
        return (bb ? bb.buoysPassed : 0) - (ba ? ba.buoysPassed : 0);
      });
      var ranks = {};
      for (var i = 0; i < list.length; i++) {
        ranks[list[i].id] = i + 1;
      }
      return { ranks: ranks, leader: list[0] || null };
    }

    function drawTopBanner(ctx) {
      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#0F1630', '#2E467A', '#060914');

      var rankInfo = getSortedRanks();
      var lp = getLocalPlayer();
      var lb = getLocalBoat();
      var myRank = lp ? (rankInfo.ranks[lp.id] || 1) : 1;

      // Left block: Buoy count & rank
      var buoyNum = lb ? (lb.buoyStep + 1) : 1;
      drawText(ctx, '\u015eAMANDIRA #' + buoyNum, 66, 25, 9, '#00F0FF', 'center', '#070B18');
      var rankCol = myRank === 1 ? '#FFE600' : (myRank === 2 ? '#00FF9D' : '#B8C6F0');
      drawText(ctx, 'SIRA #' + myRank + ' / ' + players.length, 66, 48, 10, rankCol, 'center', '#070B18');

      // Divider 1
      ctx.fillStyle = '#253864';
      ctx.fillRect(122, 16, 2, 46);

      // Center block: Wind Compass + Next Shift countdown bar
      var windWarning = windShiftTimer <= WIND_WARN_TIME && started;
      var compassBorder = windWarning ? (Math.floor(animTime * 10) % 2 === 0 ? '#FFE600' : '#FF9933') : '#00F0FF';
      drawBox(ctx, 130, 15, 100, 48, '#091229', compassBorder, null);

      var wInfo = getWindDirInfo(windAngle);
      // Mini pixel compass dial on left inside center box
      var dialX = 148;
      var dialY = 34;
      ctx.save();
      ctx.fillStyle = '#12284E';
      ctx.fillRect(dialX - 10, dialY - 10, 20, 20);
      ctx.strokeStyle = '#3668A8';
      ctx.lineWidth = 2;
      ctx.strokeRect(dialX - 10, dialY - 10, 20, 20);

      // Preview arrow when wind is about to shift
      if (windWarning) {
        ctx.save();
        ctx.translate(dialX, dialY);
        ctx.rotate(nextWindAngle);
        ctx.fillStyle = 'rgba(255, 230, 0, 0.55)';
        ctx.fillRect(-6, -1, 10, 2);
        ctx.fillRect(3, -3, 3, 6);
        ctx.restore();
      }

      // Active wind arrow in dial
      ctx.translate(dialX, dialY);
      ctx.rotate(windAngle);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-7, -2, 11, 4);
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(2, -5, 3, 10);
      ctx.fillRect(5, -3, 3, 6);
      ctx.fillRect(8, -1, 2, 2);
      ctx.restore();

      // Wind label + shift progress bar on right inside center box
      var topWindLbl = windWarning ? 'D\u00d6N\u00dcYOR!' : ('R\u00dcZG\u00c2R ' + wInfo.short);
      drawText(ctx, topWindLbl, 194, 27, 8, windWarning ? '#FFE600' : '#E8F6FF', 'center', '#070B18');

      // Wind shift countdown bar
      var barX = 165;
      var barY = 40;
      var barW = 58;
      var barH = 8;
      var ratio = clamp(windShiftTimer / Math.max(0.1, windShiftDuration), 0, 1);
      ctx.fillStyle = '#060C1C';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = windWarning ? '#FFE600' : '#00F0FF';
      ctx.fillRect(barX + 1, barY + 1, Math.max(2, Math.round((barW - 2) * ratio)), barH - 2);

      // Divider 2
      ctx.fillStyle = '#253864';
      ctx.fillRect(236, 16, 2, 46);

      // Right block: Timer & local thrust status
      var secs = Math.max(0, Math.ceil(timeLeft));
      var timeCol = secs <= 5 ? '#FF3366' : (secs <= 10 ? '#FFE600' : '#FFFFFF');
      drawText(ctx, secs + 's', 293, 27, 16, timeCol, 'center', '#070B18');

      var statusLbl = 'HAZIR';
      var statusCol = '#8CEEFF';
      if (lb) {
        if (lb.spinTimer > 0) {
          statusLbl = 'G\u0130RDAP!';
          statusCol = '#FF3366';
        } else if (lb.boostActive) {
          statusLbl = 'HIZ +PATLAMA';
          statusCol = '#00FF9D';
        } else if (lb.trimZone === 'optimal') {
          statusLbl = 'Y\u00dcKSEK \u0130TK\u0130';
          statusCol = '#00FF9D';
        } else if (lb.trimZone === 'good') {
          statusLbl = 'ORTA HIZ';
          statusCol = '#FFE600';
        } else {
          statusLbl = 'TERS A\u00c7I!';
          statusCol = '#FF3366';
        }
      }
      drawText(ctx, statusLbl, 293, 49, 8, statusCol, 'center', '#070B18');
    }

    function drawSeaBackground(ctx) {
      // Deep pixel ocean base
      ctx.fillStyle = '#071B34';
      ctx.fillRect(WATER_L, WATER_T, WATER_W, WATER_H);

      // Subtle tiled archipelago depth bands (pixel grid 16x16)
      var tileSize = 16;
      var scrollX = Math.floor((Math.cos(windAngle) * animTime * 14) % tileSize);
      var scrollY = Math.floor((Math.sin(windAngle) * animTime * 14) % tileSize);

      for (var gy = WATER_T - tileSize; gy < WATER_B + tileSize; gy += tileSize) {
        for (var gx = WATER_L - tileSize; gx < WATER_R + tileSize; gx += tileSize) {
          var rowIdx = Math.floor((gy - WATER_T) / tileSize);
          var colIdx = Math.floor((gx - WATER_L) / tileSize);
          if (((rowIdx + colIdx) & 1) === 0) {
            ctx.fillStyle = '#092240';
            ctx.fillRect(gx, gy, tileSize, tileSize);
          }
          // Animated pixel wave sparkle crests
          var hash = ((rowIdx * 37 + colIdx * 17) & 7);
          if (hash === 0 || hash === 3) {
            var wx = gx + scrollX + 4;
            var wy = gy + scrollY + 6;
            var pulse = Math.sin(animTime * 2.8 + rowIdx * 0.9 + colIdx * 0.7);
            if (pulse > 0.25) {
              ctx.fillStyle = pulse > 0.72 ? '#2B7CB0' : '#13426B';
              ctx.fillRect(Math.round(wx), Math.round(wy), 8, 2);
              ctx.fillRect(Math.round(wx) + 2, Math.round(wy) - 2, 4, 2);
            }
          }
        }
      }

      // Faint regatta circuit guide line connecting the 4 Lighthouse Buoys
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      for (var i = 0; i < BUOYS.length; i++) {
        var b0 = BUOYS[i];
        if (i === 0) ctx.moveTo(b0.x, b0.y);
        else ctx.lineTo(b0.x, b0.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    function drawCornerIslets(ctx) {
      for (var i = 0; i < CORNER_ISLETS.length; i++) {
        var isl = CORNER_ISLETS[i];
        var cx = isl.cx;
        var cy = isl.cy;

        // Shallow turquoise reef halo
        ctx.fillStyle = 'rgba(0, 212, 235, 0.18)';
        ctx.fillRect(cx - isl.rx - 5, cy - isl.ry - 4, (isl.rx + 5) * 2, (isl.ry + 4) * 2);

        // Pixel foam edge
        ctx.fillStyle = 'rgba(180, 248, 255, 0.35)';
        ctx.fillRect(cx - isl.rx - 2, cy - isl.ry - 1, (isl.rx + 2) * 2, (isl.ry + 1) * 2);

        // Warm golden pixel sandbar
        ctx.fillStyle = '#D9A243';
        ctx.fillRect(cx - isl.rx, cy - isl.ry, isl.rx * 2, isl.ry * 2);
        ctx.fillStyle = '#F5CE71';
        ctx.fillRect(cx - isl.rx + 3, cy - isl.ry + 3, isl.rx * 2 - 6, isl.ry * 2 - 6);

        // Emerald pixel grass patch
        ctx.fillStyle = '#0D9957';
        ctx.fillRect(cx - isl.rx + 6, cy - isl.ry + 5, isl.rx * 2 - 12, isl.ry * 2 - 10);

        // Pixel palm tree crown (sways gently in the wind!)
        var swayX = Math.round(Math.cos(windAngle) * 2 + Math.sin(animTime * 3.5 + i) * 1.2);
        var swayY = Math.round(Math.sin(windAngle) * 1.5);
        var px = isl.palmX;
        var py = isl.palmY;
        ctx.fillStyle = '#6B4226';
        ctx.fillRect(px - 2, py - 2, 4, 5);
        ctx.fillStyle = '#00E68A';
        ctx.fillRect(px - 7 + swayX, py - 3 + swayY, 14, 3);
        ctx.fillRect(px - 3 + swayX, py - 7 + swayY, 6, 12);
        ctx.fillStyle = '#7DFFCA';
        ctx.fillRect(px - 2 + swayX, py - 4 + swayY, 4, 4);

        // Small reef rock
        ctx.fillStyle = '#4B5E7D';
        ctx.fillRect(isl.rockX - 3, isl.rockY - 2, 6, 5);
        ctx.fillStyle = '#7F96BA';
        ctx.fillRect(isl.rockX - 2, isl.rockY - 2, 3, 2);
      }
    }

    function drawCenterWindOverlay(ctx) {
      // Big translucent pixel Wind Arrow in the center of the sea (büyük rüzgâr oku)
      var cx = 180;
      var cy = 252;
      ctx.save();
      ctx.translate(cx, cy);

      // Subtle stepped pixel compass ring (zero ctx.arc)
      var ringCol = windGustPulse > 0.05 ? 'rgba(255, 230, 0, 0.34)' : 'rgba(0, 240, 255, 0.22)';
      pxStrokeCircle(ctx, 0, 0, 34, ringCol, 2);

      // Rotate to active wind angle
      ctx.rotate(windAngle);

      var pulseOffset = Math.round((animTime * 28) % 14);
      var arrowAlpha = 0.24 + windGustPulse * 0.25;

      // Pixel arrow shaft
      ctx.fillStyle = 'rgba(0, 240, 255, ' + arrowAlpha.toFixed(2) + ')';
      ctx.fillRect(-26, -5, 36, 10);

      // Arrow head (layered crisp pixels)
      ctx.fillRect(6, -14, 6, 28);
      ctx.fillRect(12, -10, 6, 20);
      ctx.fillRect(18, -6, 6, 12);
      ctx.fillRect(24, -2, 5, 4);

      // Moving white highlight chevron inside shaft
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.34 + windGustPulse * 0.35).toFixed(2) + ')';
      ctx.fillRect(-22 + pulseOffset, -2, 12, 4);
      ctx.fillRect(10, -6, 5, 12);
      ctx.fillRect(15, -3, 5, 6);

      ctx.restore();

      // 26 Sliding White Pixel Wind Streaks (kayan beyaz rüzgâr çizgileri)
      var wdx = Math.cos(windAngle);
      var wdy = Math.sin(windAngle);
      for (var si = 0; si < windStreaks.length; si++) {
        var s = windStreaks[si];
        var a = s.alpha * (0.7 + 0.3 * Math.sin(animTime * 4 + s.phase)) * (1 + windGustPulse * 0.45);
        var streakCol = 'rgba(232, 249, 255, ' + clamp(a, 0.12, 0.85).toFixed(2) + ')';
        pxLine(
          ctx,
          s.x - wdx * s.len * 0.5,
          s.y - wdy * s.len * 0.5,
          s.x + wdx * s.len * 0.5,
          s.y + wdy * s.len * 0.5,
          streakCol,
          2
        );
      }
    }

    function drawWhirlpools(ctx) {
      for (var w = 0; w < whirlpools.length; w++) {
        var wp = whirlpools[w];
        var wpx = Math.round(wp.x);
        var wpy = Math.round(wp.y);
        ctx.save();
        ctx.translate(wpx, wpy);

        // Outer pull warning zone as crisp segmented pixel arcs (zero ctx.arc)
        var warnCol = wp.alert > 0.2 ? 'rgba(255, 51, 170, 0.55)' : 'rgba(130, 80, 255, 0.30)';
        var dashSegs = 12;
        var stepAng = (Math.PI * 2) / dashSegs;
        for (var ds = 0; ds < dashSegs; ds++) {
          var a0 = wp.rot * 0.25 + ds * stepAng;
          pxArc(ctx, 0, 0, WHIRLPOOL_PULL_R, a0, a0 + stepAng * 0.52, warnCol, 2);
        }

        // Swirling deep indigo pixel water bowl (zero ctx.arc)
        var bowlCol = wp.hitFlash > 0 ? 'rgba(255, 51, 102, 0.48)' : 'rgba(24, 14, 58, 0.76)';
        pxFillCircle(ctx, 0, 0, 26, bowlCol, null, null);

        // 4 Rotating pixel spiral arms
        for (var arm = 0; arm < 4; arm++) {
          var baseAng = wp.rot + arm * (Math.PI / 2);
          for (var seg = 0; seg < 6; seg++) {
            var r = 6 + seg * 4.5;
            var ang = baseAng + seg * 0.42 * wp.dir;
            var px = Math.round(Math.cos(ang) * r);
            var py = Math.round(Math.sin(ang) * r);
            var sz = seg < 2 ? 4 : 3;
            ctx.fillStyle = seg % 2 === 0 ? '#FF33AA' : '#8A4FFF';
            if (seg === 5) ctx.fillStyle = '#B8F6FF';
            ctx.fillRect(px - Math.floor(sz / 2), py - Math.floor(sz / 2), sz, sz);
          }
        }

        // Dark indigo vortex eye core with pixel rim (zero ctx.arc)
        pxFillCircle(ctx, 0, 0, 8, '#121024', '#FF33AA', null);

        ctx.restore();

        // Danger -8 tag when a boat gets close
        if (wp.alert > 0.25 || wp.hitFlash > 0) {
          drawText(ctx, '-8', wpx, wpy - 29, 9, '#FF66C4', 'center', '#121024');
        }
      }
    }

    function drawLighthouseBuoys(ctx) {
      var lb = getLocalBoat();
      var localTargetId = lb ? (lb.buoyStep % BUOYS.length) : 0;

      // Draw expanding stepped pixel capture pulses first (zero ctx.arc)
      for (var ri = 0; ri < buoyPulses.length; ri++) {
        var rp = buoyPulses[ri];
        ctx.save();
        ctx.globalAlpha = clamp(rp.alpha, 0, 1);
        pxStrokeCircle(ctx, Math.round(rp.x), Math.round(rp.y), Math.round(rp.r), rp.color, 4);
        ctx.restore();
      }

      // Dotted target guide line from local boat to active Lighthouse Buoy
      if (lb) {
        var tb = BUOYS[localTargetId];
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.36)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(Math.round(lb.x), Math.round(lb.y));
        ctx.lineTo(Math.round(tb.x), Math.round(tb.y));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      for (var i = 0; i < BUOYS.length; i++) {
        var b = BUOYS[i];
        var isTarget = (i === localTargetId);
        var bobY = Math.round(Math.sin(animTime * 3.4 + i * 1.4) * 1.5);
        var bx = Math.round(b.x);
        var by = Math.round(b.y + bobY);

        // Rotating lighthouse beam + pulsing pixel ring for the active glowing buoy
        if (isTarget) {
          var beamAng = animTime * 2.4;
          ctx.save();
          ctx.translate(bx, by - 8);
          ctx.rotate(beamAng);
          ctx.fillStyle = 'rgba(255, 230, 0, 0.22)';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(44, -13);
          ctx.lineTo(44, 13);
          ctx.closePath();
          ctx.fill();
          ctx.rotate(Math.PI);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(44, -13);
          ctx.lineTo(44, 13);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Pulsing stepped pixel capture ring (zero ctx.arc)
          var ringR = Math.round(22 + Math.sin(animTime * 6) * 4);
          pxStrokeCircle(ctx, bx, by, ringR, '#FFE600', 2);
        }

        // Stepped deep contact shadow + water ripple base under buoy
        pxContactShadow(ctx, bx, by + 9, 13, 4);
        ctx.fillStyle = isTarget ? 'rgba(0, 240, 255, 0.32)' : 'rgba(120, 200, 240, 0.18)';
        ctx.fillRect(bx - 13, by + 5, 26, 6);

        // Floating buoy hull base
        ctx.fillStyle = '#121024';
        ctx.fillRect(bx - 11, by + 1, 22, 8);
        ctx.fillStyle = isTarget ? '#FFE600' : '#35507A';
        ctx.fillRect(bx - 9, by + 2, 18, 5);

        // Pixel Lighthouse Tower (red & white stripes)
        ctx.fillStyle = '#121024';
        ctx.fillRect(bx - 7, by - 14, 14, 16);
        ctx.fillStyle = '#F4F6FF';
        ctx.fillRect(bx - 5, by - 12, 10, 4);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(bx - 5, by - 8, 10, 4);
        ctx.fillStyle = '#F4F6FF';
        ctx.fillRect(bx - 5, by - 4, 10, 4);

        // Lantern room & cap
        ctx.fillStyle = isTarget ? '#FFE600' : '#6A83AD';
        ctx.fillRect(bx - 4, by - 17, 8, 4);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(bx - 6, by - 20, 12, 3);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx - 2, by - 16, 4, 2);

        // Buoy number / HEDEF badge
        if (isTarget) {
          var bounce = Math.round(Math.sin(animTime * 7) * 2);
          drawText(ctx, '\u25bc ' + b.shortLabel, bx, by - 29 + bounce, 9, '#FFE600', 'center', '#121024');
        } else {
          drawText(ctx, b.shortLabel, bx, by - 25, 8, '#7DA2CF', 'center', '#121024');
        }
      }
    }

    function drawSailboat(ctx, b) {
      var pl = players[b.playerIndex];
      if (!pl) return;

      // Blink slightly during whirlpool invulnerability cooldown
      var invulnBlink = b.whirlpoolCooldown > 0 && b.spinTimer <= 0 && (Math.floor(animTime * 14) % 2 === 0);

      // Draw pixel wake ribbon
      for (var wi = 0; wi < b.wake.length; wi++) {
        var wk = b.wake[wi];
        var alpha = clamp(wk.life / 0.55, 0, 1) * 0.65;
        ctx.fillStyle = wk.boost
          ? ('rgba(0, 255, 157, ' + alpha.toFixed(2) + ')')
          : ('rgba(170, 240, 255, ' + (alpha * 0.75).toFixed(2) + ')');
        var wsz = wk.boost ? 4 : 3;
        ctx.fillRect(Math.round(wk.x - wsz / 2), Math.round(wk.y - wsz / 2), wsz, wsz);
      }

      var rbx = Math.round(b.x);
      var rby = Math.round(b.y);
      ctx.save();
      ctx.translate(rbx, rby);

      // Stepped pixel contact shadow on ocean surface
      pxContactShadow(ctx, 2, 5, 12, 5);

      // Local player crisp stepped pixel highlight ring (zero ctx.arc)
      if (pl.isLocal) {
        var ringCol = b.boostActive ? '#00FF9D' : (b.trimZone === 'bad' ? '#FF3366' : '#FFE600');
        pxStrokeCircle(ctx, 0, 0, Math.round(17 + Math.sin(animTime * 6) * 1.5), ringCol, 2);
      }

      // Rotate hull (spin rapidly if in whirlpool spin-out)
      var drawHeading = b.spinTimer > 0 ? b.spinAngle : b.heading;
      ctx.save();
      ctx.rotate(drawHeading);
      if (invulnBlink) ctx.globalAlpha = 0.6;

      // Speed boost cyan/green aura around bow
      if (b.boostActive) {
        ctx.fillStyle = 'rgba(0, 255, 157, 0.35)';
        ctx.fillRect(-13, -9, 27, 18);
      }

      // Pixel Boat Hull (pointing right along +X)
      // Outer dark pixel outline
      ctx.fillStyle = '#070B18';
      ctx.fillRect(-11, -7, 18, 14);
      ctx.fillRect(7, -5, 5, 10);
      ctx.fillRect(12, -2, 3, 4);

      // Main hull body in player's color
      ctx.fillStyle = pl.color;
      ctx.fillRect(-9, -5, 16, 10);
      ctx.fillRect(7, -3, 4, 6);

      // Deck inner shade & crisp bow highlight
      ctx.fillStyle = pl.darkColor;
      ctx.fillRect(-7, -3, 11, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(8, -2, 3, 4);

      // Dynamic Rotating Boom & Billowing Pixel Sail
      var boomAngle = b.sailTrim * (Math.PI * 0.48);
      // Flutter sail visibly if in bad/reverse angle
      var flutter = b.trimZone === 'bad' ? Math.sin(animTime * 34 + b.playerIndex) * 0.22 : 0;

      ctx.save();
      ctx.translate(1, 0); // Mast pivot slightly forward of center
      ctx.rotate(boomAngle + flutter);

      // Sail billow color by wind alignment
      var sailFill = '#F4F8FF';
      var sailEdge = '#00F0FF';
      if (b.trimZone === 'optimal') {
        sailFill = b.boostActive ? '#B8FFE3' : '#E6FFF5';
        sailEdge = '#00FF9D';
      } else if (b.trimZone === 'bad') {
        sailFill = '#FFD0DC';
        sailEdge = '#FF3366';
      } else {
        sailEdge = '#FFE600';
      }

      // Billowed sail curve (oriented aft along -X from mast)
      var billowSign = b.sailTrim >= 0 ? -1 : 1;
      var billowAmt = b.trimZone === 'optimal' ? 5 : (b.trimZone === 'good' ? 3 : 1);

      ctx.fillStyle = '#070B18';
      ctx.fillRect(-15, -3 + (billowSign < 0 ? -billowAmt : 0), 16, 6 + billowAmt);

      ctx.fillStyle = sailFill;
      ctx.fillRect(-14, -2 + (billowSign < 0 ? -billowAmt + 1 : 0), 14, 4 + Math.max(0, billowAmt - 1));

      // Neon sail trim edge
      ctx.fillStyle = sailEdge;
      ctx.fillRect(-14, billowSign < 0 ? (-1 - billowAmt) : (1 + billowAmt), 14, 2);

      // Wooden boom spar
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(-13, -1, 14, 2);

      ctx.restore(); // end boom

      // Mast cap dot
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-1, -2, 4, 4);
      ctx.fillStyle = '#070B18';
      ctx.fillRect(0, -1, 2, 2);

      ctx.restore(); // end hull rotation

      // Masthead wind pennant (points strictly in global windAngle!)
      ctx.save();
      ctx.rotate(windAngle);
      ctx.fillStyle = pl.isLocal ? '#FFE600' : pl.color;
      ctx.fillRect(2, -1, 7, 2);
      ctx.restore();

      ctx.restore();

      // Tiny player tag for local player
      if (pl.isLocal) {
        drawText(ctx, 'SEN', b.x, b.y + 22, 7, '#FFE600', 'center', '#070B18');
      }
    }

    function drawParticles(ctx) {
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var alpha = clamp(p.life / Math.max(0.05, p.maxLife), 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
        ctx.restore();
      }
    }

    function drawSeaOverlays(ctx) {
      // Wind shift notification banner inside upper sea area
      if (windShiftBanner > 0) {
        var wInfo = getWindDirInfo(targetWindAngle);
        var alpha = windShiftBanner < 0.35 ? (windShiftBanner / 0.35) : 1;
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        drawBox(ctx, 84, 86, 192, 28, '#0D1B38', '#FFE600', '#050814');
        drawText(ctx, 'R\u00dcZG\u00c2R DE\u011e\u0130\u015eT\u0130: ' + wInfo.name, 180, 100, 9, '#FFE600', 'center', '#070B18');
        ctx.restore();
      }

      // Pre-start ready prompt (works cleanly before start() is called!)
      if (!started) {
        drawBox(ctx, 56, 224, 248, 56, 'rgba(9, 18, 41, 0.92)', '#00F0FF', '#050814');
        drawText(ctx, 'R\u00dcZG\u00c2R YELKEN\u0130', 180, 242, 13, '#00F0FF', 'center', '#070B18');
        drawText(ctx, 'YELKEN\u0130 YE\u015e\u0130L A\u00c7IYA OTURT!', 180, 263, 9, '#FFE600', 'center', '#070B18');
      }
    }

    function drawSailSlider(ctx) {
      var lb = getLocalBoat();
      var trim = lb ? lb.sailTrim : 0;
      var optTrim = lb ? computeOptimalTrim(windAngle, lb.heading) : 0;
      var qual = evaluateTrimQuality(trim, optTrim);

      var boxBorder = qual.zone === 'optimal' ? '#00FF9D' : (qual.zone === 'bad' ? '#FF3366' : '#00F0FF');
      drawBox(ctx, SLIDER_BOX_X, SLIDER_BOX_Y, SLIDER_BOX_W, SLIDER_BOX_H, '#101833', boxBorder, '#060914');

      // Top label row inside slider box (y: 451, 15px from top border 436)
      drawText(ctx, 'YELKEN A\u00c7ISI', 22, 451, 9, '#00F0FF', 'left', '#070B18');

      var midText = qual.zone === 'optimal'
        ? (lb && lb.boostActive ? '\u26a1 HIZ PATLAMASI!' : '\u2714 OPT\u0130MUM R\u00dcZG\u00c2R')
        : (qual.zone === 'good' ? 'YE\u015e\u0130LE S\u00dcR\u00dcKLE' : '\u2716 TERS A\u00c7I - YAVA\u015e!');
      var midCol = qual.zone === 'optimal' ? '#00FF9D' : (qual.zone === 'good' ? '#FFE600' : '#FF3366');
      drawText(ctx, midText, 185, 451, 9, midCol, 'center', '#070B18');

      var deg = Math.round(trim * 90);
      var degStr = (deg > 0 ? '+' : '') + deg + '\u00b0';
      drawText(ctx, degStr, 338, 451, 9, '#E4EEFF', 'right', '#070B18');

      // Wide Slider Track (x: 24..336, y: 466..492)
      ctx.fillStyle = '#070C1D';
      ctx.fillRect(TRACK_X, TRACK_Y, TRACK_W, TRACK_H);

      // Subtle red reverse-angle base tint
      ctx.fillStyle = 'rgba(255, 51, 102, 0.22)';
      ctx.fillRect(TRACK_X + 2, TRACK_Y + 2, TRACK_W - 4, TRACK_H - 4);

      function trimToX(t) {
        return TRACK_X + ((clamp(t, -1, 1) + 1) * 0.5) * TRACK_W;
      }

      // Yellow good wind zone band
      var goodL = trimToX(optTrim - GOOD_ZONE_HALF);
      var goodR = trimToX(optTrim + GOOD_ZONE_HALF);
      ctx.fillStyle = 'rgba(255, 230, 0, 0.30)';
      ctx.fillRect(Math.round(goodL), TRACK_Y + 2, Math.max(4, Math.round(goodR - goodL)), TRACK_H - 4);

      // Vibrant Green Optimal Wind Zone band (yeşil optimum rüzgâr açısı)
      var optL = trimToX(optTrim - OPT_ZONE_HALF);
      var optR = trimToX(optTrim + OPT_ZONE_HALF);
      var optW = Math.max(12, Math.round(optR - optL));
      ctx.fillStyle = qual.zone === 'optimal' ? '#00FF9D' : 'rgba(0, 255, 157, 0.72)';
      ctx.fillRect(Math.round(optL), TRACK_Y + 2, optW, TRACK_H - 4);

      // Bright center target tick inside green optimal zone
      var optCX = Math.round(trimToX(optTrim));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(optCX - 1, TRACK_Y + 2, 3, TRACK_H - 4);

      // Track tick marks (-90, -45, 0, +45, +90)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      var ticks = [-0.5, 0, 0.5];
      for (var ti = 0; ti < ticks.length; ti++) {
        var tx = Math.round(trimToX(ticks[ti]));
        ctx.fillRect(tx, TRACK_Y + 2, 1, 5);
        ctx.fillRect(tx, TRACK_Y + TRACK_H - 7, 1, 5);
      }

      // Pixel track outline
      ctx.strokeStyle = '#38548C';
      ctx.lineWidth = 2;
      ctx.strokeRect(TRACK_X, TRACK_Y, TRACK_W, TRACK_H);

      // Draggable Sail Handle / Thumb (big crisp pixel handle)
      var thumbX = Math.round(trimToX(trim));
      var thumbW = 24;
      var thumbH = 32;
      var thumbL = clamp(thumbX - Math.floor(thumbW / 2), TRACK_X - 2, TRACK_X + TRACK_W - thumbW + 2);
      var thumbT = Math.round(TRACK_CY - thumbH / 2);

      var lp = getLocalPlayer();
      var thumbCol = lp ? lp.color : '#00F0FF';
      var thumbBorder = qual.zone === 'optimal' ? '#00FF9D' : (qual.zone === 'bad' ? '#FF3366' : '#FFE600');

      ctx.fillStyle = '#070B18';
      ctx.fillRect(thumbL - 2, thumbT - 2, thumbW + 4, thumbH + 4);
      ctx.fillStyle = thumbBorder;
      ctx.fillRect(thumbL, thumbT, thumbW, thumbH);
      ctx.fillStyle = '#142042';
      ctx.fillRect(thumbL + 3, thumbT + 3, thumbW - 6, thumbH - 6);

      // Mini pixel sail chevron inside handle
      ctx.fillStyle = thumbCol;
      ctx.fillRect(thumbL + 7, thumbT + 7, thumbW - 14, thumbH - 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(thumbL + 10, thumbT + 9, 4, thumbH - 18);
    }

    function drawScoreboardCards(ctx) {
      var rankInfo = getSortedRanks();

      for (var i = 0; i < 4; i++) {
        var cx = CARD_START_X + i * CARD_STEP_X;
        var p = i < players.length ? players[i] : null;
        if (!p) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#10162E', '#26345E', '#060914');
          drawText(ctx, '---', cx + CARD_W / 2, CARD_Y + CARD_H / 2, 10, '#4E5F94', 'center', '#070B18');
          continue;
        }

        var b = getBoatByPlayerId(p.id);
        var rank = rankInfo.ranks[p.id] || (i + 1);
        var flashActive = b && b.cardFlash > 0;
        var borderCol = flashActive ? b.cardFlashColor : (p.isLocal ? '#FFE600' : p.color);
        var fillCol = p.isLocal ? '#1A244A' : '#121936';

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, fillCol, borderCol, '#060914');

        // Top color bar
        ctx.fillStyle = p.color;
        ctx.fillRect(cx + 4, CARD_Y + 4, CARD_W - 8, 4);

        // Rank & Wind Boost badge (y: 528, 14px from top 514)
        var rankBadge = '#' + rank + (b && b.boostActive ? ' \u26a1' : '');
        var badgeCol = rank === 1 ? '#FFE600' : (b && b.boostActive ? '#00FF9D' : '#A6BCE8');
        drawText(ctx, rankBadge, cx + CARD_W / 2, CARD_Y + 15, 8, badgeCol, 'center', '#070B18');

        // Avatar using p.avatarId (26x26)
        var avX = Math.round(cx + (CARD_W - 26) / 2);
        var avY = CARD_Y + 23;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, 26);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(avX, avY, 26, 26);
        }

        // Player name truncated to <= 7 chars
        drawText(ctx, p.name.slice(0, 7), cx + CARD_W / 2, CARD_Y + 61, 9, p.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#070B18');

        // Live Score
        drawText(ctx, String(p.score), cx + CARD_W / 2, CARD_Y + 80, 14, p.color, 'center', '#070B18');

        // Buoys passed stat line (y: 612, 14px from bottom 626)
        var buoyCount = b ? b.buoysPassed : 0;
        drawText(ctx, '\u015eMN:' + buoyCount, cx + CARD_W / 2, CARD_Y + 98, 8, '#95AEDB', 'center', '#070B18');
      }
    }

    // ------------------------------------------------------------------
    // PUBLIC INSTANCE INTERFACE
    // ------------------------------------------------------------------
    var instance = {
      start: function () {
        started = true;
        finished = false;
        timeLeft = totalDuration;
        buoyStepFirstClaim = {};
        buoyPulses = [];
        particles = [];
        pendingEvents = [];
        buildBoats();

        if (api && api.sfx && typeof api.sfx.start === 'function') {
          api.sfx.start();
        }
        if (api && api.isHost) {
          broadcastSnapshot();
        }
      },

      update: function (dt, tl) {
        if (destroyed) return;
        var safeDt = clamp(Number(dt) || 0.016, 0, 0.05);
        animTime += safeDt;

        if (typeof tl === 'number' && !isNaN(tl)) {
          timeLeft = Math.max(0, tl);
        }

        if (netSendTimer > 0) netSendTimer = Math.max(0, netSendTimer - safeDt);

        // Smooth keyboard sail angle steering for local player
        if (started && !finished) {
          var lb = getLocalBoat();
          if (lb) {
            var keyDir = (keysDown.right ? 1 : 0) - (keysDown.left ? 1 : 0);
            if (keyDir !== 0) {
              lb.targetSailTrim = clamp(lb.targetSailTrim + keyDir * safeDt * 1.9, -MAX_TRIM, MAX_TRIM);
              sendLocalTrim(false);
            }
          }
        }

        var isAuthoritative = !api || api.isHost;
        updateWhirlpools(safeDt);
        updateWind(safeDt, started && !finished && isAuthoritative);

        if (started && !finished) {
          if (isAuthoritative) {
            updateBoats(safeDt);

            netBroadcastTimer += safeDt;
            if (netBroadcastTimer >= 0.075 || pendingEvents.length > 0) {
              netBroadcastTimer = 0;
              broadcastSnapshot();
            }
          } else {
            // Client-side smooth prediction for local sail & wake rendering
            var localB = getLocalBoat();
            if (localB) {
              localB.sailTrim += (localB.targetSailTrim - localB.sailTrim) * Math.min(1, safeDt * 16);
              var lOpt = computeOptimalTrim(windAngle, localB.heading);
              localB.trimZone = evaluateTrimQuality(localB.sailTrim, lOpt).zone;
            }
            for (var ci = 0; ci < boats.length; ci++) {
              var cb = boats[ci];
              if (cb.cardFlash > 0) cb.cardFlash = Math.max(0, cb.cardFlash - safeDt * 1.5);
              if (cb.spinTimer > 0) {
                cb.spinTimer = Math.max(0, cb.spinTimer - safeDt);
                cb.spinAngle += safeDt * 15.5;
              }
              cb.wakeTimer += safeDt;
              if (cb.wakeTimer >= 0.065) {
                cb.wakeTimer = 0;
                cb.wake.push({
                  x: cb.x - Math.cos(cb.heading) * 10,
                  y: cb.y - Math.sin(cb.heading) * 10,
                  boost: cb.boostActive,
                  life: 0.5
                });
                if (cb.wake.length > 12) cb.wake.shift();
              }
            }
          }

          if (timeLeft <= 0 && !finished) {
            finished = true;
            if (api && typeof api.finish === 'function') {
              api.finish();
            }
          }
        }

        updateVisualTimers(safeDt);
      },

      render: function (ctx) {
        if (!ctx || destroyed) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        var PA = getPA();
        if (PA && typeof PA.enforceCrisp === 'function') PA.enforceCrisp(ctx);

        // Crisp dark neon backdrop behind panels
        ctx.fillStyle = '#080D1F';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 1. Top Status & Wind Compass Banner (y: 10..68)
        drawTopBanner(ctx);

        // 2. Main Sea Arena Box (y: 74..430)
        drawBox(ctx, SEA_X, SEA_Y, SEA_W, SEA_H, '#071B34', '#26487D', '#050814');

        ctx.save();
        ctx.beginPath();
        ctx.rect(WATER_L, WATER_T, WATER_W, WATER_H);
        ctx.clip();

        drawSeaBackground(ctx);
        drawCornerIslets(ctx);
        drawCenterWindOverlay(ctx);
        drawWhirlpools(ctx);
        drawLighthouseBuoys(ctx);

        // Draw remote/bot boats first, then local player's boat on top for crisp visibility
        var lp = getLocalPlayer();
        var localId = lp ? lp.id : null;
        for (var i = 0; i < boats.length; i++) {
          if (boats[i].playerId !== localId) {
            drawSailboat(ctx, boats[i]);
          }
        }
        var lb = getLocalBoat();
        if (lb) drawSailboat(ctx, lb);

        drawParticles(ctx);
        drawSeaOverlays(ctx);

        ctx.restore(); // end sea clip

        // 3. Wide Bottom YELKEN AÇISI Slider Control (y: 436..508)
        drawSailSlider(ctx);

        // 4. Bottom 4-Player Live Scoreboard Cards (y: 514..626)
        drawScoreboardCards(ctx);

        ctx.restore();
      },

      onPointerDown: function (x, y, playerId) {
        if (!started || destroyed || finished) return;
        var pid = playerId != null ? playerId : (api ? api.localPlayerId : null);
        var b = getBoatByPlayerId(pid) || getLocalBoat();
        if (!b) return;

        pointer.active = true;
        pointer.lastX = x;
        pointer.lastY = y;

        // Generous slider touch zone (y: 430..512)
        if (y >= SLIDER_BOX_Y - 6 && y <= SLIDER_BOX_Y + SLIDER_BOX_H + 4) {
          pointer.mode = 'slider';
          var nt = mapXToTrim(x);
          applyPlayerTrim(b.playerId, nt, 0);
          sendLocalTrim(true);
        } else if (y >= SEA_Y && y <= SEA_Y + SEA_H) {
          // Direct drag on sea arena adjusts sail trim smoothly + subtle rudder carve
          pointer.mode = 'sea';
          var dx = x - b.x;
          var dy = y - b.y;
          var cross = Math.cos(b.heading) * dy - Math.sin(b.heading) * dx;
          var steer = clamp(cross / 90, -0.7, 0.7);
          applyPlayerTrim(b.playerId, b.targetSailTrim, steer);
          sendLocalTrim(false);
        }
      },

      onPointerMove: function (x, y, playerId) {
        if (!started || destroyed || finished || !pointer.active) return;
        var pid = playerId != null ? playerId : (api ? api.localPlayerId : null);
        var b = getBoatByPlayerId(pid) || getLocalBoat();
        if (!b) return;

        if (pointer.mode === 'slider') {
          var nt = mapXToTrim(x);
          applyPlayerTrim(b.playerId, nt, 0);
          sendLocalTrim(false);
        } else if (pointer.mode === 'sea') {
          var deltaX = x - pointer.lastX;
          var updatedTrim = clamp(b.targetSailTrim + deltaX / 115, -MAX_TRIM, MAX_TRIM);
          var dx = x - b.x;
          var dy = y - b.y;
          var cross = Math.cos(b.heading) * dy - Math.sin(b.heading) * dx;
          var steer = clamp(cross / 90, -0.7, 0.7);
          applyPlayerTrim(b.playerId, updatedTrim, steer);
          sendLocalTrim(false);
        }

        pointer.lastX = x;
        pointer.lastY = y;
      },

      onPointerUp: function () {
        pointer.active = false;
        pointer.mode = null;
        var lb = getLocalBoat();
        if (lb) lb.steerBias = 0;
        sendLocalTrim(true);
      },

      onRemoteAction: function (playerId, action) {
        if (!started || destroyed || finished) return;
        if (api && !api.isHost) return;
        if (!action || typeof action !== 'object') return;
        if (action.type === 'trim' && typeof action.trim === 'number') {
          applyPlayerTrim(playerId, action.trim, typeof action.steer === 'number' ? action.steer : 0);
        }
      },

      onPrivateData: function () {
        // Real-time public race; no secret private payload required
      },

      onPublicData: function (payload) {
        if (!payload || typeof payload !== 'object' || (api && api.isHost)) return;

        if (typeof payload.wa === 'number') windAngle = payload.wa;
        if (typeof payload.twa === 'number') targetWindAngle = payload.twa;
        if (typeof payload.nwa === 'number') nextWindAngle = payload.nwa;
        if (typeof payload.wt === 'number') windShiftTimer = payload.wt;
        if (typeof payload.wd === 'number' && payload.wd > 0) windShiftDuration = payload.wd;

        var lp = getLocalPlayer();
        var localId = lp ? lp.id : null;

        if (Array.isArray(payload.b)) {
          for (var i = 0; i < payload.b.length; i++) {
            var row = payload.b[i];
            var b = getBoatByPlayerId(row[0]);
            var pl = findPlayer(row[0]);
            if (b) {
              b.x += (row[1] - b.x) * 0.65;
              b.y += (row[2] - b.y) * 0.65;
              b.heading = lerpAngle(b.heading, row[3], 0.65);
              if (b.playerId !== localId || !pointer.active) {
                b.sailTrim = row[4];
                if (b.playerId !== localId) b.targetSailTrim = row[4];
              }
              b.buoyStep = row[5];
              b.buoysPassed = row[6];
              b.boostActive = Boolean(row[8]);
              if (row[9] > 0) b.spinTimer = Math.max(b.spinTimer, row[9]);
              b.trimZone = row[10] === 2 ? 'optimal' : (row[10] === 1 ? 'good' : 'bad');
            }
            if (pl && typeof row[7] === 'number') {
              pl.score = row[7];
              if (api && typeof api.setScore === 'function') {
                api.setScore(pl.id, pl.score);
              }
            }
          }
        }

        if (Array.isArray(payload.ev)) {
          for (var ei = 0; ei < payload.ev.length; ei++) {
            playEventEffects(payload.ev[ei]);
          }
        }
      },

      onKeyDown: function (key) {
        if (!started || destroyed || finished) return;
        var k = String(key || '').toLowerCase();
        if (k === 'arrowleft' || k === 'a') keysDown.left = true;
        if (k === 'arrowright' || k === 'd') keysDown.right = true;
        if (k === 'arrowup' || k === 'w') keysDown.up = true;
        if (k === 'arrowdown' || k === 's') keysDown.down = true;
      },

      onKeyUp: function (key) {
        var k = String(key || '').toLowerCase();
        if (k === 'arrowleft' || k === 'a') keysDown.left = false;
        if (k === 'arrowright' || k === 'd') keysDown.right = false;
        if (k === 'arrowup' || k === 'w') keysDown.up = false;
        if (k === 'arrowdown' || k === 's') keysDown.down = false;
      },

      destroy: function () {
        destroyed = true;
        pointer.active = false;
        pointer.mode = null;
        keysDown.left = false;
        keysDown.right = false;
        keysDown.up = false;
        keysDown.down = false;
        particles = [];
        buoyPulses = [];
        pendingEvents = [];
      }
    };

    return instance;
  }

  if (typeof window !== 'undefined' && window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: GAME_ID,
      number: GAME_NUMBER,
      title: GAME_TITLE,
      genre: GAME_GENRE,
      category: GAME_CATEGORY,
      duration: GAME_DURATION,
      turnBased: false,
      totalRounds: 0,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
