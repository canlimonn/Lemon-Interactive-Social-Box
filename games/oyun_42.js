/* Lemon Interactive - Social Box
 * Mini Game 42: Mıknatıs Kutbu (Fizik - Manyetik Laboratuvar)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'miknatis-kutbu';
  var GAME_NUMBER = '42';
  var GAME_TITLE = 'M\u0131knat\u0131s Kutbu';
  var GAME_GENRE = 'Fizik';
  var GAME_CATEGORY = 'Fizik';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = 'Tek dokunu\u015fla N/S kutup \u00e7evir! Alt\u0131n k\u00fcreyi \u00e7ek, plazma may\u0131n\u0131n\u0131 it!';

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
  var ARENA_H = 360;

  var VIEW_X = ARENA_X + 4;
  var VIEW_Y = ARENA_Y + 4;
  var VIEW_W = ARENA_W - 8;
  var VIEW_H = ARENA_H - 8;

  var CX = VIEW_X + VIEW_W * 0.5; // 180
  var CY = VIEW_Y + VIEW_H * 0.5; // 254

  var BTN_X = 10;
  var BTN_Y = 440;
  var BTN_W = 340;
  var BTN_H = 68;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Polarity constants (+1 = North/Kuzey, -1 = South/Güney)
  var POLE_N = 1;
  var POLE_S = -1;

  var COL_N = '#FF3366';
  var COL_N_BRIGHT = '#FF8AA8';
  var COL_N_DARK = '#7D1432';
  var COL_N_DIM = '#361626';

  var COL_S = '#00F0FF';
  var COL_S_BRIGHT = '#A8FCFF';
  var COL_S_DARK = '#005F73';
  var COL_S_DIM = '#102B38';

  var COL_GOLD = '#FFE600';
  var COL_GOLD_BRIGHT = '#FFF9B8';
  var COL_GOLD_DARK = '#B87C00';
  var COL_SUPER = '#FFAA00';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#151830';
  var COL_BORDER = '#3E4782';

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Real inverse-square magnetic physics constants
  var CORE_RADIUS = 27;
  var ORB_RADIUS = 13;
  var SUPER_RADIUS = 16;
  var MINE_RADIUS = 14;
  var K_MAG = 1520000;
  var SOFTENING_SQ = 28 * 28;
  var REPEL_MINE_BOOST = 1.24;
  var ATTRACT_ORB_BOOST = 1.12;
  var LINEAR_DRAG = 0.36;
  var MAX_SPEED = 325;
  var SUBSTEPS = 2;
  var MAX_OBJ_AGE = 8.2;

  // Scoring constants
  var PTS_ORB = 14;
  var PTS_SUPER = 25;
  var PTS_MINE = -12;
  var PTS_DEFLECT = 3;
  var SYNC_INTERVAL = 0.08;

  // Corner Tesla coil coordinates (inside VIEW)
  var COIL_POSITIONS = [
    { x: VIEW_X + 20, y: VIEW_Y + 20 },
    { x: VIEW_X + VIEW_W - 20, y: VIEW_Y + 20 },
    { x: VIEW_X + 20, y: VIEW_Y + VIEW_H - 20 },
    { x: VIEW_X + VIEW_W - 20, y: VIEW_Y + VIEW_H - 20 }
  ];

  // Bot difficulty tuning profiles
  var BOT_PROFILES = {
    hard: {
      evalInterval: 0.04,
      flipDelayMin: 0.0,
      flipDelayMax: 0.015,
      mineDangerR: 96,
      mineInwardR: 118,
      mineSafeOutV: -26,
      mineSafeOutR: 76,
      mineMistakeChance: 0.0,
      orbFocusR: 185
    },
    normal: {
      evalInterval: 0.20,
      flipDelayMin: 0.14,
      flipDelayMax: 0.22,
      mineDangerR: 82,
      mineInwardR: 98,
      mineSafeOutV: -45,
      mineSafeOutR: 86,
      mineMistakeChance: 0.14,
      orbFocusR: 162
    },
    easy: {
      evalInterval: 0.34,
      flipDelayMin: 0.30,
      flipDelayMax: 0.46,
      mineDangerR: 70,
      mineInwardR: 84,
      mineSafeOutV: -55,
      mineSafeOutR: 90,
      mineMistakeChance: 0.26,
      orbFocusR: 145
    }
  };

  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
  }

  function getPA() {
    return (typeof window !== 'undefined' && window.PixelArt) ? window.PixelArt : null;
  }

  function pxScale() {
    var PA = getPA();
    return (PA && PA.PIXEL_SCALE) ? PA.PIXEL_SCALE : 2;
  }

  function pxFillCircle(ctx, cx, cy, r, fillCol, outlineCol, rimHighlightCol) {
    var PA = getPA();
    if (PA && typeof PA.fillPixelCircle === 'function') {
      PA.fillPixelCircle(ctx, Math.round(cx), Math.round(cy), Math.round(r), fillCol, outlineCol, rimHighlightCol);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var r2 = gr * gr + Math.floor(gr * 0.45);
    var innerR2 = Math.max(0, gr - 1) * Math.max(0, gr - 1);
    for (var dy = -gr; dy <= gr; dy++) {
      var dy2 = dy * dy;
      var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy2)));
      if (!outlineCol && !rimHighlightCol) {
        ctx.fillStyle = fillCol || COL_S;
        ctx.fillRect((gx - maxDx) * s, (gy + dy) * s, (maxDx * 2 + 1) * s, s);
      } else {
        for (var dx = -maxDx; dx <= maxDx; dx++) {
          var isEdge = (dx * dx + dy2) > innerR2 || dx === -maxDx || dx === maxDx || dy === -gr || dy === gr;
          ctx.fillStyle = (outlineCol && isEdge) ? outlineCol : (fillCol || COL_S);
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, thicknessPx);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var tc = Math.max(1, Math.round((thicknessPx || s) / s));
    var outer2 = (gr + tc * 0.5) * (gr + tc * 0.5);
    var innerR = Math.max(0, gr - tc * 0.5 - 0.5);
    var inner2 = innerR * innerR;
    var bound = Math.ceil(gr + tc);
    ctx.fillStyle = col || COL_S;
    for (var dy = -bound; dy <= bound; dy++) {
      for (var dx = -bound; dx <= bound; dx++) {
        var d2 = dx * dx + dy * dy;
        if (d2 <= outer2 && d2 >= inner2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, Math.round(cx), Math.round(cy), Math.round(r), startAng, endAng, col, thicknessPx);
      return;
    }
    var s = pxScale();
    var steps = Math.max(8, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var thick = Math.max(s, Math.round((thicknessPx || s) / s) * s);
    var half = Math.floor(thick / 2);
    ctx.fillStyle = col || COL_S;
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, thick, thick);
    }
  }

  function pxLine(ctx, x0, y0, x1, y1, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), col, thicknessPx);
      return;
    }
    var s = pxScale();
    var gx0 = Math.round(x0 / s);
    var gy0 = Math.round(y0 / s);
    var gx1 = Math.round(x1 / s);
    var gy1 = Math.round(y1 / s);
    var dx = Math.abs(gx1 - gx0);
    var dy = Math.abs(gy1 - gy0);
    var sx = gx0 < gx1 ? 1 : -1;
    var sy = gy0 < gy1 ? 1 : -1;
    var err = dx - dy;
    var thick = Math.max(s, Math.round((thicknessPx || s) / s) * s);
    var half = Math.floor((thick - s) / 2);
    ctx.fillStyle = col || '#FFFFFF';
    var guard = 0;
    while (guard++ < 1200) {
      ctx.fillRect(gx0 * s - half, gy0 * s - half, thick, thick);
      if (gx0 === gx1 && gy0 === gy1) break;
      var e2 = err * 2;
      if (e2 > -dy) { err -= dy; gx0 += sx; }
      if (e2 < dx) { err += dx; gy0 += sy; }
    }
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    var PA = getPA();
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, Math.round(cx), Math.round(cy), Math.round(rx), Math.round(ry));
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(2, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    ctx.fillStyle = '#121024';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, density);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    ctx.fillStyle = col || COL_S;
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        if ((dx * dx + dy * dy) <= gr * gr && ((gx + dx + gy + dy) & 1) === 0) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxTileTexture(ctx, x, y, w, h, tileName) {
    var PA = getPA();
    if (PA && typeof PA.fillTileTexture === 'function') {
      PA.fillTileTexture(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), tileName);
      return;
    }
    ctx.fillStyle = '#121024';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var PA = getPA();
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
      return;
    }
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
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
    ctx.fillStyle = border || COL_BORDER;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || COL_PANEL;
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

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 42042026;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function poleColor(pol) {
    return pol === POLE_N ? COL_N : COL_S;
  }

  function poleBright(pol) {
    return pol === POLE_N ? COL_N_BRIGHT : COL_S_BRIGHT;
  }

  function poleDark(pol) {
    return pol === POLE_N ? COL_N_DARK : COL_S_DARK;
  }

  function poleLabel(pol) {
    return pol === POLE_N ? 'N' : 'S';
  }

  function poleName(pol) {
    return pol === POLE_N ? 'KUZEY' : 'G\u00dcNEY';
  }

  // Deterministic spawn schedule shared identically across all 4 arenas
  function buildSpawnSchedule(seed, duration) {
    var rng = createSeededRng((seed || 42) ^ 0x4D41474E);
    var events = [];
    var t = 0.55;
    var nextId = 1;
    var lastAngle = rng() * Math.PI * 2;
    var waveCount = 0;

    function pickAngle(minDiff) {
      var ang = rng() * Math.PI * 2;
      for (var tries = 0; tries < 6; tries++) {
        var diff = Math.abs(Math.atan2(Math.sin(ang - lastAngle), Math.cos(ang - lastAngle)));
        if (diff >= minDiff) break;
        ang = rng() * Math.PI * 2;
      }
      lastAngle = ang;
      return ang;
    }

    function computeEdgePoint(angle) {
      var cosA = Math.cos(angle);
      var sinA = Math.sin(angle);
      var halfW = VIEW_W * 0.5 - 12;
      var halfH = VIEW_H * 0.5 - 12;
      var tx = Math.abs(cosA) > 0.001 ? halfW / Math.abs(cosA) : 9999;
      var ty = Math.abs(sinA) > 0.001 ? halfH / Math.abs(sinA) : 9999;
      var dist = Math.min(tx, ty);
      return {
        x: CX + cosA * dist,
        y: CY + sinA * dist
      };
    }

    function pushObj(spawnTime, kind, pol, angle, speed, aimOffset) {
      var edge = computeEdgePoint(angle);
      var perpX = -Math.sin(angle);
      var perpY = Math.cos(angle);
      var targetX = CX + perpX * aimOffset;
      var targetY = CY + perpY * aimOffset;
      var dx = targetX - edge.x;
      var dy = targetY - edge.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      events.push({
        id: nextId++,
        time: spawnTime,
        kind: kind,
        pol: pol,
        x: edge.x,
        y: edge.y,
        vx: (dx / len) * speed,
        vy: (dy / len) * speed,
        angle: angle
      });
    }

    while (t < duration - 1.1) {
      waveCount++;
      var phase = t < 14 ? 1 : (t < 31 ? 2 : 3);
      var baseAngle = pickAngle(1.05);
      var roll = rng();
      var kind;
      if (phase === 1) {
        if (waveCount === 1) {
          kind = 'orb';
        } else if (waveCount === 2) {
          kind = 'mine';
        } else if (roll < 0.56) {
          kind = 'orb';
        } else if (roll < 0.68) {
          kind = 'super';
        } else {
          kind = 'mine';
        }
      } else if (phase === 2) {
        if (roll < 0.45) {
          kind = 'orb';
        } else if (roll < 0.64) {
          kind = 'super';
        } else {
          kind = 'mine';
        }
      } else {
        if (roll < 0.41) {
          kind = 'orb';
        } else if (roll < 0.66) {
          kind = 'super';
        } else {
          kind = 'mine';
        }
      }

      var pol = rng() < 0.5 ? POLE_N : POLE_S;
      // First orb is S so player starting on N sees instant attraction!
      if (waveCount === 1) pol = POLE_S;
      // First mine is N so player learns repulsion right away!
      if (waveCount === 2) pol = POLE_N;

      var minSpd = phase === 1 ? 58 : (phase === 2 ? 72 : 84);
      var maxSpd = phase === 1 ? 76 : (phase === 2 ? 96 : 112);
      var spd = minSpd + rng() * (maxSpd - minSpd);
      if (kind === 'super') spd *= 1.07;
      var aimSpan = kind === 'mine' ? 30 : 48;
      var aimOffset = (rng() * 2 - 1) * aimSpan;

      pushObj(t, kind, pol, baseAngle, spd, aimOffset);

      // Paired waves in Phase 2 & 3 for rich tactical polarity switching
      var wantPair = (phase === 2 && waveCount % 4 === 0) || (phase === 3 && waveCount % 3 === 0);
      if (wantPair && t + 0.25 < duration - 1.2) {
        var pairAngle = baseAngle + Math.PI * (0.72 + rng() * 0.56);
        var pairKind = kind === 'mine' ? (rng() < 0.35 ? 'super' : 'orb') : 'mine';
        var pairPol = rng() < 0.55 ? -pol : pol;
        var pairSpd = minSpd + rng() * (maxSpd - minSpd);
        var pairAim = (rng() * 2 - 1) * (pairKind === 'mine' ? 28 : 44);
        pushObj(t + 0.16, pairKind, pairPol, pairAngle, pairSpd, pairAim);
      }

      var stepMin = phase === 1 ? 1.06 : (phase === 2 ? 0.82 : 0.64);
      var stepMax = phase === 1 ? 1.26 : (phase === 2 ? 0.98 : 0.78);
      t += stepMin + rng() * (stepMax - stepMin);
    }

    events.sort(function (a, b) {
      return a.time - b.time;
    });
    return events;
  }

  function createGame(api) {
    var safeApi = api || {};
    var duration = Number(safeApi.duration) > 0 ? Number(safeApi.duration) : GAME_DURATION;
    var seed = safeApi.seed || 42042;
    var isHost = safeApi.isHost !== false;
    var localPlayerId = safeApi.localPlayerId || 'p0';

    var rawPlayers = Array.isArray(safeApi.players) && safeApi.players.length > 0
      ? safeApi.players
      : [
          { id: localPlayerId, name: 'Oyuncu', avatarId: 0, color: SEAT_FALLBACK_COLORS[0], isBot: false, isLocal: true, score: 0 },
          { id: 'bot-1', name: 'Vortex', avatarId: 1, color: SEAT_FALLBACK_COLORS[1], isBot: true, difficulty: 'easy', score: 0 },
          { id: 'bot-2', name: 'Nova', avatarId: 2, color: SEAT_FALLBACK_COLORS[2], isBot: true, difficulty: 'normal', score: 0 },
          { id: 'bot-3', name: 'Drako', avatarId: 3, color: SEAT_FALLBACK_COLORS[3], isBot: true, difficulty: 'hard', score: 0 }
        ];

    var schedule = buildSpawnSchedule(seed, duration);

    var arenas = [];
    var arenaById = {};
    var localArena = null;

    for (var i = 0; i < Math.min(4, rawPlayers.length); i++) {
      var rp = rawPlayers[i];
      var diff = rp.difficulty || (i === 1 ? 'easy' : (i === 2 ? 'normal' : 'hard'));
      if (!BOT_PROFILES[diff]) diff = 'normal';
      var isLocal = (rp.id === localPlayerId) || Boolean(rp.isLocal);
      var arena = {
        seatIndex: i,
        id: rp.id,
        name: String(rp.name || ('Oyuncu' + (i + 1))),
        avatarId: typeof rp.avatarId === 'number' ? rp.avatarId : i,
        color: rp.color || SEAT_FALLBACK_COLORS[i % SEAT_FALLBACK_COLORS.length],
        isBot: Boolean(rp.isBot),
        isLocal: isLocal,
        difficulty: diff,
        botRng: createSeededRng(seed + (i + 1) * 7919),

        // Magnetic core state
        pol: POLE_N,
        score: Number(rp.score) || 0,
        combo: 0,
        bestCombo: 0,
        deflected: 0,
        caughtOrbs: 0,
        hitMines: 0,

        // Simulation state
        spawnIdx: 0,
        objects: [],

        // Bot AI timers
        botEvalTimer: 0,
        botPendingPol: POLE_N,
        botFlipCountdown: -1,

        // Card / UI visual feedback timers
        flipFlash: 0,
        hitFlash: 0,
        goodFlash: 0,
        sparkFlash: 0,
        cardDeltaText: '',
        cardDeltaColor: COL_GOLD,
        cardDeltaTimer: 0
      };
      arenas.push(arena);
      arenaById[arena.id] = arena;
      if (isLocal) {
        localArena = arena;
      }
    }

    if (!localArena && arenas.length > 0) {
      localArena = arenas[0];
      localArena.isLocal = true;
    }

    // Visual-only state for the local player's live arena + global effects
    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var remaining = duration;
    var animTime = 0;
    var syncAccum = 0;
    var btnPressTimer = 0;
    var heldKey = null;

    // Local arena visual effects
    var shockwaves = [];
    var localParticles = [];
    var sparkArcs = []; // Lightning bolts flying from repelled mines down to rival score cards
    var corePulse = 0;
    var arenaDamageFlash = 0;
    var arenaGoodFlash = 0;
    var phaseBannerFlash = 0;
    var lastPhase = 1;

    // Decorative pre-start preview objects so render() before start() looks rich & alive
    var previewObjects = [
      { kind: 'orb', pol: POLE_S, angle: -0.6, dist: 108, spin: 0 },
      { kind: 'super', pol: POLE_N, angle: 2.2, dist: 122, spin: 0 },
      { kind: 'mine', pol: POLE_N, angle: 0.9, dist: 112, spin: 0 },
      { kind: 'mine', pol: POLE_S, angle: -2.3, dist: 118, spin: 0 }
    ];

    function playSfx(name) {
      if (safeApi.sfx && typeof safeApi.sfx[name] === 'function') {
        try { safeApi.sfx[name](); } catch (_) {}
      }
    }

    function spawnBurst(x, y, color, count) {
      if (typeof safeApi.burst === 'function') {
        try { safeApi.burst(x, y, color, count); } catch (_) {}
      }
    }

    function spawnPopup(x, y, text, color) {
      if (typeof safeApi.popup === 'function') {
        try { safeApi.popup(x, y, text, color); } catch (_) {}
      }
    }

    function triggerShake(power) {
      if (typeof safeApi.shake === 'function') {
        try { safeApi.shake(power); } catch (_) {}
      }
    }

    function syncScoreToApi(arena) {
      if (typeof safeApi.setScore === 'function') {
        try { safeApi.setScore(arena.id, arena.score); } catch (_) {}
      }
    }

    function addLocalParticles(x, y, color, count, speedMul) {
      var n = count || 8;
      var sm = speedMul || 1;
      for (var k = 0; k < n; k++) {
        var ang = (Math.PI * 2 * k) / n + (Math.random() - 0.5) * 0.6;
        var spd = (40 + Math.random() * 115) * sm;
        localParticles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + Math.floor(Math.random() * 4),
          color: color,
          life: 0.28 + Math.random() * 0.28,
          maxLife: 0.56
        });
      }
    }

    function pickRivalTarget(sourceArena) {
      var best = null;
      for (var k = 0; k < arenas.length; k++) {
        var cand = arenas[k];
        if (cand.id === sourceArena.id) continue;
        if (!best || cand.score > best.score || (cand.score === best.score && cand.seatIndex < best.seatIndex)) {
          best = cand;
        }
      }
      return best;
    }

    function spawnRivalSparkArc(fromX, fromY, targetArena, pole) {
      if (!targetArena) return;
      var cardX = 10 + targetArena.seatIndex * CARD_STEP_X;
      var destX = cardX + CARD_W * 0.5;
      var destY = CARD_Y + 96;

      targetArena.sparkFlash = 0.72;

      var pts = [];
      var segs = 9;
      for (var s = 0; s <= segs; s++) {
        var t = s / segs;
        var bx = fromX + (destX - fromX) * t;
        var by = fromY + (destY - fromY) * t;
        var jitter = (s === 0 || s === segs) ? 0 : (Math.random() - 0.5) * 34;
        pts.push({
          x: clamp(bx + jitter, 14, 346),
          y: clamp(by + (s === 0 || s === segs ? 0 : (Math.random() - 0.5) * 14), 80, 622)
        });
      }

      sparkArcs.push({
        pts: pts,
        color: pole === POLE_N ? COL_N : COL_S,
        accent: COL_GOLD,
        destX: destX,
        destY: destY,
        life: 0.46,
        maxLife: 0.46
      });

      addLocalParticles(destX, destY, COL_GOLD, 9, 0.9);
      addLocalParticles(destX, destY, poleColor(pole), 7, 0.8);
    }

    function setArenaPolarity(arena, newPol, fromInput) {
      if (!arena || arena.pol === newPol) return;
      arena.pol = newPol;
      arena.flipFlash = 0.28;

      // Crisp magnetic pulse impulse on nearby objects when flipping polarity!
      for (var k = 0; k < arena.objects.length; k++) {
        var o = arena.objects[k];
        var dx = o.x - CX;
        var dy = o.y - CY;
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r > 1 && r < 132) {
          var nx = dx / r;
          var ny = dy / r;
          var same = (o.pol === arena.pol);
          var impulse = (1 - r / 132) * (same ? 46 : 30);
          if (same) {
            o.vx += nx * impulse;
            o.vy += ny * impulse;
            if (o.kind === 'mine') {
              o.wasRepelled = true;
            }
          } else {
            o.vx -= nx * impulse;
            o.vy -= ny * impulse;
          }
        }
      }

      if (arena.isLocal) {
        corePulse = 1.0;
        btnPressTimer = 0.16;
        shockwaves.push({
          x: CX,
          y: CY,
          r: CORE_RADIUS,
          maxR: 152,
          color: poleColor(newPol),
          life: 0.34,
          maxLife: 0.34
        });
        addLocalParticles(CX, CY, poleColor(newPol), 10, 0.85);
        if (fromInput) {
          playSfx('tap');
        }
      }
    }

    function flipLocalPolarity() {
      if (!started || destroyed || !localArena) return;
      var nextPol = localArena.pol === POLE_N ? POLE_S : POLE_N;
      setArenaPolarity(localArena, nextPol, true);
      if (!isHost && typeof safeApi.sendAction === 'function') {
        try {
          safeApi.sendAction({ type: 'flip', pol: nextPol });
        } catch (_) {}
      }
    }

    function updateBotAI(arena, dt) {
      if (!arena.isBot) return;
      var profile = BOT_PROFILES[arena.difficulty] || BOT_PROFILES.normal;

      // Apply pending delayed flip if countdown expires
      if (arena.botFlipCountdown >= 0) {
        arena.botFlipCountdown -= dt;
        if (arena.botFlipCountdown <= 0) {
          arena.botFlipCountdown = -1;
          setArenaPolarity(arena, arena.botPendingPol, false);
        }
      }

      arena.botEvalTimer -= dt;
      if (arena.botEvalTimer > 0) return;
      arena.botEvalTimer = profile.evalInterval;

      var objs = arena.objects;
      if (objs.length === 0) return;

      var topMine = null;
      var topMineUrgency = -1;
      var topOrb = null;
      var topOrbPriority = -1;

      for (var k = 0; k < objs.length; k++) {
        var o = objs[k];
        var dx = o.x - CX;
        var dy = o.y - CY;
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r < 1) r = 1;
        var vIn = -(dx * o.vx + dy * o.vy) / r;

        if (o.kind === 'mine') {
          // Already blasted safely outward? No longer urgent
          if (vIn < profile.mineSafeOutV && r > profile.mineSafeOutR) continue;

          var isThreat = (r < profile.mineDangerR) || (r < profile.mineInwardR && vIn > 20);
          if (isThreat) {
            var timeEst = (r - (CORE_RADIUS + o.r)) / Math.max(22, vIn + 45);
            var urgency = (190 - r) * 2.2 + Math.max(0, vIn) * 1.45 + (1 / Math.max(0.12, timeEst)) * 42;
            if (r < 76) urgency *= 3.2;
            if (urgency > topMineUrgency) {
              topMineUrgency = urgency;
              topMine = o;
            }
          }
        } else {
          if (r < profile.orbFocusR) {
            var weight = o.kind === 'super' ? 2.25 : 1.15;
            var prio = (weight * 155) / (r + 20) + (vIn > 0 ? 0.5 : 0);
            if (prio > topOrbPriority) {
              topOrbPriority = prio;
              topOrb = o;
            }
          }
        }
      }

      var desiredPol = arena.pol;
      if (topMine) {
        // Hard bot has 0% mistake chance -> strict threat priority -> zero mines eaten!
        var ignoreMine = profile.mineMistakeChance > 0 && topOrb && (arena.botRng() < profile.mineMistakeChance);
        if (ignoreMine) {
          desiredPol = -topOrb.pol;
        } else {
          desiredPol = topMine.pol; // SAME polarity to strongly repel mine
        }
      } else if (topOrb) {
        desiredPol = -topOrb.pol; // OPPOSITE polarity to strongly attract gold orb
      }

      if (desiredPol !== arena.pol) {
        if (profile.flipDelayMax <= 0.02) {
          arena.botFlipCountdown = -1;
          setArenaPolarity(arena, desiredPol, false);
        } else if (arena.botPendingPol !== desiredPol || arena.botFlipCountdown < 0) {
          arena.botPendingPol = desiredPol;
          arena.botFlipCountdown = profile.flipDelayMin + arena.botRng() * (profile.flipDelayMax - profile.flipDelayMin);
        }
      }
    }

    function spawnDueObjects(arena, currentTime) {
      while (arena.spawnIdx < schedule.length && schedule[arena.spawnIdx].time <= currentTime) {
        var ev = schedule[arena.spawnIdx++];
        var radius = ev.kind === 'super' ? SUPER_RADIUS : (ev.kind === 'mine' ? MINE_RADIUS : ORB_RADIUS);
        arena.objects.push({
          id: ev.id,
          kind: ev.kind,
          pol: ev.pol,
          x: ev.x,
          y: ev.y,
          vx: ev.vx,
          vy: ev.vy,
          r: radius,
          age: 0,
          spin: (ev.id * 1.1) % (Math.PI * 2),
          minDist: 999,
          wasRepelled: false,
          sparkSent: false,
          trail: []
        });
      }
    }

    function triggerDeflectSpark(arena, obj) {
      if (obj.sparkSent) return;
      obj.sparkSent = true;
      arena.deflected++;

      if (isHost || arena.isLocal) {
        arena.score += PTS_DEFLECT;
        syncScoreToApi(arena);
      }

      var rival = pickRivalTarget(arena);
      if (arena.isLocal) {
        playSfx('combo');
        spawnPopup(clamp(obj.x, 48, 312), clamp(obj.y, 102, 412), '\u26a1 +' + PTS_DEFLECT + ' \u0130T\u0130LD\u0130!', COL_GOLD);
        spawnRivalSparkArc(obj.x, obj.y, rival, obj.pol);
      } else if (rival) {
        rival.sparkFlash = Math.max(rival.sparkFlash, 0.35);
      }
    }

    function handleCoreCollision(arena, obj) {
      if (obj.kind === 'mine') {
        arena.hitMines++;
        arena.combo = 0;
        arena.hitFlash = 0.45;
        if (isHost || arena.isLocal) {
          arena.score = Math.max(0, arena.score + PTS_MINE);
          syncScoreToApi(arena);
        }
        arena.cardDeltaText = String(PTS_MINE);
        arena.cardDeltaColor = COL_N;
        arena.cardDeltaTimer = 0.9;

        if (arena.isLocal) {
          arenaDamageFlash = 0.45;
          playSfx('bad');
          triggerShake(9);
          spawnBurst(obj.x, obj.y, COL_N, 16);
          addLocalParticles(obj.x, obj.y, '#FFFFFF', 8, 1.2);
          spawnPopup(CX, CY - 34, '-12 MAYIN!', COL_N);
        }
      } else {
        arena.caughtOrbs++;
        arena.combo++;
        if (arena.combo > arena.bestCombo) arena.bestCombo = arena.combo;
        arena.goodFlash = 0.35;

        var basePts = obj.kind === 'super' ? PTS_SUPER : PTS_ORB;
        var comboBonus = arena.combo >= 2 ? Math.min(6, (arena.combo - 1) * 2) : 0;
        var totalPts = basePts + comboBonus;

        if (isHost || arena.isLocal) {
          arena.score += totalPts;
          syncScoreToApi(arena);
        }
        arena.cardDeltaText = '+' + totalPts;
        arena.cardDeltaColor = obj.kind === 'super' ? COL_GOLD : COL_GREEN;
        arena.cardDeltaTimer = 0.9;

        if (arena.isLocal) {
          arenaGoodFlash = 0.25;
          playSfx(obj.kind === 'super' || arena.combo >= 3 ? 'combo' : 'good');
          spawnBurst(obj.x, obj.y, obj.kind === 'super' ? COL_GOLD : poleColor(obj.pol), obj.kind === 'super' ? 18 : 12);
          addLocalParticles(obj.x, obj.y, COL_GOLD_BRIGHT, 8, 1.0);
          var label = obj.kind === 'super'
            ? ('+' + totalPts + ' S\u00dcPER!')
            : (arena.combo >= 2 ? ('+' + totalPts + ' x' + arena.combo) : ('+' + totalPts));
          spawnPopup(CX, CY - 34, label, obj.kind === 'super' ? COL_GOLD : COL_GREEN);
        }
      }
    }

    function stepArenaPhysics(arena, dt) {
      if (arena.flipFlash > 0) arena.flipFlash = Math.max(0, arena.flipFlash - dt);
      if (arena.hitFlash > 0) arena.hitFlash = Math.max(0, arena.hitFlash - dt);
      if (arena.goodFlash > 0) arena.goodFlash = Math.max(0, arena.goodFlash - dt);
      if (arena.sparkFlash > 0) arena.sparkFlash = Math.max(0, arena.sparkFlash - dt);
      if (arena.cardDeltaTimer > 0) arena.cardDeltaTimer = Math.max(0, arena.cardDeltaTimer - dt);

      // Update bot AI if this arena is a bot and host is authoritative
      if (isHost && arena.isBot) {
        updateBotAI(arena, dt);
      }

      spawnDueObjects(arena, elapsed);

      var subDt = dt / SUBSTEPS;
      var dragFactor = Math.exp(-LINEAR_DRAG * subDt);
      var objs = arena.objects;

      for (var k = objs.length - 1; k >= 0; k--) {
        var o = objs[k];
        o.age += dt;
        o.spin += (o.kind === 'mine' ? 2.6 : 1.7) * dt;

        var removed = false;
        for (var s = 0; s < SUBSTEPS; s++) {
          var dx = o.x - CX;
          var dy = o.y - CY;
          var rSq = dx * dx + dy * dy;
          var r = Math.sqrt(rSq);
          if (r < 0.001) r = 0.001;
          var nx = dx / r;
          var ny = dy / r;

          if (r < o.minDist) o.minDist = r;

          // Real inverse-square magnetic force law: F = K / (r^2 + softening^2)
          var samePole = (o.pol === arena.pol);
          var dir = samePole ? 1 : -1; // Same repels (+), Opposite attracts (-)
          var mult = 1.0;
          if (samePole && o.kind === 'mine') mult = REPEL_MINE_BOOST;
          if (!samePole && o.kind !== 'mine') mult = ATTRACT_ORB_BOOST;

          var accel = (K_MAG * mult) / (rSq + SOFTENING_SQ);
          o.vx += nx * dir * accel * subDt;
          o.vy += ny * dir * accel * subDt;

          // Gentle velocity damping
          o.vx *= dragFactor;
          o.vy *= dragFactor;

          // Clamp speed
          var spdSq = o.vx * o.vx + o.vy * o.vy;
          if (spdSq > MAX_SPEED * MAX_SPEED) {
            var invSpd = MAX_SPEED / Math.sqrt(spdSq);
            o.vx *= invSpd;
            o.vy *= invSpd;
          }

          o.x += o.vx * subDt;
          o.y += o.vy * subDt;

          // Track active mine repulsion
          var vOut = (dx * o.vx + dy * o.vy) / r;
          if (o.kind === 'mine' && samePole && r < 116) {
            o.wasRepelled = true;
          }
          if (o.kind === 'mine' && o.wasRepelled && !o.sparkSent && o.minDist < 116 && r > 136 && vOut > 60) {
            triggerDeflectSpark(arena, o);
          }

          // Check collision with central magnetic disk
          var hitDist = CORE_RADIUS + o.r - 2;
          if (r <= hitDist) {
            handleCoreCollision(arena, o);
            objs.splice(k, 1);
            removed = true;
            break;
          }

          // Check arena outer containment boundary exit
          var pad = 22;
          var outOfBounds = (
            o.x < VIEW_X - pad || o.x > VIEW_X + VIEW_W + pad ||
            o.y < VIEW_Y - pad || o.y > VIEW_Y + VIEW_H + pad
          );
          if (outOfBounds && o.age > 0.35) {
            if (o.kind === 'mine' && o.wasRepelled && !o.sparkSent && o.minDist < 122 && vOut > 30) {
              triggerDeflectSpark(arena, o);
            }
            objs.splice(k, 1);
            removed = true;
            break;
          }
        }

        if (!removed) {
          if (o.age > MAX_OBJ_AGE) {
            objs.splice(k, 1);
            continue;
          }
          // Keep tiny motion trail for local arena visuals
          if (arena.isLocal) {
            o.trail.push({ x: o.x, y: o.y });
            if (o.trail.length > 5) o.trail.shift();
          }
        }
      }
    }

    function broadcastHostState() {
      if (!isHost || typeof safeApi.broadcastPublic !== 'function') return;
      var rows = [];
      for (var k = 0; k < arenas.length; k++) {
        var a = arenas[k];
        rows.push([
          a.id,
          a.pol,
          a.score,
          a.combo,
          a.deflected,
          Math.round(a.sparkFlash * 100)
        ]);
      }
      try {
        safeApi.broadcastPublic({
          type: 'mag_sync',
          t: Math.round(elapsed * 100) / 100,
          ps: rows
        });
      } catch (_) {}
    }

    // ==================== RENDERING HELPERS ====================

    function renderAvatarSafe(ctx, avatarId, x, y, size) {
      if (typeof safeApi.drawAvatar === 'function') {
        safeApi.drawAvatar(ctx, avatarId, Math.round(x), Math.round(y), Math.round(size));
        return;
      }
      ctx.save();
      ctx.fillStyle = COL_GOLD;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(size), Math.round(size));
      ctx.restore();
    }

    function getPhaseInfo() {
      if (elapsed < 14) {
        return { num: 1, name: 'FAZ 1', color: COL_S };
      }
      if (elapsed < 31) {
        return { num: 2, name: 'FAZ 2', color: COL_GOLD };
      }
      return { num: 3, name: 'A\u015eIRI Y\u00dcK', color: COL_N };
    }

    function renderTopBanner(ctx) {
      var curPol = localArena ? localArena.pol : POLE_N;
      var pCol = poleColor(curPol);
      var pDark = poleDark(curPol);
      var phase = getPhaseInfo();

      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#12152B', pCol, '#060710');

      // Left block: Active Polarity Indicator (x: 16..148, y: 16..62)
      drawBox(ctx, 16, 16, 132, 46, pDark, pCol, null);
      // Mini pole square icon
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(22, 22, 22, 22);
      ctx.fillStyle = pCol;
      ctx.fillRect(24, 24, 18, 18);
      drawText(ctx, poleLabel(curPol), 33, 33, 13, '#0B0C18', 'center', null);

      drawText(ctx, poleName(curPol), 95, 30, 12, '#FFFFFF', 'center', '#0B0C18');
      var ruleHint = curPol === POLE_N ? '\u00c7EK:S  \u0130T:N' : '\u00c7EK:N  \u0130T:S';
      drawText(ctx, ruleHint, 84, 49, 9.5, poleBright(curPol), 'center', '#0B0C18');

      // Center block: Lab Phase & Flux Progress (x: 152..242, y: 16..62)
      var phaseBorder = phaseBannerFlash > 0 ? '#FFFFFF' : phase.color;
      drawBox(ctx, 152, 16, 90, 46, '#171B36', phaseBorder, null);
      drawText(ctx, phase.name, 197, 30, 10.5, phase.color, 'center', '#0B0C18');

      // Mini progress bar
      var barX = 160;
      var barY = 44;
      var barW = 74;
      var barH = 10;
      ctx.fillStyle = '#090A14';
      ctx.fillRect(barX, barY, barW, barH);
      var ratio = clamp(remaining / duration, 0, 1);
      ctx.fillStyle = remaining <= 10 ? COL_N : phase.color;
      ctx.fillRect(barX + 2, barY + 2, Math.max(0, Math.round((barW - 4) * ratio)), barH - 4);
      // Pixel tick marks on bar
      ctx.fillStyle = 'rgba(11, 12, 24, 0.55)';
      ctx.fillRect(barX + 25, barY + 2, 2, barH - 4);
      ctx.fillRect(barX + 50, barY + 2, 2, barH - 4);

      // Right block: Combo & Deflected Sparks (x: 246..344, y: 16..62)
      var combo = localArena ? localArena.combo : 0;
      var deflected = localArena ? localArena.deflected : 0;
      var comboBorder = combo >= 3 ? COL_GOLD : (combo >= 2 ? COL_GREEN : '#3E4782');
      drawBox(ctx, 246, 16, 98, 46, '#171B36', comboBorder, null);
      var comboTxt = combo >= 2 ? ('KOMBO x' + combo) : ('SER\u0130: ' + combo);
      var comboCol = combo >= 3 ? COL_GOLD : (combo >= 2 ? COL_GREEN : '#B0B8E0');
      drawText(ctx, comboTxt, 295, 30, 11, comboCol, 'center', '#0B0C18');
      drawText(ctx, '\u26a1 \u0130TME: ' + deflected, 295, 49, 9.5, '#00F0FF', 'center', '#0B0C18');
    }

    function drawLabBackground(ctx, curPol) {
      var pCol = poleColor(curPol);

      // Crisp pixel-tiled lab floor
      pxTileTexture(ctx, VIEW_X, VIEW_Y, VIEW_W, VIEW_H, 'grid');

      // Subtle metallic floor tile grid overlay
      ctx.fillStyle = '#181E3D';
      var gx, gy;
      for (gx = VIEW_X + 24; gx < VIEW_X + VIEW_W; gx += 32) {
        ctx.fillRect(Math.round(gx), VIEW_Y, 2, VIEW_H);
      }
      for (gy = VIEW_Y + 24; gy < VIEW_Y + VIEW_H; gy += 32) {
        ctx.fillRect(VIEW_X, Math.round(gy), VIEW_W, 2);
      }
      // Subtle rivets at grid intersections
      ctx.fillStyle = '#252E59';
      for (gx = VIEW_X + 24; gx < VIEW_X + VIEW_W; gx += 64) {
        for (gy = VIEW_Y + 24; gy < VIEW_Y + VIEW_H; gy += 64) {
          ctx.fillRect(Math.round(gx) - 1, Math.round(gy) - 1, 4, 4);
        }
      }

      // Faint giant watermark of active polarity in background
      ctx.save();
      ctx.globalAlpha = 0.08 + (localArena && localArena.flipFlash > 0 ? localArena.flipFlash * 0.25 : 0);
      drawText(ctx, poleLabel(curPol), Math.round(CX), Math.round(CY) + 4, 150, pCol, 'center', null);
      ctx.restore();

      // Concentric stepped pixel magnetic flux rings (animated dashed arc segments)
      var ringPhase = (animTime * 28) % 36;
      var radii = [56, 98, 140];
      var segCounts = [12, 16, 20];
      var ringCol = curPol === POLE_N ? COL_N : COL_S;
      ctx.save();
      ctx.globalAlpha = 0.24;
      for (var rIdx = 0; rIdx < radii.length; rIdx++) {
        var rr = radii[rIdx];
        var segs = segCounts[rIdx];
        var stepAng = (Math.PI * 2) / segs;
        var dashSpan = stepAng * 0.48;
        var rotOff = animTime * (curPol === POLE_N ? 0.32 : -0.32) * (rIdx === 1 ? -0.8 : 1);
        for (var si = 0; si < segs; si++) {
          var a0 = rotOff + si * stepAng;
          pxArc(ctx, CX, CY, rr, a0, a0 + dashSpan, ringCol, 2);
        }
      }
      ctx.restore();

      // Subtle expanding ambient magnetic wave (stepped pixel circle)
      var waveR = Math.round(34 + (ringPhase / 36) * 116);
      var waveAlpha = (1 - ringPhase / 36) * 0.18;
      ctx.save();
      ctx.globalAlpha = waveAlpha;
      pxStrokeCircle(ctx, CX, CY, waveR, pCol, 2);
      ctx.restore();

      // 8 directional magnetic flux pips orbiting core
      for (var d = 0; d < 8; d++) {
        var ang = (Math.PI * 2 * d) / 8 + animTime * (curPol === POLE_N ? 0.35 : -0.35);
        var px = Math.round(CX + Math.cos(ang) * 76);
        var py = Math.round(CY + Math.sin(ang) * 76);
        ctx.fillStyle = pCol;
        ctx.globalAlpha = 0.38;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      // 4 Corner Tesla Coil Pylons
      for (var c = 0; c < COIL_POSITIONS.length; c++) {
        var cp = COIL_POSITIONS[c];
        var cpx = Math.round(cp.x);
        var cpy = Math.round(cp.y);
        // Base steel mount
        ctx.fillStyle = '#121024';
        ctx.fillRect(cpx - 13, cpy - 13, 26, 26);
        ctx.fillStyle = '#2B3258';
        ctx.fillRect(cpx - 11, cpy - 11, 22, 22);
        // Copper coil rings
        ctx.fillStyle = '#C87533';
        ctx.fillRect(cpx - 8, cpy - 8, 16, 16);
        ctx.fillStyle = '#FF9E44';
        ctx.fillRect(cpx - 6, cpy - 6, 12, 12);
        // Glowing polarity capacitor orb
        var glowPulse = 0.65 + 0.35 * Math.sin(animTime * 6 + c * 1.5);
        ctx.fillStyle = pCol;
        ctx.globalAlpha = glowPulse;
        ctx.fillRect(cpx - 4, cpy - 4, 8, 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cpx - 2, cpy - 2, 4, 4);
        ctx.globalAlpha = 1;
      }

      // Arena damage / good subtle border wash
      if (arenaDamageFlash > 0) {
        ctx.fillStyle = 'rgba(255, 51, 102, ' + (arenaDamageFlash * 0.42).toFixed(3) + ')';
        ctx.fillRect(VIEW_X, VIEW_Y, VIEW_W, VIEW_H);
      } else if (arenaGoodFlash > 0) {
        ctx.fillStyle = 'rgba(255, 230, 0, ' + (arenaGoodFlash * 0.16).toFixed(3) + ')';
        ctx.fillRect(VIEW_X, VIEW_Y, VIEW_W, VIEW_H);
      }
    }

    function drawSpawnTelegraphs(ctx) {
      if (!started || !localArena) return;
      // Show subtle pulsing edge indicators for objects spawning within next 0.55s
      for (var idx = localArena.spawnIdx; idx < schedule.length; idx++) {
        var ev = schedule[idx];
        var dtAhead = ev.time - elapsed;
        if (dtAhead > 0.55) break;
        if (dtAhead < 0) continue;

        var progress = 1 - dtAhead / 0.55;
        var blink = Math.sin(animTime * 28) > -0.2;
        if (!blink) continue;

        var ex = clamp(ev.x, VIEW_X + 10, VIEW_X + VIEW_W - 10);
        var ey = clamp(ev.y, VIEW_Y + 10, VIEW_Y + VIEW_H - 10);
        var col = ev.kind === 'mine' ? COL_N : (ev.kind === 'super' ? COL_GOLD : poleColor(ev.pol));
        var sz = Math.round(6 + progress * 6);

        ctx.save();
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(Math.round(ex - sz * 0.5) - 2, Math.round(ey - sz * 0.5) - 2, sz + 4, sz + 4);
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(ex - sz * 0.5), Math.round(ey - sz * 0.5), sz, sz);
        ctx.restore();
      }
    }

    function drawMagneticTethers(ctx, objs, curPol) {
      for (var k = 0; k < objs.length; k++) {
        var o = objs[k];
        var dx = o.x - CX;
        var dy = o.y - CY;
        var r = Math.sqrt(dx * dx + dy * dy);
        if (r > 150 || r < CORE_RADIUS + 4) continue;

        var samePole = (o.pol === curPol);
        var strength = clamp(1 - (r - 36) / 114, 0.15, 1);

        ctx.save();
        if (!samePole) {
          // ATTRACT tether: crisp pixel energy beads streaming toward core
          var tetherCol = o.kind === 'mine' ? COL_N : COL_GOLD;
          var beadSize = o.kind === 'super' ? 4 : 2;
          var stepDist = 10;
          var scrollOff = (animTime * 68) % stepDist;
          ctx.fillStyle = tetherCol;
          ctx.globalAlpha = 0.28 + strength * 0.55;
          for (var dist = r - scrollOff; dist > CORE_RADIUS + 4; dist -= stepDist) {
            var frac = dist / r;
            var bx = Math.round(CX + dx * frac);
            var by = Math.round(CY + dy * frac);
            ctx.fillRect(bx - Math.floor(beadSize * 0.5), by - Math.floor(beadSize * 0.5), beadSize, beadSize);
          }
        } else {
          // REPEL shield arc: bright stepped pixel chevron pushing object away from core
          var ang = Math.atan2(dy, dx);
          var arcR = Math.round(Math.max(CORE_RADIUS + 8, r - o.r - 8));
          ctx.globalAlpha = 0.35 + strength * 0.55;
          pxArc(ctx, CX, CY, arcR, ang - 0.28, ang + 0.28, poleColor(curPol), 4);

          // Second inner push wave when very close
          if (r < 96) {
            pxArc(ctx, CX, CY, Math.round(Math.max(CORE_RADIUS + 5, arcR - 7)), ang - 0.22, ang + 0.22, '#FFFFFF', 2);
          }
        }
        ctx.restore();
      }
    }

    function drawGoldOrb(ctx, x, y, r, pol, isSuper, spin) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var pCol = poleColor(pol);
      var pBright = poleBright(pol);

      ctx.save();

      // Grounded stepped pixel contact shadow
      pxContactShadow(ctx, rx, ry + Math.round(r) + 2, Math.round(r * 0.85), Math.max(4, Math.round(r * 0.3)));

      // Super orb rotating pixel star rays
      if (isSuper) {
        var rayLen = r + 7 + Math.sin(animTime * 10 + spin) * 2;
        for (var a = 0; a < 4; a++) {
          var ra = spin * 0.8 + (Math.PI * a) / 2;
          pxLine(
            ctx,
            rx + Math.cos(ra) * (r - 2),
            ry + Math.sin(ra) * (r - 2),
            rx + Math.cos(ra) * rayLen,
            ry + Math.sin(ra) * rayLen,
            COL_GOLD,
            2
          );
        }
      }

      // Outer polarity ring (glowing N red or S cyan with selective dark outline)
      pxFillCircle(ctx, rx, ry, r + 3, pCol, '#121024', pBright);

      // Golden energy body with inner dark pixel frame
      pxFillCircle(ctx, rx, ry, r - 1, isSuper ? COL_SUPER : COL_GOLD_DARK, '#121024', null);
      pxFillCircle(ctx, rx - 1, ry - 1, Math.max(2, r - 4), COL_GOLD, null, isSuper ? '#FFFFFF' : COL_GOLD_BRIGHT);

      // Specular pixel highlight
      ctx.fillStyle = isSuper ? '#FFFFFF' : COL_GOLD_BRIGHT;
      ctx.fillRect(rx - Math.round(r * 0.45), ry - Math.round(r * 0.52), 4, 4);

      // High-contrast polarity letter badge in center
      ctx.fillStyle = '#121024';
      ctx.fillRect(rx - 6, ry - 6, 12, 12);
      ctx.fillStyle = pCol;
      ctx.fillRect(rx - 5, ry - 5, 10, 10);
      drawText(ctx, poleLabel(pol), rx, ry, 9.5, '#121024', 'center', null);

      // Super crown glint
      if (isSuper) {
        ctx.fillStyle = pBright;
        ctx.fillRect(rx - 2, ry - Math.round(r) - 5, 4, 3);
      }

      ctx.restore();
    }

    function drawPlasmaMine(ctx, x, y, r, pol, spin) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var pCol = poleColor(pol);
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 11 + spin);

      ctx.save();

      // Grounded stepped pixel contact shadow
      pxContactShadow(ctx, rx, ry + Math.round(r) + 2, Math.round(r * 0.9), Math.max(4, Math.round(r * 0.32)));

      // 8 rotating sharp pixel-stepped plasma spikes
      for (var s = 0; s < 8; s++) {
        var ang = spin + (Math.PI * 2 * s) / 8;
        var baseX = rx + Math.cos(ang) * (r - 2);
        var baseY = ry + Math.sin(ang) * (r - 2);
        var tipX = rx + Math.cos(ang) * (r + 6);
        var tipY = ry + Math.sin(ang) * (r + 6);
        var spikeCol = s % 2 === 0 ? pCol : '#B8C0E0';

        pxLine(ctx, baseX, baseY, tipX, tipY, '#121024', 4);
        pxLine(ctx, baseX, baseY, tipX, tipY, spikeCol, 2);
      }

      // Dark steel hazard shell with crisp pixel outline & bevel
      pxFillCircle(ctx, rx, ry, r, '#1D213B', '#121024', '#3E4782');

      // Pulsing inner polarity ring
      pxStrokeCircle(ctx, rx, ry, Math.max(3, r - 3), pCol, 2);

      // Dark hazard core + bold N/S label
      pxFillCircle(ctx, rx, ry, Math.max(2, r - 5), pulse > 0.55 ? poleDark(pol) : '#121024', null, null);

      drawText(ctx, poleLabel(pol), rx, ry, 11, pCol, 'center', '#121024');

      ctx.restore();
    }

    function drawCentralMagnet(ctx) {
      var curPol = localArena ? localArena.pol : POLE_N;
      var pCol = poleColor(curPol);
      var pBright = poleBright(curPol);
      var pDark = poleDark(curPol);

      var pulseBoost = corePulse * 5;
      var coreR = Math.round(CORE_RADIUS + pulseBoost * 0.35);

      ctx.save();

      // Ordered 4x4 Bayer radial dither magnetic aura glow
      pxDitherRadial(ctx, CX, CY, Math.round(coreR + 14 + Math.sin(animTime * 6) * 2), pCol, 0.42);

      // Grounded stepped contact shadow beneath magnet housing
      pxContactShadow(ctx, CX, CY + coreR + 2, Math.round(coreR * 0.92), 7);

      // 4 rotating steel clamp brackets around the magnet disk
      for (var b = 0; b < 4; b++) {
        var ba = animTime * (curPol === POLE_N ? 1.2 : -1.2) + (Math.PI * b) / 2;
        var bx = Math.round(CX + Math.cos(ba) * (coreR + 3));
        var by = Math.round(CY + Math.sin(ba) * (coreR + 3));
        ctx.fillStyle = '#121024';
        ctx.fillRect(bx - 5, by - 5, 10, 10);
        ctx.fillStyle = pBright;
        ctx.fillRect(bx - 3, by - 3, 6, 6);
      }

      // Outer colored metallic rim with dark pixel outline & sunlit rim highlight
      pxFillCircle(ctx, CX, CY, coreR + 1, pCol, '#121024', pBright);

      // Inner dark chamber housing
      pxFillCircle(ctx, CX, CY, coreR - 4, pDark, '#121024', null);

      // Subtle inner stepped highlight arc
      pxArc(ctx, CX, CY, coreR - 2, -Math.PI * 0.85, -Math.PI * 0.15, pBright, 2);

      // Draw local player's pixel avatar neatly centered inside top portion of magnet
      if (localArena) {
        renderAvatarSafe(ctx, localArena.avatarId, Math.round(CX - 11), Math.round(CY - 16), 22);
      }

      // Crisp high-contrast N / S polarity pill docked on bottom of core
      var pillW = 28;
      var pillH = 16;
      var pillX = Math.round(CX - pillW * 0.5);
      var pillY = Math.round(CY + 8);
      ctx.fillStyle = '#121024';
      ctx.fillRect(pillX - 2, pillY - 2, pillW + 4, pillH + 4);
      ctx.fillStyle = pCol;
      ctx.fillRect(pillX, pillY, pillW, pillH);
      drawText(ctx, poleLabel(curPol), Math.round(CX), Math.round(pillY + pillH * 0.5), 12, '#121024', 'center', null);

      ctx.restore();
    }

    function renderArena(ctx) {
      var curPol = localArena ? localArena.pol : POLE_N;
      var pCol = poleColor(curPol);

      // Outer containment frame
      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#0D1022', pCol, '#060710');

      ctx.save();
      ctx.beginPath();
      ctx.rect(VIEW_X, VIEW_Y, VIEW_W, VIEW_H);
      ctx.clip();

      drawLabBackground(ctx, curPol);
      drawSpawnTelegraphs(ctx);

      // Expanding polarity flip shockwaves (stepped pixel circle)
      for (var w = 0; w < shockwaves.length; w++) {
        var sw = shockwaves[w];
        var alpha = clamp(sw.life / sw.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        pxStrokeCircle(ctx, Math.round(sw.x), Math.round(sw.y), Math.round(sw.r), sw.color, Math.max(2, Math.round(4 * alpha + 1)));
        ctx.restore();
      }

      // Active objects (or preview idle objects before start)
      var listToDraw = [];
      if (started && localArena) {
        listToDraw = localArena.objects;
      } else {
        for (var p = 0; p < previewObjects.length; p++) {
          var po = previewObjects[p];
          var ang = po.angle + animTime * 0.35 * (p % 2 === 0 ? 1 : -1);
          listToDraw.push({
            kind: po.kind,
            pol: po.pol,
            x: CX + Math.cos(ang) * po.dist,
            y: CY + Math.sin(ang) * po.dist,
            r: po.kind === 'super' ? SUPER_RADIUS : (po.kind === 'mine' ? MINE_RADIUS : ORB_RADIUS),
            spin: animTime * 1.8 + p,
            trail: []
          });
        }
      }

      // Magnetic pull/push field tethers behind entities
      drawMagneticTethers(ctx, listToDraw, curPol);

      // Central magnet disk
      drawCentralMagnet(ctx);

      // Render trails & entities
      for (var k = 0; k < listToDraw.length; k++) {
        var o = listToDraw[k];
        if (o.trail && o.trail.length > 1) {
          for (var t = 0; t < o.trail.length; t++) {
            var tp = o.trail[t];
            var ta = ((t + 1) / o.trail.length) * 0.32;
            ctx.fillStyle = o.kind === 'mine' ? poleColor(o.pol) : COL_GOLD;
            ctx.globalAlpha = ta;
            var ts = Math.max(3, Math.round(o.r * 0.45 * ((t + 1) / o.trail.length)));
            ctx.fillRect(Math.round(tp.x - ts * 0.5), Math.round(tp.y - ts * 0.5), ts, ts);
          }
          ctx.globalAlpha = 1;
        }

        if (o.kind === 'mine') {
          drawPlasmaMine(ctx, o.x, o.y, o.r, o.pol, o.spin);
        } else {
          drawGoldOrb(ctx, o.x, o.y, o.r, o.pol, o.kind === 'super', o.spin);
        }
      }

      // Local arena pixel sparks
      for (var ptIdx = 0; ptIdx < localParticles.length; ptIdx++) {
        var pt = localParticles[ptIdx];
        var pAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(Math.round(pt.x - pt.size * 0.5) - 1, Math.round(pt.y - pt.size * 0.5) - 1, pt.size + 2, pt.size + 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size * 0.5), Math.round(pt.y - pt.size * 0.5), pt.size, pt.size);
        ctx.restore();
      }

      ctx.restore();
    }

    function renderFlipButton(ctx) {
      var curPol = localArena ? localArena.pol : POLE_N;
      var pCol = poleColor(curPol);
      var pBright = poleBright(curPol);
      var pressOffset = btnPressTimer > 0 ? 2 : 0;

      var bx = BTN_X;
      var by = BTN_Y + pressOffset;
      var bh = BTN_H - pressOffset;

      var btnBg = curPol === POLE_N ? '#2A1224' : '#0E2433';
      var btnBorder = btnPressTimer > 0 ? '#FFFFFF' : pCol;
      drawBox(ctx, bx, by, BTN_W, bh, btnBg, btnBorder, '#060710');

      // Left N indicator lamp (44x44 generous badge)
      var nActive = curPol === POLE_N;
      drawBox(
        ctx,
        bx + 12,
        by + 11,
        46,
        44,
        nActive ? COL_N : COL_N_DIM,
        nActive ? '#FFFFFF' : '#5E2439',
        null
      );
      drawText(ctx, 'N', bx + 35, by + 33, 22, nActive ? '#0B0C18' : '#8A4860', 'center', null);

      // Right S indicator lamp (44x44 generous badge)
      var sActive = curPol === POLE_S;
      drawBox(
        ctx,
        bx + BTN_W - 58,
        by + 11,
        46,
        44,
        sActive ? COL_S : COL_S_DIM,
        sActive ? '#FFFFFF' : '#1E5466',
        null
      );
      drawText(ctx, 'S', bx + BTN_W - 35, by + 33, 22, sActive ? '#0B0C18' : '#3C7A8C', 'center', null);

      // Center action label
      drawText(ctx, 'KUTUP \u00c7EV\u0130R (N \u21c4 S)', bx + BTN_W * 0.5, by + 25, 13.5, '#FFFFFF', 'center', '#0B0C18');
      drawText(ctx, 'DOKUN VEYA SPACE', bx + BTN_W * 0.5, by + 46, 9.5, pBright, 'center', '#0B0C18');
    }

    function renderScoreboardCards(ctx) {
      // Determine current rank order and max score for proportional score bars
      var sorted = arenas.slice().sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.seatIndex - b.seatIndex;
      });
      var rankById = {};
      var maxScore = 20;
      for (var r = 0; r < sorted.length; r++) {
        rankById[sorted[r].id] = r + 1;
        if (sorted[r].score > maxScore) maxScore = sorted[r].score;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP_X;
        var a = arenas[i];
        if (!a) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#101224', '#262C4D', '#060710');
          continue;
        }

        var jitterX = a.sparkFlash > 0 ? Math.round((Math.sin(animTime * 60 + i) * 2.2) * a.sparkFlash) : 0;
        var cardX = cx + jitterX;

        var borderCol = a.isLocal ? COL_GOLD : a.color;
        if (a.sparkFlash > 0 && Math.floor(animTime * 22) % 2 === 0) {
          borderCol = '#FFFFFF';
        } else if (a.hitFlash > 0) {
          borderCol = COL_N;
        }

        var fillCol = a.isLocal ? '#1D2142' : '#141730';
        if (a.sparkFlash > 0) fillCol = '#232852';

        drawBox(ctx, cardX, CARD_Y, CARD_W, CARD_H, fillCol, borderCol, '#060710');

        // Top row: Rank pill on left, Live Polarity badge on right
        var rk = rankById[a.id] || (i + 1);
        var rkCol = rk === 1 ? COL_GOLD : (rk === 2 ? '#DCE2FF' : '#9AA4D2');
        drawText(ctx, '#' + rk, cardX + 18, CARD_Y + 15, 10, rkCol, 'center', '#0B0C18');

        // Live polarity mini indicator pill
        var pCol = poleColor(a.pol);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(cardX + 54, CARD_Y + 8, 20, 14);
        ctx.fillStyle = pCol;
        ctx.fillRect(cardX + 55, CARD_Y + 9, 18, 12);
        drawText(ctx, poleLabel(a.pol), cardX + 64, CARD_Y + 15.5, 9.5, '#0B0C18', 'center', null);

        // Player Avatar (always p.avatarId)
        renderAvatarSafe(ctx, a.avatarId, cardX + 27, CARD_Y + 25, 28);

        // Truncated name (max 7 chars)
        var shortName = a.name.slice(0, 7);
        drawText(ctx, shortName, cardX + 41, CARD_Y + 64, 10, a.isLocal ? COL_GOLD : '#F4F6FF', 'center', '#0B0C18');

        // Live Score
        drawText(ctx, String(a.score), cardX + 41, CARD_Y + 83, 15, '#FFFFFF', 'center', '#0B0C18');

        // Mini score delta indicator
        if (a.cardDeltaTimer > 0 && a.cardDeltaText) {
          drawText(ctx, a.cardDeltaText, cardX + 65, CARD_Y + 42, 9.5, a.cardDeltaColor, 'center', '#0B0C18');
        }

        // Bottom Score Progress Bar (receives electric spark zaps!)
        var sbX = cardX + 8;
        var sbY = CARD_Y + 95;
        var sbW = CARD_W - 16;
        var sbH = 10;
        ctx.fillStyle = '#090A14';
        ctx.fillRect(sbX, sbY, sbW, sbH);
        var pct = clamp(a.score / maxScore, 0, 1);
        ctx.fillStyle = a.sparkFlash > 0 ? COL_GOLD : a.color;
        ctx.fillRect(sbX + 2, sbY + 2, Math.max(0, Math.round((sbW - 4) * pct)), sbH - 4);

        // Electric spark crackle directly across score bar when zapped by a repelled mine
        if (a.sparkFlash > 0) {
          ctx.save();
          var zapCol = Math.floor(animTime * 28) % 2 === 0 ? COL_GOLD : COL_S;
          var zUp = Math.sin(animTime * 50) > 0;
          var zPts = [
            { x: sbX, y: sbY + 5 },
            { x: sbX + 16, y: sbY + (zUp ? 1 : 9) },
            { x: sbX + 34, y: sbY + (zUp ? 9 : 1) },
            { x: sbX + 52, y: sbY + (zUp ? 2 : 8) },
            { x: sbX + sbW, y: sbY + 5 }
          ];
          for (var zi = 1; zi < zPts.length; zi++) {
            pxLine(ctx, zPts[zi - 1].x, zPts[zi - 1].y, zPts[zi].x, zPts[zi].y, zapCol, 2);
          }
          drawText(ctx, '\u26a1', cardX + 14, CARD_Y + 42, 12, COL_GOLD, 'center', '#121024');
          ctx.restore();
        }
      }
    }

    function renderSparkArcs(ctx) {
      for (var i = 0; i < sparkArcs.length; i++) {
        var arc = sparkArcs[i];
        var alpha = clamp(arc.life / arc.maxLife, 0, 1);
        var pts = arc.pts;
        if (pts.length < 2) continue;

        ctx.save();
        ctx.globalAlpha = alpha;
        // Outer colored electric pixel glow
        for (var j = 1; j < pts.length; j++) {
          pxLine(ctx, pts[j - 1].x, pts[j - 1].y, pts[j].x, pts[j].y, arc.color, 6);
        }
        // Mid gold pixel bolt
        for (var j2 = 1; j2 < pts.length; j2++) {
          pxLine(ctx, pts[j2 - 1].x, pts[j2 - 1].y, pts[j2].x, pts[j2].y, arc.accent, 4);
        }
        // Inner white-hot pixel core
        for (var j3 = 1; j3 < pts.length; j3++) {
          pxLine(ctx, pts[j3 - 1].x, pts[j3 - 1].y, pts[j3].x, pts[j3].y, '#FFFFFF', 2);
        }

        // Spark flash starburst at target score bar
        var r = Math.round(8 + (1 - alpha) * 10);
        ctx.fillStyle = COL_GOLD;
        ctx.fillRect(Math.round(arc.destX - r * 0.5), Math.round(arc.destY) - 2, r, 4);
        ctx.fillRect(Math.round(arc.destX) - 2, Math.round(arc.destY - r * 0.5), 4, r);
        ctx.restore();
      }
    }

    // ==================== GAME INSTANCE LIFECYCLE ====================

    return {
      start: function () {
        started = true;
        elapsed = 0;
        remaining = duration;
        syncAccum = 0;
        lastPhase = 1;
        for (var k = 0; k < arenas.length; k++) {
          var a = arenas[k];
          a.pol = POLE_N;
          a.score = 0;
          a.combo = 0;
          a.bestCombo = 0;
          a.deflected = 0;
          a.caughtOrbs = 0;
          a.hitMines = 0;
          a.spawnIdx = 0;
          a.objects = [];
          a.botEvalTimer = 0.05;
          a.botPendingPol = POLE_N;
          a.botFlipCountdown = -1;
          syncScoreToApi(a);
        }
      },

      update: function (dt, timeLeft) {
        if (destroyed) return;
        var safeDt = clamp(Number(dt) || 0.016, 0.001, 0.05);
        animTime += safeDt;

        if (!started) return;

        elapsed += safeDt;
        if (typeof timeLeft === 'number' && !isNaN(timeLeft)) {
          remaining = Math.max(0, timeLeft);
        } else {
          remaining = Math.max(0, duration - elapsed);
        }

        // Phase transition flair
        var curPhase = getPhaseInfo().num;
        if (curPhase !== lastPhase) {
          lastPhase = curPhase;
          phaseBannerFlash = 0.65;
          if (curPhase === 3) {
            playSfx('combo');
            spawnPopup(CX, 118, '\u26a1 A\u015eIRI Y\u00dcK!', COL_N);
          } else if (curPhase === 2) {
            playSfx('tick');
            spawnPopup(CX, 118, 'MANYET\u0130K AKI!', COL_GOLD);
          }
        }

        // Update UI timers
        if (btnPressTimer > 0) btnPressTimer = Math.max(0, btnPressTimer - safeDt);
        if (corePulse > 0) corePulse = Math.max(0, corePulse - safeDt * 3.8);
        if (arenaDamageFlash > 0) arenaDamageFlash = Math.max(0, arenaDamageFlash - safeDt);
        if (arenaGoodFlash > 0) arenaGoodFlash = Math.max(0, arenaGoodFlash - safeDt);
        if (phaseBannerFlash > 0) phaseBannerFlash = Math.max(0, phaseBannerFlash - safeDt);

        // Update shockwaves
        for (var w = shockwaves.length - 1; w >= 0; w--) {
          var sw = shockwaves[w];
          sw.life -= safeDt;
          sw.r += ((sw.maxR - CORE_RADIUS) / sw.maxLife) * safeDt;
          if (sw.life <= 0) shockwaves.splice(w, 1);
        }

        // Update local particles
        for (var p = localParticles.length - 1; p >= 0; p--) {
          var pt = localParticles[p];
          pt.x += pt.vx * safeDt;
          pt.y += pt.vy * safeDt;
          pt.vx *= Math.exp(-3.2 * safeDt);
          pt.vy *= Math.exp(-3.2 * safeDt);
          pt.life -= safeDt;
          if (pt.life <= 0) localParticles.splice(p, 1);
        }

        // Update rival lightning spark arcs
        for (var sa = sparkArcs.length - 1; sa >= 0; sa--) {
          sparkArcs[sa].life -= safeDt;
          if (sparkArcs[sa].life <= 0) sparkArcs.splice(sa, 1);
        }

        // Step physics for arenas
        if (isHost) {
          for (var i = 0; i < arenas.length; i++) {
            stepArenaPhysics(arenas[i], safeDt);
          }
          syncAccum += safeDt;
          if (syncAccum >= SYNC_INTERVAL) {
            syncAccum = 0;
            broadcastHostState();
          }
        } else {
          // Guest predicts its own local arena smoothly & updates rival timers
          for (var j = 0; j < arenas.length; j++) {
            var a = arenas[j];
            if (a.isLocal) {
              stepArenaPhysics(a, safeDt);
            } else {
              if (a.flipFlash > 0) a.flipFlash = Math.max(0, a.flipFlash - safeDt);
              if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - safeDt);
              if (a.goodFlash > 0) a.goodFlash = Math.max(0, a.goodFlash - safeDt);
              if (a.sparkFlash > 0) a.sparkFlash = Math.max(0, a.sparkFlash - safeDt);
              if (a.cardDeltaTimer > 0) a.cardDeltaTimer = Math.max(0, a.cardDeltaTimer - safeDt);
            }
          }
        }
      },

      render: function (ctx) {
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = COL_BG;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        renderTopBanner(ctx);
        renderArena(ctx);
        renderFlipButton(ctx);
        renderScoreboardCards(ctx);
        renderSparkArcs(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (!started || destroyed) return;
        if (playerId && localArena && playerId !== localArena.id) return;
        // Tap anywhere in the interactive playfield (arena or bottom flip button)
        if (x >= 10 && x <= 350 && y >= ARENA_Y && y <= BTN_Y + BTN_H) {
          flipLocalPolarity();
        }
      },

      onPointerMove: function (x, y, playerId) {
        void x;
        void y;
        void playerId;
      },

      onPointerUp: function (x, y, playerId) {
        void x;
        void y;
        void playerId;
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !started || destroyed || !action) return;
        var a = arenaById[playerId];
        if (!a || a.isBot) return;
        if (action.type === 'flip') {
          var targetPol = (action.pol === POLE_N || action.pol === POLE_S)
            ? action.pol
            : (a.pol === POLE_N ? POLE_S : POLE_N);
          setArenaPolarity(a, targetPol, false);
        }
      },

      onPrivateData: function (payload) {
        void payload;
      },

      onPublicData: function (payload) {
        if (isHost || !payload || payload.type !== 'mag_sync' || !Array.isArray(payload.ps)) return;
        var rows = payload.ps;
        for (var i = 0; i < rows.length; i++) {
          var row = rows[i];
          var a = arenaById[row[0]];
          if (!a) continue;
          var rPol = row[1] === POLE_S ? POLE_S : POLE_N;
          var rScore = Number(row[2]) || 0;
          var rCombo = Number(row[3]) || 0;
          var rDeflected = Number(row[4]) || 0;
          var rSpark = (Number(row[5]) || 0) / 100;

          if (!a.isLocal) {
            if (rScore !== a.score) {
              var diff = rScore - a.score;
              a.cardDeltaText = (diff > 0 ? '+' : '') + diff;
              a.cardDeltaColor = diff > 0 ? COL_GREEN : COL_N;
              a.cardDeltaTimer = 0.85;
              if (diff < 0) a.hitFlash = 0.4;
            }
            a.pol = rPol;
          }
          a.score = rScore;
          a.combo = rCombo;
          a.deflected = rDeflected;
          if (rSpark > a.sparkFlash) a.sparkFlash = rSpark;
          syncScoreToApi(a);
        }
      },

      onKeyDown: function (key) {
        if (!started || destroyed) return;
        if (key === ' ' || key === 'Enter' || key === 'ArrowUp' || key === 'ArrowDown' ||
            key === 'ArrowLeft' || key === 'ArrowRight' || key === 'w' || key === 'W' ||
            key === 's' || key === 'S') {
          if (heldKey !== key) {
            heldKey = key;
            flipLocalPolarity();
          }
        }
      },

      onKeyUp: function (key) {
        if (heldKey === key) {
          heldKey = null;
        }
      },

      destroy: function () {
        destroyed = true;
        heldKey = null;
      }
    };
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
