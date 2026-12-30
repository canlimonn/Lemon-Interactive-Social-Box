/* Lemon Interactive - Social Box
 * Mini Game 22: Projektor Avi (Asimetrik 1v3 - Gece Catisi)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'projektor-avi';
  var GAME_NUMBER = '22';
  var GAME_TITLE = 'Projekt\u00f6r Av\u0131';
  var GAME_GENRE = 'Refleks';
  var GAME_CATEGORY = 'Refleks';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = 'Bek\u00e7i \u0131\u015f\u0131k s\u00fcr\u00fckler, 3 G\u00f6lge veri \u00e7alar! Devre aras\u0131 roller de\u011fi\u015fir!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;
  var TWO_PI = Math.PI * 2;

  // Strict layout bounds: x:[10..350], y:[8..630]
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58;

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434;

  // Inner rooftop playable deck inside playfield
  var ROOF_X = 20;
  var ROOF_Y = 114;
  var ROOF_W = 320;
  var ROOF_H = 384;
  var ROOF_MIN_X = ROOF_X + 14;
  var ROOF_MAX_X = ROOF_X + ROOF_W - 14;
  var ROOF_MIN_Y = ROOF_Y + 14;
  var ROOF_MAX_Y = ROOF_Y + ROOF_H - 14;

  // Turret projector origin at top parapet center
  var TURRET_X = 180;
  var TURRET_Y = 110;

  // Bottom 4-player live scoreboard cards (x:10..350, y:514..626)
  var CARDS_X = 10;
  var CARDS_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_GAP = 4;

  // Core gameplay balance constants
  var HALFTIME_AT = 22.5;
  var HALFTIME_PAUSE = 1.35;
  var SPOTLIGHT_RADIUS = 48;
  var SHADOW_RADIUS = 13;
  var HUMAN_SPOT_SPEED = 245;
  var SHADOW_BASE_SPEED = 136;
  var SHADOW_SHIELD_SPEED = 172;
  var FREEZE_DURATION = 2.2;
  var POST_FREEZE_SHIELD = 2.1;

  // Terminal & scoring constants
  var TERMINAL_ZONE_R = 38;
  var TERMINAL_UPLOAD_TIME = 3.8;
  var TERMINAL_COOLDOWN = 3.2;
  var HACK_RATE_PER_SEC = 8; // +8/sn (awarded as +2 every 0.25s)
  var HACK_TICK_SEC = 0.25;
  var HACK_TICK_PTS = 2;
  var FULL_UPLOAD_BONUS = 20;
  var CATCH_WARDEN_PTS = 18;
  var CATCH_SHADOW_PENALTY = -5;

  // Palette (32-bit Modern Pixel Art - Hue-Shifted Indigo/Slate)
  var COL_BG = '#121024';
  var COL_PANEL = '#16142D';
  var COL_PANEL_ALT = '#1B1936';
  var COL_ROOF_A = '#16152E';
  var COL_ROOF_B = '#1B1A38';
  var COL_ROOF_LINE = '#121024';
  var COL_PARAPET = '#29325A';
  var COL_PARAPET_HI = '#42508A';
  var COL_BORDER = '#344070';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_RED = '#FF3366';
  var COL_MINT = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_WHITE = '#F4F6FF';
  var COL_MUTED = '#8A98C7';
  var COL_SHADOW = '#121024';

  // Bot difficulty tuning
  var WARDEN_BOT_CFG = {
    easy: {
      speed: 148,
      thinkInterval: 0.50,
      leadTime: 0.0,
      noise: 36,
      patrolBias: 0.35
    },
    normal: {
      speed: 182,
      thinkInterval: 0.30,
      leadTime: 0.14,
      noise: 18,
      patrolBias: 0.68
    },
    hard: {
      speed: 212,
      thinkInterval: 0.16,
      leadTime: 0.38,
      noise: 6,
      patrolBias: 1.0
    }
  };

  var SHADOW_BOT_CFG = {
    easy: {
      thinkInterval: 0.38,
      evadeDist: 102,
      speedMult: 0.90,
      jukeWeight: 0.15
    },
    normal: {
      thinkInterval: 0.20,
      evadeDist: 126,
      speedMult: 0.98,
      jukeWeight: 0.38
    },
    hard: {
      thinkInterval: 0.10,
      evadeDist: 148,
      speedMult: 1.03,
      jukeWeight: 0.62
    }
  };

  var TERMINAL_DEFS = [
    { id: 0, label: 'T1', x: 84, y: 186, color: COL_CYAN },
    { id: 1, label: 'T2', x: 276, y: 198, color: COL_MINT },
    { id: 2, label: 'T3', x: 180, y: 428, color: COL_PURPLE }
  ];

  var SHADOW_SPAWNS = [
    { x: 64, y: 454 },
    { x: 296, y: 454 },
    { x: 180, y: 150 },
    { x: 64, y: 296 }
  ];

  // Safe helpers for window.PixelArt & window.LemonBox (with pixel-staircase fallbacks)
  function getPixelScale() {
    return (window.PixelArt && window.PixelArt.PIXEL_SCALE) ? window.PixelArt.PIXEL_SCALE : 2;
  }

  function pxFillCircle(ctx, cx, cy, r, fillCol, outlineCol, rimHighlightCol) {
    var PA = window.PixelArt;
    if (PA && typeof PA.fillPixelCircle === 'function') {
      PA.fillPixelCircle(ctx, cx, cy, r, fillCol, outlineCol, rimHighlightCol);
      return;
    }
    var s = getPixelScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var r2 = gr * gr + Math.floor(gr * 0.45);
    ctx.fillStyle = fillCol || COL_CYAN;
    for (var dy = -gr; dy <= gr; dy++) {
      var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      ctx.fillRect((gx - maxDx) * s, (gy + dy) * s, (maxDx * 2 + 1) * s, s);
    }
    if (outlineCol) {
      pxStrokeCircle(ctx, cx, cy, r, outlineCol, s);
    }
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thicknessPx) {
    var PA = window.PixelArt;
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, cx, cy, r, col, thicknessPx);
      return;
    }
    var s = getPixelScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var tCells = Math.max(1, Math.round((thicknessPx || s) / s));
    var out2 = (gr + (tCells - 1) * 0.5 + 0.35) * (gr + (tCells - 1) * 0.5 + 0.35);
    var inR = Math.max(0, gr - (tCells + 1) * 0.5 - 0.15);
    var in2 = inR * inR;
    var b = Math.ceil(gr + tCells);
    ctx.fillStyle = col || COL_CYAN;
    for (var dy = -b; dy <= b; dy++) {
      for (var dx = -b; dx <= b; dx++) {
        var d2 = dx * dx + dy * dy;
        if (d2 <= out2 && d2 >= in2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxDrawContactShadow(ctx, cx, cy, rx, ry) {
    var PA = window.PixelArt;
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, cx, cy, rx, ry);
      return;
    }
    var s = getPixelScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(1, Math.round((rx || 12) / s));
    var gry = Math.max(1, Math.round((ry || 5) / s));
    ctx.fillStyle = '#1B1936';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function pxDrawArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx) {
    var PA = window.PixelArt;
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx);
      return;
    }
    var s = getPixelScale();
    var steps = Math.max(10, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var thick = Math.max(s, Math.round((thicknessPx || s) / s) * s);
    var half = Math.floor(thick / 2);
    ctx.fillStyle = col || COL_CYAN;
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, thick, thick);
    }
  }

  function pxDrawLine(ctx, x0, y0, x1, y1, col, thicknessPx) {
    var PA = window.PixelArt;
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, x0, y0, x1, y1, col, thicknessPx);
      return;
    }
    var s = getPixelScale();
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
    ctx.fillStyle = col || COL_WHITE;
    for (var g = 0; g < 1000; g++) {
      ctx.fillRect(gx0 * s - half, gy0 * s - half, thick, thick);
      if (gx0 === gx1 && gy0 === gy1) break;
      var e2 = err * 2;
      if (e2 > -dy) { err -= dy; gx0 += sx; }
      if (e2 < dx) { err += dx; gy0 += sy; }
    }
  }

  function pxFillDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var PA = window.PixelArt;
    if (PA && typeof PA.fillDitherBand === 'function') {
      PA.fillDitherBand(ctx, x, y, w, h, topCol, botCol);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var halfH = Math.round(rh * 0.5);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, halfH);
    ctx.fillStyle = botCol;
    ctx.fillRect(rx, ry + halfH, rw, rh - halfH);
  }

  function pxFillDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = window.PixelArt;
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, cx, cy, r, col, density);
      return;
    }
    ctx.save();
    ctx.globalAlpha = (ctx.globalAlpha || 1) * (density || 0.35);
    pxFillCircle(ctx, cx, cy, r, col, null, null);
    ctx.restore();
  }

  function pxFillTileTexture(ctx, x, y, w, h, tileName) {
    var PA = window.PixelArt;
    if (PA && typeof PA.fillTileTexture === 'function') {
      PA.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = COL_ROOF_A;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function pxDrawDashedCircle(ctx, cx, cy, r, col, thicknessPx, segCount) {
    var count = segCount || 12;
    var step = TWO_PI / count;
    var arcLen = step * 0.55;
    for (var i = 0; i < count; i++) {
      var a0 = i * step;
      pxDrawArc(ctx, cx, cy, r, a0, a0 + arcLen, col, thicknessPx);
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var PA = window.PixelArt;
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
      return;
    }
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var bw = 2;
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || COL_BORDER;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || COL_PANEL_ALT;
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, rh - bw * 2);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, rx, ry, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 14);
    ctx.save();
    ctx.font = '900 ' + px + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    var str = String(text);
    if (outline) {
      var off = Math.max(2, Math.round(px * 0.12));
      ctx.fillStyle = outline;
      ctx.fillText(str, rx - off, ry);
      ctx.fillText(str, rx + off, ry);
      ctx.fillText(str, rx, ry - off);
      ctx.fillText(str, rx, ry + off);
    }
    ctx.fillStyle = color || COL_WHITE;
    ctx.fillText(str, rx, ry);
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function dist(ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function createInstance(api) {
    var destroyed = false;
    var active = false;
    var elapsed = 0;
    var timeRemaining = (api && typeof api.duration === 'number') ? api.duration : GAME_DURATION;

    var half = 1;
    var halftimeDone = false;
    var halftimeTimer = 0;
    var wardenIdHalf1 = '';
    var wardenIdHalf2 = '';
    var wardenId = '';

    // Spotlight state
    var spotX = 180;
    var spotY = 290;
    var spotTx = 180;
    var spotTy = 290;
    var spotVx = 0;
    var spotVy = 0;
    var spotLockFlash = 0;
    var pointerDown = false;

    // Network sync throttles
    var netMoveAccum = 0;
    var netBroadcastAccum = 0;
    var pendingEvents = [];

    // Entities & visual FX
    var actors = {}; // playerId -> actor object
    var terminals = [];
    var footprints = [];
    var alarmWaves = [];
    var dataBits = [];
    var stars = [];
    var buildings = [];

    // Bot AI persistent memory
    var wardenBotState = {
      thinkTimer: 0,
      patrolIdx: 0,
      lastTrackX: 180,
      lastTrackY: 290,
      lastTrackAge: 99,
      wardenStreak: 0
    };

    function rng() {
      if (api && typeof api.rng === 'function') {
        return api.rng();
      }
      return Math.random();
    }

    function getPlayers() {
      return (api && Array.isArray(api.players)) ? api.players : [];
    }

    function getLocalId() {
      if (api && api.localPlayerId) return api.localPlayerId;
      var ps = getPlayers();
      return ps.length ? ps[0].id : 'local-0';
    }

    function findPlayer(pid) {
      var ps = getPlayers();
      for (var i = 0; i < ps.length; i++) {
        if (ps[i].id === pid) return ps[i];
      }
      return null;
    }

    function isHostMode() {
      return !api || api.isHost !== false;
    }

    function getDifficulty(p) {
      if (!p || !p.difficulty) return 'normal';
      if (p.difficulty === 'easy' || p.difficulty === 'hard') return p.difficulty;
      return 'normal';
    }

    function initScenery() {
      stars = [];
      for (var i = 0; i < 24; i++) {
        stars.push({
          x: Math.round(18 + rng() * 324),
          y: Math.round(80 + rng() * 26),
          size: rng() < 0.25 ? 2 : 1,
          phase: rng() * TWO_PI
        });
      }

      buildings = [];
      var bx = 16;
      while (bx < 342) {
        var bw = 16 + Math.floor(rng() * 18);
        if (bx + bw > 344) bw = 344 - bx;
        var bh = 12 + Math.floor(rng() * 18);
        var winColor = rng() < 0.45 ? COL_YELLOW : (rng() < 0.5 ? COL_CYAN : COL_PURPLE);
        var wins = [];
        for (var wy = 4; wy < bh - 3; wy += 5) {
          for (var wx = 3; wx < bw - 3; wx += 5) {
            if (rng() < 0.42) {
              wins.push({ x: wx, y: wy });
            }
          }
        }
        buildings.push({
          x: bx,
          w: bw,
          h: bh,
          color: rng() < 0.5 ? '#141730' : '#181C3A',
          winColor: winColor,
          wins: wins
        });
        bx += bw + 2;
      }
    }

    function initTerminals() {
      terminals = [];
      for (var i = 0; i < TERMINAL_DEFS.length; i++) {
        var d = TERMINAL_DEFS[i];
        terminals.push({
          id: d.id,
          label: d.label,
          x: d.x,
          y: d.y,
          color: d.color,
          progress: 0,
          cooldown: 0,
          alarmPulse: 0,
          alarmWaveTimer: 0,
          activeHackers: 0,
          flashTimer: 0
        });
      }
    }

    function assignHalfRoles() {
      var ps = getPlayers();
      if (!ps.length) return;
      var localId = getLocalId();
      var humans = [];
      var bots = [];
      for (var i = 0; i < ps.length; i++) {
        if (ps[i].isBot) bots.push(ps[i]);
        else humans.push(ps[i]);
      }

      if (ps.length === 1) {
        wardenIdHalf1 = ps[0].id;
        wardenIdHalf2 = ps[0].id;
      } else if (humans.length === 1) {
        // Solo + bots: guarantee local player plays 1 half as Golge and 1 half as Bekci
        var chosenBot = bots.length ? bots[Math.floor(rng() * bots.length)] : ps[1];
        var localFirst = rng() < 0.45;
        if (localFirst) {
          wardenIdHalf1 = localId;
          wardenIdHalf2 = chosenBot.id;
        } else {
          wardenIdHalf1 = chosenBot.id;
          wardenIdHalf2 = localId;
        }
      } else {
        // Multiple humans online: pick 2 distinct players (prioritizing humans so local gets a turn)
        var idx1 = Math.floor(rng() * humans.length);
        var idx2 = (idx1 + 1) % humans.length;
        wardenIdHalf1 = humans[idx1].id;
        wardenIdHalf2 = humans[idx2].id;
      }

      wardenId = wardenIdHalf1;
    }

    function ensureActors() {
      var ps = getPlayers();
      var shadowSlot = 0;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        var existing = actors[p.id];
        var sp = SHADOW_SPAWNS[shadowSlot % SHADOW_SPAWNS.length];
        if (p.id !== wardenId) shadowSlot++;
        if (!existing) {
          actors[p.id] = {
            id: p.id,
            x: sp.x,
            y: sp.y,
            tx: sp.x,
            ty: sp.y,
            vx: 0,
            vy: 0,
            hasTarget: false,
            freezeTimer: 0,
            shieldTimer: 0,
            hackAccum: 0,
            hackingTermId: -1,
            stepDist: 0,
            footSide: 1,
            botThink: 0.08 + rng() * 0.25,
            botPrefTerm: i % 3,
            jukeSign: rng() < 0.5 ? 1 : -1,
            catches: 0,
            uploads: 0,
            flashTimer: 0,
            flashType: ''
          };
        }
      }
    }

    function resetPositionsForHalf() {
      var ps = getPlayers();
      var shadowSlot = 0;
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        var a = actors[p.id];
        if (!a) continue;
        var sp = SHADOW_SPAWNS[shadowSlot % SHADOW_SPAWNS.length];
        if (p.id !== wardenId) shadowSlot++;
        a.x = sp.x;
        a.y = sp.y;
        a.tx = sp.x;
        a.ty = sp.y;
        a.vx = 0;
        a.vy = 0;
        a.hasTarget = false;
        a.freezeTimer = 0;
        a.shieldTimer = 1.0; // short start protection
        a.hackAccum = 0;
        a.hackingTermId = -1;
        a.stepDist = 0;
        a.botThink = 0.05 + rng() * 0.15;
      }

      spotX = 180;
      spotY = 296;
      spotTx = 180;
      spotTy = 296;
      spotVx = 0;
      spotVy = 0;
      spotLockFlash = 0;
      footprints = [];
      alarmWaves = [];
      dataBits = [];

      wardenBotState.thinkTimer = 0.1;
      wardenBotState.patrolIdx = Math.floor(rng() * terminals.length);
      wardenBotState.lastTrackAge = 99;
      wardenBotState.wardenStreak = 0;

      for (var t = 0; t < terminals.length; t++) {
        terminals[t].progress = 0;
        terminals[t].cooldown = 0;
        terminals[t].alarmPulse = 0;
        terminals[t].activeHackers = 0;
      }
    }

    // Initialize immediately so render(ctx) looks complete during 3-2-1 countdown
    initScenery();
    initTerminals();
    assignHalfRoles();
    ensureActors();
    resetPositionsForHalf();

    function queueEvent(ev) {
      if (pendingEvents.length < 16) {
        pendingEvents.push(ev);
      }
    }

    function playFxEvent(ev) {
      if (!ev || !api) return;
      if (ev.kind === 'catch') {
        if (api.burst) api.burst(ev.x, ev.y, COL_YELLOW, 14);
        if (api.popup) api.popup(ev.x, ev.y - 16, '+18 YAKALA!', COL_YELLOW);
        if (api.popup) api.popup(ev.x, ev.y + 12, '-5 DONDU', COL_RED);
        if (api.shake) api.shake(7);
        if (api.sfx) {
          if (ev.victimId === getLocalId()) {
            if (api.sfx.bad) api.sfx.bad();
          } else if (ev.wardenId === getLocalId()) {
            if (api.sfx.combo) api.sfx.combo(ev.streak || 1);
            else if (api.sfx.good) api.sfx.good();
          } else {
            if (api.sfx.tap) api.sfx.tap();
          }
        }
      } else if (ev.kind === 'upload') {
        if (api.burst) api.burst(ev.x, ev.y, ev.color || COL_MINT, 18);
        if (api.popup) api.popup(ev.x, ev.y - 18, 'VER\u0130 +20!', ev.color || COL_MINT);
        if (api.shake) api.shake(5);
        if (api.sfx) {
          if (wardenId === getLocalId()) {
            if (api.sfx.bad) api.sfx.bad();
          } else {
            if (api.sfx.good) api.sfx.good();
          }
        }
      } else if (ev.kind === 'halftime') {
        if (api.shake) api.shake(6);
        if (api.burst) api.burst(180, 290, COL_YELLOW, 20);
        if (api.sfx && api.sfx.start) api.sfx.start();
      }
    }

    function addFootprint(x, y, vx, vy, color, side) {
      var len = Math.sqrt(vx * vx + vy * vy) || 1;
      var px = -vy / len;
      var py = vx / len;
      footprints.push({
        x: x + px * 4 * side,
        y: y + py * 4 * side,
        age: 0,
        maxAge: 2.5,
        color: color || COL_CYAN
      });
      if (footprints.length > 72) {
        footprints.shift();
      }
    }

    function spawnDataBit(tx, ty, ax, ay, color) {
      dataBits.push({
        x: tx + (rng() - 0.5) * 14,
        y: ty + (rng() - 0.5) * 14,
        tx: ax,
        ty: ay,
        t: 0,
        dur: 0.32 + rng() * 0.16,
        color: color
      });
      if (dataBits.length > 36) {
        dataBits.shift();
      }
    }

    function triggerHalftime() {
      halftimeDone = true;
      half = 2;
      halftimeTimer = HALFTIME_PAUSE;
      wardenId = wardenIdHalf2;
      resetPositionsForHalf();
      var ev = { kind: 'halftime' };
      playFxEvent(ev);
      queueEvent(ev);
    }

    function updateWardenBot(dt, wardenPlayer) {
      var diff = getDifficulty(wardenPlayer);
      var cfg = WARDEN_BOT_CFG[diff] || WARDEN_BOT_CFG.normal;
      var ps = getPlayers();

      wardenBotState.thinkTimer -= dt;
      wardenBotState.lastTrackAge += dt;

      if (wardenBotState.thinkTimer <= 0) {
        wardenBotState.thinkTimer = cfg.thinkInterval;

        var chosenX = spotTx;
        var chosenY = spotTy;
        var foundPriority = false;

        // 1. Check for directly spotted or very close non-frozen shadows
        var bestShadow = null;
        var bestShadowScore = 99999;
        for (var i = 0; i < ps.length; i++) {
          var p = ps[i];
          if (p.id === wardenId) continue;
          var a = actors[p.id];
          if (!a || a.freezeTimer > 0 || a.shieldTimer > 0.25) continue;
          var dSpot = dist(spotX, spotY, a.x, a.y);
          var sightRange = diff === 'hard' ? (SPOTLIGHT_RADIUS + 54) : (diff === 'normal' ? (SPOTLIGHT_RADIUS + 34) : (SPOTLIGHT_RADIUS + 20));
          if (dSpot < sightRange && dSpot < bestShadowScore) {
            bestShadowScore = dSpot;
            bestShadow = a;
          }
        }

        if (bestShadow) {
          // Hard bot predicts shadow escape velocity!
          chosenX = bestShadow.x + bestShadow.vx * cfg.leadTime;
          chosenY = bestShadow.y + bestShadow.vy * cfg.leadTime;
          wardenBotState.lastTrackX = chosenX;
          wardenBotState.lastTrackY = chosenY;
          wardenBotState.lastTrackAge = 0;
          foundPriority = true;
        }

        // 2. Check active data alarm terminals (high priority!)
        if (!foundPriority) {
          var bestTerm = null;
          var bestTermWeight = -999;
          for (var t = 0; t < terminals.length; t++) {
            var term = terminals[t];
            if (term.activeHackers > 0 && term.cooldown <= 0) {
              var dT = dist(spotX, spotY, term.x, term.y);
              var weight = term.progress * 140 + term.activeHackers * 60 - dT * 0.45;
              if (weight > bestTermWeight) {
                bestTermWeight = weight;
                bestTerm = term;
              }
            }
          }
          if (bestTerm) {
            // Hard bot anticipates escape direction away from spotlight toward roof center/flank
            if (diff === 'hard') {
              var ang = Math.atan2(bestTerm.y - spotY, bestTerm.x - spotX);
              chosenX = bestTerm.x + Math.cos(ang) * 16;
              chosenY = bestTerm.y + Math.sin(ang) * 16;
            } else {
              chosenX = bestTerm.x;
              chosenY = bestTerm.y;
            }
            wardenBotState.lastTrackX = chosenX;
            wardenBotState.lastTrackY = chosenY;
            wardenBotState.lastTrackAge = 0;
            foundPriority = true;
          }
        }

        // 3. Follow freshest glowing footprints
        if (!foundPriority && footprints.length > 0) {
          var bestFp = null;
          var bestFpScore = -999;
          for (var f = footprints.length - 1; f >= 0; f--) {
            var fp = footprints[f];
            if (fp.age > 1.7) continue;
            var dFp = dist(spotX, spotY, fp.x, fp.y);
            var scoreFp = (2.0 - fp.age) * 110 - dFp * 0.35;
            if (scoreFp > bestFpScore) {
              bestFpScore = scoreFp;
              bestFp = fp;
            }
          }
          if (bestFp) {
            chosenX = bestFp.x;
            chosenY = bestFp.y;
            // Hard bot extrapolates footprint trail direction
            if (diff === 'hard' && footprints.length >= 2) {
              var prevFp = footprints[Math.max(0, footprints.length - 3)];
              var fdx = bestFp.x - prevFp.x;
              var fdy = bestFp.y - prevFp.y;
              var flen = Math.sqrt(fdx * fdx + fdy * fdy);
              if (flen > 6 && flen < 80) {
                chosenX += (fdx / flen) * 28;
                chosenY += (fdy / flen) * 28;
              }
            }
            foundPriority = true;
          }
        }

        // 4. Systematic terminal patrol (especially for Hard / Normal)
        if (!foundPriority) {
          var patrolTerm = terminals[wardenBotState.patrolIdx % terminals.length];
          if (dist(spotX, spotY, patrolTerm.x, patrolTerm.y) < 34 || patrolTerm.cooldown > 1.5) {
            wardenBotState.patrolIdx = (wardenBotState.patrolIdx + 1) % terminals.length;
            patrolTerm = terminals[wardenBotState.patrolIdx];
          }
          if (rng() < cfg.patrolBias) {
            chosenX = patrolTerm.x;
            chosenY = patrolTerm.y;
          } else {
            chosenX = ROOF_MIN_X + rng() * (ROOF_MAX_X - ROOF_MIN_X);
            chosenY = ROOF_MIN_Y + rng() * (ROOF_MAX_Y - ROOF_MIN_Y);
          }
        }

        if (cfg.noise > 0) {
          chosenX += (rng() - 0.5) * cfg.noise * 2;
          chosenY += (rng() - 0.5) * cfg.noise * 2;
        }

        spotTx = clamp(chosenX, ROOF_MIN_X, ROOF_MAX_X);
        spotTy = clamp(chosenY, ROOF_MIN_Y, ROOF_MAX_Y);
      }
    }

    function updateShadowBot(dt, p, a) {
      var diff = getDifficulty(p);
      var cfg = SHADOW_BOT_CFG[diff] || SHADOW_BOT_CFG.normal;
      var dSpot = dist(a.x, a.y, spotX, spotY);

      // Check if spotlight is heading directly toward this shadow
      var spotSpeed = Math.sqrt(spotVx * spotVx + spotVy * spotVy);
      var closingIn = false;
      if (spotSpeed > 25 && dSpot < cfg.evadeDist + 40) {
        var toShadowX = (a.x - spotX) / (dSpot || 1);
        var toShadowY = (a.y - spotY) / (dSpot || 1);
        var dot = (spotVx / spotSpeed) * toShadowX + (spotVy / spotSpeed) * toShadowY;
        if (dot > 0.55) closingIn = true;
      }

      a.botThink -= dt;
      if (a.botThink > 0 && !(dSpot < cfg.evadeDist * 0.82)) return;
      a.botThink = cfg.thinkInterval;

      // Evasion mode when spotlight gets close (and shadow is not shielded)
      if ((dSpot < cfg.evadeDist || closingIn) && a.shieldTimer <= 0.15) {
        var awayX = a.x - spotX;
        var awayY = a.y - spotY;
        var awayLen = Math.sqrt(awayX * awayX + awayY * awayY) || 1;
        awayX /= awayLen;
        awayY /= awayLen;

        // Perpendicular flank juke + wall avoidance so bot doesn't trap itself in a corner
        var perpX = -awayY * a.jukeSign;
        var perpY = awayX * a.jukeSign;
        if (rng() < 0.12) a.jukeSign *= -1;

        var wallPushX = 0;
        var wallPushY = 0;
        if (a.x < ROOF_MIN_X + 44) wallPushX += 1.0;
        if (a.x > ROOF_MAX_X - 44) wallPushX -= 1.0;
        if (a.y < ROOF_MIN_Y + 44) wallPushY += 1.0;
        if (a.y > ROOF_MAX_Y - 44) wallPushY -= 1.0;

        var dirX = awayX + perpX * cfg.jukeWeight + wallPushX * 0.85;
        var dirY = awayY + perpY * cfg.jukeWeight + wallPushY * 0.85;
        var dLen = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
        dirX /= dLen;
        dirY /= dLen;

        a.tx = clamp(a.x + dirX * 92, ROOF_MIN_X + 6, ROOF_MAX_X - 6);
        a.ty = clamp(a.y + dirY * 92, ROOF_MIN_Y + 6, ROOF_MAX_Y - 6);
        a.hasTarget = true;
        return;
      }

      // Objective mode: pick darkest / safest nearest active data terminal
      var bestTerm = null;
      var bestScore = -99999;
      for (var t = 0; t < terminals.length; t++) {
        var term = terminals[t];
        if (term.cooldown > 0.4) continue;
        var dSelf = dist(a.x, a.y, term.x, term.y);
        var dLight = dist(spotX, spotY, term.x, term.y);

        // Avoid terminals currently illuminated by the spotlight
        var lightPenalty = dLight < 88 ? -260 : 0;
        var darknessBonus = Math.min(220, dLight * 1.15);
        var progressBonus = term.progress * 75;
        var prefBonus = (term.id === a.botPrefTerm) ? 18 : 0;
        var crowdPenalty = (term.activeHackers >= 2 && dist(a.x, a.y, term.x, term.y) > TERMINAL_ZONE_R) ? -45 : 0;

        var score = darknessBonus + progressBonus + prefBonus + lightPenalty + crowdPenalty - dSelf * 0.88;
        if (score > bestScore) {
          bestScore = score;
          bestTerm = term;
        }
      }

      if (bestTerm) {
        // Stand on the side of the terminal opposite the spotlight!
        var ox = bestTerm.x - spotX;
        var oy = bestTerm.y - spotY;
        var olen = Math.sqrt(ox * ox + oy * oy) || 1;
        var standX = bestTerm.x + (ox / olen) * 18;
        var standY = bestTerm.y + (oy / olen) * 18;
        a.tx = clamp(standX, ROOF_MIN_X + 6, ROOF_MAX_X - 6);
        a.ty = clamp(standY, ROOF_MIN_Y + 6, ROOF_MAX_Y - 6);
        a.hasTarget = true;
      } else {
        // All terminals rebooting: hide in darkest corner
        var hideX = spotX < 180 ? ROOF_MAX_X - 24 : ROOF_MIN_X + 24;
        var hideY = spotY < 290 ? ROOF_MAX_Y - 24 : ROOF_MIN_Y + 24;
        a.tx = hideX;
        a.ty = hideY;
        a.hasTarget = true;
      }
    }

    function updateHostSimulation(dt) {
      var ps = getPlayers();
      var wardenPlayer = findPlayer(wardenId);

      // 1. Update spotlight target via Warden bot if Warden is a bot
      if (wardenPlayer && wardenPlayer.isBot) {
        updateWardenBot(dt, wardenPlayer);
      }

      // Move spotlight smoothly toward target
      var spotMaxSpeed = HUMAN_SPOT_SPEED;
      if (wardenPlayer && wardenPlayer.isBot) {
        var wCfg = WARDEN_BOT_CFG[getDifficulty(wardenPlayer)] || WARDEN_BOT_CFG.normal;
        spotMaxSpeed = wCfg.speed;
      }
      var sdx = spotTx - spotX;
      var sdy = spotTy - spotY;
      var sDist = Math.sqrt(sdx * sdx + sdy * sdy);
      if (sDist > 1.0) {
        var step = Math.min(sDist, spotMaxSpeed * dt);
        var nx = (sdx / sDist) * step;
        var ny = (sdy / sDist) * step;
        spotX = clamp(spotX + nx, ROOF_MIN_X, ROOF_MAX_X);
        spotY = clamp(spotY + ny, ROOF_MIN_Y, ROOF_MAX_Y);
        spotVx = dt > 0.0001 ? nx / dt : 0;
        spotVy = dt > 0.0001 ? ny / dt : 0;
      } else {
        spotVx *= 0.7;
        spotVy *= 0.7;
      }

      // Reset terminal hacker counters
      for (var t = 0; t < terminals.length; t++) {
        terminals[t].activeHackers = 0;
      }

      // 2. Update all Shadow players
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        var a = actors[p.id];
        if (!a) continue;

        if (a.flashTimer > 0) a.flashTimer = Math.max(0, a.flashTimer - dt);

        if (p.id === wardenId) {
          a.hackingTermId = -1;
          a.freezeTimer = 0;
          continue;
        }

        if (a.shieldTimer > 0) {
          a.shieldTimer = Math.max(0, a.shieldTimer - dt);
        }

        if (a.freezeTimer > 0) {
          a.freezeTimer -= dt;
          a.vx = 0;
          a.vy = 0;
          a.hackingTermId = -1;
          if (a.freezeTimer <= 0) {
            a.freezeTimer = 0;
            a.shieldTimer = POST_FREEZE_SHIELD;
          }
          continue;
        }

        // Bot decision for Shadow bots
        if (p.isBot) {
          updateShadowBot(dt, p, a);
        }

        // Move Shadow toward target
        var baseSpd = a.shieldTimer > 0.5 ? SHADOW_SHIELD_SPEED : SHADOW_BASE_SPEED;
        if (p.isBot) {
          var sCfg = SHADOW_BOT_CFG[getDifficulty(p)] || SHADOW_BOT_CFG.normal;
          baseSpd *= sCfg.speedMult;
        }

        if (a.hasTarget) {
          var dx = a.tx - a.x;
          var dy = a.ty - a.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d > 2.5) {
            var mv = Math.min(d, baseSpd * dt);
            var mx = (dx / d) * mv;
            var my = (dy / d) * mv;
            a.x = clamp(a.x + mx, ROOF_MIN_X, ROOF_MAX_X);
            a.y = clamp(a.y + my, ROOF_MIN_Y, ROOF_MAX_Y);
            a.vx = dt > 0.0001 ? mx / dt : 0;
            a.vy = dt > 0.0001 ? my / dt : 0;

            a.stepDist += mv;
            if (a.stepDist >= 22) {
              a.stepDist = 0;
              a.footSide = -a.footSide;
              addFootprint(a.x, a.y, a.vx, a.vy, p.color || COL_CYAN, a.footSide);
            }
          } else {
            a.vx = 0;
            a.vy = 0;
            a.hasTarget = false;
          }
        } else {
          a.vx = 0;
          a.vy = 0;
        }

        // 3. Spotlight catch check!
        if (a.shieldTimer <= 0) {
          var dToSpot = dist(a.x, a.y, spotX, spotY);
          if (dToSpot <= SPOTLIGHT_RADIUS + 2) {
            a.freezeTimer = FREEZE_DURATION;
            a.hasTarget = false;
            a.hackingTermId = -1;
            a.vx = 0;
            a.vy = 0;
            a.flashTimer = 0.7;
            a.flashType = 'caught';
            spotLockFlash = 0.45;

            var wActor = actors[wardenId];
            if (wActor) {
              wActor.catches += 1;
              wActor.flashTimer = 0.6;
              wActor.flashType = 'catch';
            }
            wardenBotState.wardenStreak += 1;

            if (api && typeof api.addScore === 'function') {
              api.addScore(wardenId, CATCH_WARDEN_PTS);
              api.addScore(p.id, CATCH_SHADOW_PENALTY);
            }

            var catchEv = {
              kind: 'catch',
              x: Math.round(a.x),
              y: Math.round(a.y),
              wardenId: wardenId,
              victimId: p.id,
              streak: wardenBotState.wardenStreak
            };
            playFxEvent(catchEv);
            queueEvent(catchEv);
            continue;
          }
        }

        // 4. Terminal hacking check
        var hackingTerm = null;
        for (var k = 0; k < terminals.length; k++) {
          var term = terminals[k];
          if (term.cooldown > 0) continue;
          if (dist(a.x, a.y, term.x, term.y) <= TERMINAL_ZONE_R) {
            hackingTerm = term;
            break;
          }
        }

        if (hackingTerm) {
          a.hackingTermId = hackingTerm.id;
          hackingTerm.activeHackers += 1;
          a.hackAccum += dt;
          if (a.hackAccum >= HACK_TICK_SEC) {
            a.hackAccum -= HACK_TICK_SEC;
            if (api && typeof api.addScore === 'function') {
              api.addScore(p.id, HACK_TICK_PTS);
            }
            spawnDataBit(hackingTerm.x, hackingTerm.y, a.x, a.y, hackingTerm.color);
            if (p.id === getLocalId() && api && api.sfx && api.sfx.tap) {
              api.sfx.tap();
            }
          }
        } else {
          a.hackingTermId = -1;
          a.hackAccum = Math.max(0, a.hackAccum - dt * 0.5);
        }
      }

      // 5. Update terminals (upload progress, full download bonus +20, alarms, cooldowns)
      for (var ti = 0; ti < terminals.length; ti++) {
        var tm = terminals[ti];
        if (tm.flashTimer > 0) tm.flashTimer = Math.max(0, tm.flashTimer - dt);

        if (tm.cooldown > 0) {
          tm.cooldown = Math.max(0, tm.cooldown - dt);
          tm.alarmPulse = 0;
          continue;
        }

        if (tm.activeHackers > 0) {
          tm.alarmPulse = Math.min(1, tm.alarmPulse + dt * 4);
          tm.alarmWaveTimer -= dt;
          if (tm.alarmWaveTimer <= 0) {
            tm.alarmWaveTimer = 0.65;
            alarmWaves.push({
              x: tm.x,
              y: tm.y,
              r: 14,
              maxR: 72,
              alpha: 0.9,
              color: COL_RED
            });
          }

          // Multi-shadow teamwork speeds up upload slightly
          var rateMult = tm.activeHackers === 1 ? 1.0 : (1.0 + (tm.activeHackers - 1) * 0.45);
          tm.progress += (dt / TERMINAL_UPLOAD_TIME) * rateMult;

          if (tm.progress >= 1.0) {
            tm.progress = 0;
            tm.cooldown = TERMINAL_COOLDOWN;
            tm.flashTimer = 0.65;
            tm.alarmPulse = 0;

            // Award +20 full upload bonus to every Shadow currently hacking this terminal
            for (var hi = 0; hi < ps.length; hi++) {
              var hp = ps[hi];
              var ha = actors[hp.id];
              if (!ha || hp.id === wardenId) continue;
              if (ha.hackingTermId === tm.id && ha.freezeTimer <= 0) {
                ha.uploads += 1;
                ha.flashTimer = 0.65;
                ha.flashType = 'upload';
                if (api && typeof api.addScore === 'function') {
                  api.addScore(hp.id, FULL_UPLOAD_BONUS);
                }
              }
            }

            var upEv = {
              kind: 'upload',
              x: tm.x,
              y: tm.y,
              color: tm.color
            };
            playFxEvent(upEv);
            queueEvent(upEv);
          }
        } else {
          tm.alarmPulse = Math.max(0, tm.alarmPulse - dt * 2.5);
          // Slight decay when nobody is hacking so partial progress still rewards returning
          tm.progress = Math.max(0, tm.progress - dt * 0.045);
        }
      }
    }

    function updateParticles(dt) {
      if (spotLockFlash > 0) {
        spotLockFlash = Math.max(0, spotLockFlash - dt);
      }

      for (var i = footprints.length - 1; i >= 0; i--) {
        footprints[i].age += dt;
        if (footprints[i].age >= footprints[i].maxAge) {
          footprints.splice(i, 1);
        }
      }

      for (var w = alarmWaves.length - 1; w >= 0; w--) {
        var aw = alarmWaves[w];
        aw.r += dt * 88;
        aw.alpha = Math.max(0, 1 - aw.r / aw.maxR);
        if (aw.r >= aw.maxR) {
          alarmWaves.splice(w, 1);
        }
      }

      for (var b = dataBits.length - 1; b >= 0; b--) {
        dataBits[b].t += dt;
        if (dataBits[b].t >= dataBits[b].dur) {
          dataBits.splice(b, 1);
        }
      }
    }

    function broadcastSnapshot() {
      if (!api || !api.isHost || typeof api.broadcastPublic !== 'function') return;
      var ps = getPlayers();
      var actorList = [];
      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        var a = actors[p.id];
        if (!a) continue;
        actorList.push({
          id: p.id,
          x: Math.round(a.x),
          y: Math.round(a.y),
          f: Math.round(a.freezeTimer * 10) / 10,
          s: Math.round(a.shieldTimer * 10) / 10,
          h: a.hackingTermId,
          c: a.catches,
          u: a.uploads
        });
      }
      var termList = [];
      for (var t = 0; t < terminals.length; t++) {
        termList.push({
          p: Math.round(terminals[t].progress * 100) / 100,
          cd: Math.round(terminals[t].cooldown * 10) / 10,
          ah: terminals[t].activeHackers
        });
      }
      api.broadcastPublic({
        half: half,
        ht: Math.round(halftimeTimer * 10) / 10,
        wid: wardenId,
        sx: Math.round(spotX),
        sy: Math.round(spotY),
        actors: actorList,
        terms: termList,
        ev: pendingEvents.slice(0)
      });
      pendingEvents = [];
    }

    function applyInputTarget(playerId, x, y) {
      var cx = clamp(x, ROOF_MIN_X, ROOF_MAX_X);
      var cy = clamp(y, ROOF_MIN_Y, ROOF_MAX_Y);
      if (playerId === wardenId) {
        spotTx = cx;
        spotTy = cy;
      } else {
        var a = actors[playerId];
        if (a && a.freezeTimer <= 0) {
          a.tx = cx;
          a.ty = cy;
          a.hasTarget = true;
        }
      }
    }

    function sendClientMove(x, y, force) {
      if (isHostMode()) return;
      if (!force && netMoveAccum < 0.055) return;
      netMoveAccum = 0;
      if (api && typeof api.sendAction === 'function') {
        api.sendAction({ type: 'move', x: Math.round(x), y: Math.round(y) });
      }
    }

    function isInsidePlayfield(x, y) {
      return x >= FIELD_X && x <= FIELD_X + FIELD_W && y >= FIELD_Y && y <= FIELD_Y + FIELD_H;
    }

    // Lifecycle methods
    function start() {
      active = true;
      elapsed = 0;
      timeRemaining = (api && typeof api.duration === 'number') ? api.duration : GAME_DURATION;
      half = 1;
      halftimeDone = false;
      halftimeTimer = 0;
      ensureActors();
      wardenId = wardenIdHalf1;
      resetPositionsForHalf();
      if (isHostMode()) {
        broadcastSnapshot();
      }
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = clamp(Number(dt) || 0, 0, 0.05);
      if (typeof timeLeft === 'number') {
        timeRemaining = Math.max(0, timeLeft);
      }
      elapsed += safeDt;
      netMoveAccum += safeDt;

      if (!active) return;

      updateParticles(safeDt);

      if (isHostMode()) {
        if (!halftimeDone && timeRemaining <= HALFTIME_AT && timeRemaining > 0.5) {
          triggerHalftime();
        }

        if (halftimeTimer > 0) {
          halftimeTimer = Math.max(0, halftimeTimer - safeDt);
        } else {
          updateHostSimulation(safeDt);
        }

        netBroadcastAccum += safeDt;
        if (netBroadcastAccum >= 0.065 || pendingEvents.length > 0) {
          netBroadcastAccum = 0;
          broadcastSnapshot();
        }
      } else {
        // Guest client smooth interpolation
        if (halftimeTimer > 0) {
          halftimeTimer = Math.max(0, halftimeTimer - safeDt);
        }
        var lerpFactor = Math.min(1, safeDt * 14);
        spotX += (spotTx - spotX) * lerpFactor;
        spotY += (spotTy - spotY) * lerpFactor;

        var ps = getPlayers();
        for (var i = 0; i < ps.length; i++) {
          var a = actors[ps[i].id];
          if (!a) continue;
          if (a.flashTimer > 0) a.flashTimer = Math.max(0, a.flashTimer - safeDt);
          if (typeof a.netX === 'number') {
            var oldX = a.x;
            var oldY = a.y;
            a.x += (a.netX - a.x) * lerpFactor;
            a.y += (a.netY - a.y) * lerpFactor;
            var moved = dist(oldX, oldY, a.x, a.y);
            if (ps[i].id !== wardenId && a.freezeTimer <= 0 && moved > 0.3) {
              a.stepDist += moved;
              if (a.stepDist >= 22) {
                a.stepDist = 0;
                a.footSide = -a.footSide;
                addFootprint(a.x, a.y, a.x - oldX, a.y - oldY, ps[i].color || COL_CYAN, a.footSide);
              }
            }
          }
        }
        for (var t = 0; t < terminals.length; t++) {
          var tm = terminals[t];
          if (tm.activeHackers > 0 && tm.cooldown <= 0) {
            tm.alarmWaveTimer -= safeDt;
            if (tm.alarmWaveTimer <= 0) {
              tm.alarmWaveTimer = 0.7;
              alarmWaves.push({ x: tm.x, y: tm.y, r: 14, maxR: 72, alpha: 0.9, color: COL_RED });
            }
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (!active || destroyed || halftimeTimer > 0) return;
      if (!isInsidePlayfield(x, y)) return;
      pointerDown = true;
      var pid = playerId || getLocalId();
      if (isHostMode()) {
        applyInputTarget(pid, x, y);
      } else {
        applyInputTarget(pid, x, y);
        sendClientMove(x, y, true);
      }
    }

    function onPointerMove(x, y, playerId) {
      if (!active || destroyed || !pointerDown || halftimeTimer > 0) return;
      if (!isInsidePlayfield(x, y)) return;
      var pid = playerId || getLocalId();
      if (isHostMode()) {
        applyInputTarget(pid, x, y);
      } else {
        applyInputTarget(pid, x, y);
        sendClientMove(x, y, false);
      }
    }

    function onPointerUp() {
      pointerDown = false;
    }

    function onKeyDown(key) {
      if (!active || destroyed || halftimeTimer > 0) return;
      var dx = 0;
      var dy = 0;
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') dx = -1;
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') dx = 1;
      else if (key === 'ArrowUp' || key === 'w' || key === 'W') dy = -1;
      else if (key === 'ArrowDown' || key === 's' || key === 'S') dy = 1;
      if (dx === 0 && dy === 0) return;

      var localId = getLocalId();
      var nx, ny;
      if (localId === wardenId) {
        nx = clamp(spotTx + dx * 52, ROOF_MIN_X, ROOF_MAX_X);
        ny = clamp(spotTy + dy * 52, ROOF_MIN_Y, ROOF_MAX_Y);
      } else {
        var a = actors[localId];
        if (!a || a.freezeTimer > 0) return;
        nx = clamp(a.x + dx * 56, ROOF_MIN_X, ROOF_MAX_X);
        ny = clamp(a.y + dy * 56, ROOF_MIN_Y, ROOF_MAX_Y);
      }
      applyInputTarget(localId, nx, ny);
      sendClientMove(nx, ny, true);
    }

    function onRemoteAction(playerId, action) {
      if (!isHostMode() || !action || destroyed) return;
      if (action.type === 'move' && typeof action.x === 'number' && typeof action.y === 'number') {
        applyInputTarget(playerId, action.x, action.y);
      }
    }

    function onPrivateData() {
      // No hidden per-player secret payload needed for this mode
    }

    function onPublicData(payload) {
      if (isHostMode() || !payload || destroyed) return;
      if (typeof payload.half === 'number') half = payload.half;
      if (typeof payload.ht === 'number') halftimeTimer = payload.ht;
      if (payload.wid) wardenId = payload.wid;
      if (typeof payload.sx === 'number') spotTx = payload.sx;
      if (typeof payload.sy === 'number') spotTy = payload.sy;

      if (Array.isArray(payload.actors)) {
        for (var i = 0; i < payload.actors.length; i++) {
          var item = payload.actors[i];
          var a = actors[item.id];
          if (!a) continue;
          a.netX = item.x;
          a.netY = item.y;
          a.freezeTimer = item.f || 0;
          a.shieldTimer = item.s || 0;
          a.hackingTermId = typeof item.h === 'number' ? item.h : -1;
          a.catches = item.c || 0;
          a.uploads = item.u || 0;
        }
      }

      if (Array.isArray(payload.terms)) {
        for (var t = 0; t < payload.terms.length && t < terminals.length; t++) {
          terminals[t].progress = payload.terms[t].p || 0;
          terminals[t].cooldown = payload.terms[t].cd || 0;
          terminals[t].activeHackers = payload.terms[t].ah || 0;
        }
      }

      if (Array.isArray(payload.ev)) {
        for (var e = 0; e < payload.ev.length; e++) {
          playFxEvent(payload.ev[e]);
        }
      }
    }

    // ==================== RENDERING ====================

    function renderTopBanner(ctx) {
      var localId = getLocalId();
      var localIsWarden = (localId === wardenId);

      var bannerBorder = localIsWarden ? COL_YELLOW : COL_CYAN;
      var bannerFill = localIsWarden ? '#242014' : '#111C30';
      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, bannerFill, bannerBorder, COL_SHADOW);

      // Left role title (y = TOP_Y + 19 = 29, >= 12px from top 10)
      var roleTitle = localIsWarden ? 'ROL\u00dcN: BEK\u00c7\u0130' : 'ROL\u00dcN: G\u00d6LGE';
      drawText(ctx, roleTitle, TOP_X + 12, TOP_Y + 20, 12, bannerBorder, 'left', COL_SHADOW);

      // Left action hint (y = TOP_Y + 41 = 51, >= 12px from bottom 68)
      var hint = localIsWarden
        ? 'I\u015eI\u011eI S\u00dcR\u00dcKLE \u2022 G\u00d6LGE YAKALA'
        : 'DOKUN/S\u00dcR\u00dcKLE \u2022 VER\u0130 \u00c7AL';
      var hintCol = localIsWarden ? '#FFF1A6' : COL_MINT;
      drawText(ctx, hint, TOP_X + 12, TOP_Y + 42, 8, hintCol, 'left', COL_SHADOW);

      // Right phase & swap countdown
      var halfLabel = halftimeTimer > 0 ? 'DE\u011e\u0130\u015e\u0130M!' : (half === 1 ? '1. YARI' : '2. YARI');
      var halfCol = halftimeTimer > 0 ? COL_YELLOW : COL_WHITE;
      drawText(ctx, halfLabel, TOP_X + TOP_W - 12, TOP_Y + 20, 10, halfCol, 'right', COL_SHADOW);

      var subRight;
      var subCol;
      if (half === 1 && !halftimeDone) {
        var toSwap = Math.max(0, Math.ceil(timeRemaining - HALFTIME_AT));
        subRight = 'DE\u011e\u0130\u015e\u0130M ' + toSwap + 's';
        subCol = toSwap <= 5 ? COL_RED : COL_ORANGE;
      } else {
        subRight = 'F\u0130NAL YARI';
        subCol = COL_YELLOW;
      }
      drawText(ctx, subRight, TOP_X + TOP_W - 12, TOP_Y + 42, 8, subCol, 'right', COL_SHADOW);
    }

    function renderSkylineAndRoof(ctx) {
      // Outer playfield container
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, '#121024', COL_BORDER, COL_SHADOW);

      // Night sky strip with 4x4 Bayer dithered horizon (x:14..346, y:78..114)
      pxFillDitherBand(ctx, FIELD_X + 4, FIELD_Y + 4, FIELD_W - 8, 36, '#121024', '#1E224A');

      // Pixel moon (top-left of sky strip)
      ctx.fillStyle = '#FFEFA0';
      ctx.fillRect(30, 82, 8, 8);
      ctx.fillStyle = '#121024';
      ctx.fillRect(34, 82, 4, 6);

      // Twinkling stars
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var alpha = 0.4 + 0.55 * Math.abs(Math.sin(elapsed * 2.2 + st.phase));
        ctx.fillStyle = 'rgba(244, 246, 255, ' + alpha.toFixed(2) + ')';
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }

      // Distant pixel skyline silhouettes
      for (var b = 0; b < buildings.length; b++) {
        var bld = buildings[b];
        var by = Math.round(ROOF_Y - bld.h);
        ctx.fillStyle = bld.color;
        ctx.fillRect(Math.round(bld.x), by, Math.round(bld.w), Math.round(bld.h));
        ctx.fillStyle = bld.winColor;
        for (var w = 0; w < bld.wins.length; w++) {
          ctx.fillRect(Math.round(bld.x + bld.wins[w].x), Math.round(by + bld.wins[w].y), 2, 2);
        }
      }

      // Rooftop parapet wall frame
      ctx.fillStyle = COL_PARAPET;
      ctx.fillRect(ROOF_X - 4, ROOF_Y - 4, ROOF_W + 8, ROOF_H + 8);
      ctx.fillStyle = COL_PARAPET_HI;
      ctx.fillRect(ROOF_X - 4, ROOF_Y - 4, ROOF_W + 8, 3);
      ctx.fillRect(ROOF_X - 4, ROOF_Y + ROOF_H + 1, ROOF_W + 8, 3);

      // Rooftop baked stone tile texture + crisp 32px tactical slab seams
      pxFillTileTexture(ctx, ROOF_X, ROOF_Y, ROOF_W, ROOF_H, 'stone');
      var tile = 32;
      for (var ty = ROOF_Y; ty < ROOF_Y + ROOF_H; ty += tile) {
        for (var tx = ROOF_X; tx < ROOF_X + ROOF_W; tx += tile) {
          var odd = (((tx - ROOF_X) / tile) + ((ty - ROOF_Y) / tile)) % 2 === 0;
          var tw = Math.min(tile, ROOF_X + ROOF_W - tx);
          var th = Math.min(tile, ROOF_Y + ROOF_H - ty);
          if (odd) {
            ctx.fillStyle = 'rgba(18, 16, 36, 0.24)';
            ctx.fillRect(tx, ty, tw, th);
          }
          ctx.fillStyle = COL_ROOF_LINE;
          ctx.fillRect(tx, ty, tw, 1);
          ctx.fillRect(tx, ty, 1, th);
        }
      }

      // Decorative subtle rooftop AC vents & skylight (non-blocking floor textures)
      drawRoofProp(ctx, 46, 304, 28, 22);
      drawRoofProp(ctx, 286, 314, 28, 22);

      // Center roof tactical junction & pixel conduit cables leading to the 3 terminals
      var hubX = 180;
      var hubY = 296;
      for (var ti = 0; ti < terminals.length; ti++) {
        var tm = terminals[ti];
        var isHacked = tm.activeHackers > 0 && tm.cooldown <= 0;
        var cableCol = isHacked ? tm.color : 'rgba(66, 80, 138, 0.42)';
        var cableThick = isHacked ? 4 : 2;
        pxDrawLine(ctx, hubX, hubY, tm.x, hubY, cableCol, cableThick);
        pxDrawLine(ctx, tm.x, hubY, tm.x, tm.y, cableCol, cableThick);
      }

      // Subtle rooftop center pixel ring marking (Helipad H)
      ctx.save();
      ctx.globalAlpha = 0.26;
      pxStrokeCircle(ctx, hubX, hubY, 24, COL_MUTED, 2);
      ctx.fillStyle = COL_MUTED;
      ctx.fillRect(hubX - 8, hubY - 10, 4, 20);
      ctx.fillRect(hubX + 4, hubY - 10, 4, 20);
      ctx.fillRect(hubX - 8, hubY - 2, 16, 4);
      ctx.restore();

      // Caution corner stripes on parapet corners
      ctx.fillStyle = COL_YELLOW;
      ctx.fillRect(ROOF_X - 4, ROOF_Y - 4, 10, 3);
      ctx.fillRect(ROOF_X - 4, ROOF_Y - 4, 3, 10);
      ctx.fillRect(ROOF_X + ROOF_W - 6, ROOF_Y - 4, 10, 3);
      ctx.fillRect(ROOF_X + ROOF_W + 1, ROOF_Y - 4, 3, 10);
      ctx.fillRect(ROOF_X - 4, ROOF_Y + ROOF_H + 1, 10, 3);
      ctx.fillRect(ROOF_X - 4, ROOF_Y + ROOF_H - 6, 3, 10);
      ctx.fillRect(ROOF_X + ROOF_W - 6, ROOF_Y + ROOF_H + 1, 10, 3);
      ctx.fillRect(ROOF_X + ROOF_W + 1, ROOF_Y + ROOF_H - 6, 3, 10);

      // Rooftop projector turret at top center (pixel-stepped barrel, zero subpixel rotation)
      var aimAng = Math.atan2(spotY - TURRET_Y, spotX - TURRET_X);
      var barrelX = Math.round(TURRET_X + Math.cos(aimAng) * 12);
      var barrelY = Math.round(TURRET_Y + Math.sin(aimAng) * 12);
      var lensX = Math.round(TURRET_X + Math.cos(aimAng) * 14);
      var lensY = Math.round(TURRET_Y + Math.sin(aimAng) * 14);
      ctx.fillStyle = '#121024';
      ctx.fillRect(TURRET_X - 15, TURRET_Y - 7, 30, 16);
      ctx.fillStyle = '#202648';
      ctx.fillRect(TURRET_X - 14, TURRET_Y - 6, 28, 12);
      ctx.fillStyle = '#4B5B9C';
      ctx.fillRect(TURRET_X - 12, TURRET_Y - 4, 24, 3);
      pxDrawLine(ctx, TURRET_X, TURRET_Y, barrelX, barrelY, '#364173', 8);
      pxDrawLine(ctx, TURRET_X, TURRET_Y, barrelX, barrelY, '#5E6899', 4);
      pxFillCircle(ctx, lensX, lensY, 4, COL_YELLOW, '#5C3824', '#FFF49C');
    }

    function drawRoofProp(ctx, x, y, w, h) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      ctx.fillStyle = '#121024';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = '#1E2444';
      ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
      ctx.fillStyle = '#2F335E';
      ctx.fillRect(rx + 2, ry + 2, rw - 4, 2);
      ctx.fillStyle = '#16142D';
      for (var ly = ry + 6; ly < ry + rh - 4; ly += 4) {
        ctx.fillRect(rx + 5, ly, rw - 10, 2);
      }
    }

    function renderFootprintsAndAlarms(ctx) {
      // Glowing pixel footprints
      for (var i = 0; i < footprints.length; i++) {
        var fp = footprints[i];
        var alpha = Math.max(0, 1 - fp.age / fp.maxAge) * 0.72;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fp.color;
        ctx.fillRect(Math.round(fp.x) - 2, Math.round(fp.y) - 2, 4, 4);
        ctx.fillStyle = COL_WHITE;
        ctx.fillRect(Math.round(fp.x) - 1, Math.round(fp.y) - 1, 2, 2);
        ctx.restore();
      }

      // Expanding data alarm pixel radar rings
      for (var w = 0; w < alarmWaves.length; w++) {
        var aw = alarmWaves[w];
        ctx.save();
        ctx.globalAlpha = aw.alpha * 0.78;
        pxStrokeCircle(ctx, Math.round(aw.x), Math.round(aw.y), Math.round(aw.r), aw.color, 2);
        ctx.restore();
      }
    }

    function renderTerminals(ctx) {
      for (var i = 0; i < terminals.length; i++) {
        var tm = terminals[i];
        var isReady = tm.cooldown <= 0;
        var isHacked = isReady && tm.activeHackers > 0;
        var pulse = 0.5 + 0.5 * Math.sin(elapsed * (isHacked ? 10 : 3.2) + i);

        // Capture zone Bayer-dithered disc + dashed pixel ring
        ctx.save();
        if (!isReady) {
          ctx.globalAlpha = 0.22;
          pxFillDitherRadial(ctx, tm.x, tm.y, TERMINAL_ZONE_R, COL_MUTED, 0.28);
          ctx.globalAlpha = 0.36;
          pxDrawDashedCircle(ctx, tm.x, tm.y, TERMINAL_ZONE_R, COL_MUTED, 2, 12);
        } else {
          ctx.globalAlpha = isHacked ? (0.30 + pulse * 0.14) : 0.18;
          pxFillDitherRadial(ctx, tm.x, tm.y, TERMINAL_ZONE_R, isHacked ? COL_MINT : tm.color, isHacked ? 0.55 : 0.32);
          ctx.globalAlpha = isHacked ? 0.95 : (0.55 + pulse * 0.3);
          pxDrawDashedCircle(ctx, tm.x, tm.y, TERMINAL_ZONE_R, isHacked ? COL_YELLOW : tm.color, isHacked ? 4 : 2, 12);
        }
        ctx.restore();

        // Stepped pixel progress arc around capture zone
        if (isReady && tm.progress > 0.01) {
          pxDrawArc(
            ctx,
            tm.x,
            tm.y,
            TERMINAL_ZONE_R + 3,
            -Math.PI / 2,
            -Math.PI / 2 + TWO_PI * Math.min(1, tm.progress),
            tm.color,
            4
          );
        }

        // Pixel server rack pedestal
        var sx = Math.round(tm.x - 11);
        var sy = Math.round(tm.y - 13);
        pxDrawContactShadow(ctx, tm.x, tm.y + 12, 13, 4);
        ctx.fillStyle = COL_SHADOW;
        ctx.fillRect(sx + 2, sy + 4, 22, 24);
        ctx.fillStyle = isReady ? tm.color : '#4F5980';
        ctx.fillRect(sx, sy, 22, 24);
        ctx.fillStyle = '#141830';
        ctx.fillRect(sx + 2, sy + 2, 18, 20);

        // Glowing neon server slots
        ctx.fillStyle = isReady ? tm.color : '#394163';
        ctx.fillRect(sx + 5, sy + 5, 12, 3);
        ctx.fillRect(sx + 5, sy + 10, 8, 3);
        ctx.fillStyle = isHacked ? COL_RED : (isReady ? COL_YELLOW : '#394163');
        ctx.fillRect(sx + 15, sy + 10, 2, 3);
        ctx.fillRect(sx + 5, sy + 15, 12, 3);

        // Mini dish / antenna on top
        ctx.fillStyle = isReady ? COL_WHITE : COL_MUTED;
        ctx.fillRect(Math.round(tm.x - 1), sy - 5, 2, 5);
        if (isReady) {
          ctx.fillStyle = isHacked ? COL_RED : tm.color;
          ctx.fillRect(Math.round(tm.x - 2), sy - 7, 4, 3);
        }

        // Progress or Cooldown bar below server
        var barW = 42;
        var barH = 6;
        var bx = Math.round(tm.x - barW / 2);
        var by = Math.round(tm.y + 15);
        ctx.fillStyle = '#121024';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        if (isReady) {
          ctx.fillStyle = '#1E2444';
          ctx.fillRect(bx, by, barW, barH);
          var fillW = Math.round(barW * clamp(tm.progress, 0, 1));
          ctx.fillStyle = tm.progress > 0.75 ? COL_YELLOW : tm.color;
          ctx.fillRect(bx, by, fillW, barH);
        } else {
          ctx.fillStyle = '#2A2233';
          ctx.fillRect(bx, by, barW, barH);
          var cdFrac = clamp(1 - tm.cooldown / TERMINAL_COOLDOWN, 0, 1);
          ctx.fillStyle = COL_ORANGE;
          ctx.fillRect(bx, by, Math.round(barW * cdFrac), barH);
        }

        // Terminal label / alarm badge
        if (isHacked) {
          var blink = Math.floor(elapsed * 8) % 2 === 0;
          drawText(ctx, 'VER\u0130 ALARMI!', tm.x, tm.y - 26, 8, blink ? COL_RED : COL_YELLOW, 'center', COL_SHADOW);
        } else if (!isReady) {
          drawText(ctx, 'YEN\u0130LEN\u0130YOR', tm.x, tm.y - 25, 7, COL_ORANGE, 'center', COL_SHADOW);
        } else {
          drawText(ctx, tm.label + ' VER\u0130', tm.x, tm.y - 25, 8, tm.color, 'center', COL_SHADOW);
        }
      }

      // Data stream pixel particles
      for (var d = 0; d < dataBits.length; d++) {
        var db = dataBits[d];
        var frac = clamp(db.t / db.dur, 0, 1);
        var px = db.x + (db.tx - db.x) * frac;
        var py = db.y + (db.ty - db.y) * frac - Math.sin(frac * Math.PI) * 10;
        ctx.fillStyle = db.color;
        ctx.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
      }
    }

    function renderActors(ctx) {
      var ps = getPlayers();
      var localId = getLocalId();
      var localIsWarden = (localId === wardenId);

      // Local Shadow destination marker & pixel dotted tether line
      if (!localIsWarden) {
        var la = actors[localId];
        if (la && la.hasTarget && la.freezeTimer <= 0) {
          ctx.save();
          var tdx = la.tx - la.x;
          var tdy = la.ty - la.y;
          var tDist = Math.sqrt(tdx * tdx + tdy * tdy);
          var dotStep = 8;
          ctx.fillStyle = 'rgba(0, 240, 255, 0.55)';
          for (var dd = 8; dd < tDist - 6; dd += dotStep) {
            var fracD = dd / tDist;
            ctx.fillRect(Math.round(la.x + tdx * fracD) - 1, Math.round(la.y + tdy * fracD) - 1, 2, 2);
          }

          var mR = Math.round(6 + Math.sin(elapsed * 8) * 2);
          pxStrokeCircle(ctx, Math.round(la.tx), Math.round(la.ty), mR, COL_CYAN, 2);
          ctx.restore();
        }
      }

      for (var i = 0; i < ps.length; i++) {
        var p = ps[i];
        if (p.id === wardenId) continue;
        var a = actors[p.id];
        if (!a) continue;

        var isLocal = (p.id === localId);
        var dSpot = dist(a.x, a.y, spotX, spotY);
        var illuminated = dSpot <= SPOTLIGHT_RADIUS + 20 || a.freezeTimer > 0;

        // Stealth visibility: when local is Warden, unlit shadows are stealthy silhouettes!
        var alpha = 1.0;
        if (localIsWarden && !illuminated) {
          alpha = a.hackingTermId >= 0 ? 0.46 : 0.28;
        } else if (!localIsWarden && !isLocal && !illuminated) {
          alpha = 0.78;
        }

        // Shield blink effect after unfreezing
        if (a.shieldTimer > 0 && Math.floor(elapsed * 14) % 2 === 0) {
          alpha *= 0.6;
        }

        var ax = Math.round(a.x);
        var ay = Math.round(a.y);

        ctx.save();
        ctx.globalAlpha = alpha;

        // Stepped deep purple-navy pixel contact shadow
        pxDrawContactShadow(ctx, ax, ay + 10, 12, 5);

        // Outer pixel cloak disc & crisp ring
        var accentCol = a.freezeTimer > 0 ? COL_YELLOW : (isLocal ? COL_CYAN : (p.color || COL_PURPLE));
        pxFillCircle(ctx, ax, ay, SHADOW_RADIUS + 2, '#121024', accentCol, isLocal ? '#C7FFF9' : null);
        if (isLocal) {
          pxStrokeCircle(ctx, ax, ay, SHADOW_RADIUS, accentCol, 2);
        }

        // Draw player avatar (strictly p.avatarId!)
        var avId = typeof p.avatarId === 'number' ? p.avatarId : i;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, avId, ax - 10, ay - 10, 20);
        }

        // Post-freeze escape shield pixel ring
        if (a.shieldTimer > 0) {
          pxStrokeCircle(ctx, ax, ay, SHADOW_RADIUS + 5, COL_CYAN, 2);
        }

        // Frozen stun cage & countdown bar
        if (a.freezeTimer > 0) {
          ctx.fillStyle = COL_YELLOW;
          ctx.fillRect(ax - 15, ay - 15, 30, 2);
          ctx.fillRect(ax - 15, ay + 13, 30, 2);
          ctx.fillRect(ax - 15, ay - 15, 2, 30);
          ctx.fillRect(ax + 13, ay - 15, 2, 30);

          // Corner stun pixels
          ctx.fillStyle = COL_RED;
          ctx.fillRect(ax - 17, ay - 17, 4, 4);
          ctx.fillRect(ax + 13, ay - 17, 4, 4);
          ctx.fillRect(ax - 17, ay + 13, 4, 4);
          ctx.fillRect(ax + 13, ay + 13, 4, 4);

          var fFrac = clamp(a.freezeTimer / FREEZE_DURATION, 0, 1);
          ctx.fillStyle = COL_SHADOW;
          ctx.fillRect(ax - 16, ay - 24, 32, 6);
          ctx.fillStyle = COL_RED;
          ctx.fillRect(ax - 15, ay - 23, Math.round(30 * fFrac), 4);
          drawText(ctx, 'DONDU!', ax, ay - 31, 8, COL_YELLOW, 'center', COL_SHADOW);
        } else if (isLocal) {
          // Crisp "SEN" indicator above local Shadow
          var bob = Math.round(Math.sin(elapsed * 6) * 2);
          ctx.fillStyle = COL_CYAN;
          ctx.fillRect(ax - 3, ay - 22 + bob, 6, 3);
          ctx.fillRect(ax - 1, ay - 19 + bob, 2, 2);
          drawText(ctx, 'SEN', ax, ay - 29 + bob, 8, COL_CYAN, 'center', COL_SHADOW);
        } else if (a.hackingTermId >= 0 && (!localIsWarden || illuminated)) {
          drawText(ctx, '+8/sn', ax, ay - 22, 8, COL_MINT, 'center', COL_SHADOW);
        }

        ctx.restore();
      }
    }

    function renderSpotlight(ctx) {
      var sx = Math.round(spotX);
      var sy = Math.round(spotY);
      var angle = Math.atan2(sy - TURRET_Y, sx - TURRET_X);
      var perpX = -Math.sin(angle);
      var perpY = Math.cos(angle);
      var r = SPOTLIGHT_RADIUS;
      var flashHot = spotLockFlash > 0;
      var ps = getPixelScale();

      // Pixel-stepped volumetric beam from turret to spotlight disc (zero gradient!)
      var q0x = TURRET_X + perpX * 6;
      var q0y = TURRET_Y + perpY * 6;
      var q1x = sx + perpX * (r * 0.92);
      var q1y = sy + perpY * (r * 0.92);
      var q2x = sx - perpX * (r * 0.92);
      var q2y = sy - perpY * (r * 0.92);
      var q3x = TURRET_X - perpX * 6;
      var q3y = TURRET_Y - perpY * 6;
      var verts = [
        { x: q0x, y: q0y },
        { x: q1x, y: q1y },
        { x: q2x, y: q2y },
        { x: q3x, y: q3y }
      ];
      var minY = Math.floor(Math.min(q0y, q1y, q2y, q3y) / ps) * ps;
      var maxY = Math.ceil(Math.max(q0y, q1y, q2y, q3y) / ps) * ps;
      var spanY = Math.max(ps, maxY - minY);

      ctx.save();
      ctx.fillStyle = COL_YELLOW;
      for (var rowY = minY; rowY <= maxY; rowY += ps) {
        var sampleY = rowY + ps * 0.5;
        var minX = 99999;
        var maxX = -99999;
        for (var vi = 0; vi < 4; vi++) {
          var vA = verts[vi];
          var vB = verts[(vi + 1) & 3];
          if ((sampleY >= vA.y && sampleY < vB.y) || (sampleY >= vB.y && sampleY < vA.y)) {
            var ix = vA.x + ((sampleY - vA.y) * (vB.x - vA.x)) / (vB.y - vA.y);
            if (ix < minX) minX = ix;
            if (ix > maxX) maxX = ix;
          }
        }
        if (maxX > minX) {
          var snapL = Math.round(minX / ps) * ps;
          var snapR = Math.round(maxX / ps) * ps;
          if (snapR > snapL) {
            var tBand = clamp((rowY - minY) / spanY, 0, 1);
            // Stepped 4-tier retro fade with subtle alternating scanline dither
            var rowOdd = ((rowY / ps) & 1) === 1;
            var beamAlpha = tBand < 0.25 ? 0.21 : (tBand < 0.52 ? 0.16 : (tBand < 0.78 ? 0.12 : 0.08));
            if (rowOdd) beamAlpha *= 0.78;
            ctx.globalAlpha = beamAlpha;
            ctx.fillRect(snapL, rowY, snapR - snapL, ps);
          }
        }
      }

      // Subtle pixel beam boundary rays
      ctx.globalAlpha = 0.24;
      pxDrawLine(ctx, q0x, q0y, q1x, q1y, COL_YELLOW, 2);
      pxDrawLine(ctx, q3x, q3y, q2x, q2y, COL_YELLOW, 2);

      // Main spotlight Bayer-dithered glow disc + base tint
      ctx.globalAlpha = flashHot ? 0.24 : 0.14;
      pxFillCircle(ctx, sx, sy, r, flashHot ? '#FFBE28' : COL_YELLOW, null, null);
      ctx.globalAlpha = flashHot ? 0.36 : 0.24;
      pxFillDitherRadial(ctx, sx, sy, r, flashHot ? '#FFBE28' : COL_YELLOW, 0.78);

      // Inner bright warm pixel core (4x4 Bayer radial dither)
      ctx.globalAlpha = 0.24;
      pxFillDitherRadial(ctx, sx, sy, Math.round(r * 0.64), '#FFFBE6', 0.85);

      // Crisp yellow/red outer pixel ring
      ctx.globalAlpha = 1;
      pxStrokeCircle(ctx, sx, sy, r, flashHot ? COL_RED : COL_YELLOW, flashHot ? 4 : 2);

      // Rotating pixel targeting brackets (world-snapped pixel arcs)
      var rot = elapsed * 1.4;
      var bracketCol = flashHot ? COL_WHITE : COL_YELLOW;
      for (var q = 0; q < 4; q++) {
        var bAng = rot + q * (Math.PI / 2);
        pxDrawArc(ctx, sx, sy, r - 6, bAng - 0.26, bAng + 0.26, bracketCol, 2);
      }

      // Center crosshair pip
      ctx.fillStyle = flashHot ? COL_RED : COL_YELLOW;
      ctx.fillRect(sx - 5, sy - 1, 10, 2);
      ctx.fillRect(sx - 1, sy - 5, 2, 10);
      ctx.restore();
    }

    function renderHalftimeOverlay(ctx) {
      if (halftimeTimer <= 0) return;
      var localId = getLocalId();
      var localIsWarden = (localId === wardenId);

      ctx.save();
      ctx.fillStyle = 'rgba(8, 9, 20, 0.68)';
      ctx.fillRect(FIELD_X + 4, FIELD_Y + 4, FIELD_W - 8, FIELD_H - 8);
      ctx.restore();

      var bx = 34;
      var by = 216;
      var bw = 292;
      var bh = 142;
      var borderCol = localIsWarden ? COL_YELLOW : COL_CYAN;
      drawBox(ctx, bx, by, bw, bh, '#151833', borderCol, COL_SHADOW);

      drawText(ctx, 'DEVRE ARASI!', 180, by + 28, 17, COL_YELLOW, 'center', COL_SHADOW);
      drawText(ctx, 'ROLLER DE\u011e\u0130\u015eT\u0130!', 180, by + 56, 11, COL_WHITE, 'center', COL_SHADOW);

      var newRole = localIsWarden ? 'YEN\u0130 ROL\u00dcN: BEK\u00c7\u0130' : 'YEN\u0130 ROL\u00dcN: G\u00d6LGE';
      drawText(ctx, newRole, 180, by + 88, 13, borderCol, 'center', COL_SHADOW);

      var tip = localIsWarden
        ? 'I\u015eI\u011eI S\u00dcR\u00dcKLE, G\u00d6LGELER\u0130 AVLA!'
        : 'I\u015eIKTAN KA\u00c7, VER\u0130 \u00c7AL!';
      drawText(ctx, tip, 180, by + 116, 9, COL_MINT, 'center', COL_SHADOW);
    }

    function renderPlayfield(ctx) {
      renderSkylineAndRoof(ctx);

      // Clip moving actors, alarms, and spotlight strictly inside the playfield inner box
      ctx.save();
      ctx.beginPath();
      ctx.rect(FIELD_X + 4, FIELD_Y + 4, FIELD_W - 8, FIELD_H - 8);
      ctx.clip();

      renderFootprintsAndAlarms(ctx);
      renderTerminals(ctx);
      renderActors(ctx);
      renderSpotlight(ctx);
      renderHalftimeOverlay(ctx);

      ctx.restore();
    }

    function renderPlayerCards(ctx) {
      var ps = getPlayers();
      var localId = getLocalId();
      var maxScore = -999999;
      for (var m = 0; m < ps.length; m++) {
        var sc = typeof ps[m].score === 'number' ? ps[m].score : 0;
        if (sc > maxScore) maxScore = sc;
      }

      var count = Math.min(4, ps.length);
      for (var i = 0; i < count; i++) {
        var p = ps[i];
        var a = actors[p.id] || { catches: 0, uploads: 0, freezeTimer: 0, hackingTermId: -1, flashTimer: 0, flashType: '' };
        var cx = CARDS_X + i * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var isLocal = (p.id === localId);
        var isWarden = (p.id === wardenId);
        var score = typeof p.score === 'number' ? p.score : 0;
        var isLeader = maxScore > 0 && score === maxScore;

        var fillCol = isWarden ? '#262115' : (isLocal ? '#152238' : COL_PANEL_ALT);
        var borderCol = isWarden ? COL_YELLOW : (isLocal ? COL_CYAN : COL_BORDER);

        if (a.flashTimer > 0) {
          if (a.flashType === 'caught') {
            fillCol = '#321424';
            borderCol = COL_RED;
          } else if (a.flashType === 'upload') {
            fillCol = '#112E28';
            borderCol = COL_MINT;
          } else if (a.flashType === 'catch') {
            fillCol = '#322B12';
            borderCol = COL_YELLOW;
          }
        }

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, COL_SHADOW);

        // Avatar (strictly p.avatarId)
        var avId = typeof p.avatarId === 'number' ? p.avatarId : i;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, avId, cx + 6, cy + 8, 24);
        }

        // Top-right role badge at y = cy + 16 (>= 12px from top border)
        var roleTag = isWarden ? 'BEK\u00c7\u0130' : 'G\u00d6LGE';
        var roleCol = isWarden ? COL_YELLOW : COL_CYAN;
        drawText(ctx, roleTag, cx + 56, cy + 16, 8, roleCol, 'center', COL_SHADOW);

        // Sub-tag at y = cy + 29
        var subTag = isLocal ? 'SEN' : (isLeader ? '#1' : (p.isBot ? 'BOT' : 'OYN'));
        var subCol = isLocal ? COL_MINT : (isLeader ? COL_YELLOW : COL_MUTED);
        drawText(ctx, subTag, cx + 56, cy + 29, 8, subCol, 'center', COL_SHADOW);

        // Player name truncated to 7 chars at y = cy + 47
        var cleanName = String(p.name || ('Oyuncu' + (i + 1))).slice(0, 7);
        drawText(ctx, cleanName, cx + CARD_W / 2, cy + 47, 9, isLocal ? COL_WHITE : '#D4DFFF', 'center', COL_SHADOW);

        // Live role activity at y = cy + 64
        var statusText;
        var statusCol;
        if (isWarden) {
          statusText = a.catches + ' AV';
          statusCol = COL_YELLOW;
        } else if (a.freezeTimer > 0) {
          statusText = 'DONDU!';
          statusCol = COL_RED;
        } else if (a.hackingTermId >= 0) {
          statusText = '\u00c7ALIYOR';
          statusCol = COL_MINT;
        } else {
          statusText = a.uploads + ' VER\u0130';
          statusCol = COL_CYAN;
        }
        drawText(ctx, statusText, cx + CARD_W / 2, cy + 64, 8, statusCol, 'center', COL_SHADOW);

        // Pixel divider at y = cy + 76
        ctx.fillStyle = '#2B3560';
        ctx.fillRect(cx + 8, cy + 76, CARD_W - 16, 2);

        // Score at y = cy + 94 (18px from bottom border)
        var scoreCol = isLeader ? COL_YELLOW : (isLocal ? COL_MINT : COL_WHITE);
        drawText(ctx, String(score), cx + CARD_W / 2, cy + 94, 14, scoreCol, 'center', COL_SHADOW);
      }
    }

    function render(ctx) {
      if (destroyed) return;
      ctx.imageSmoothingEnabled = false;

      // Full canvas midnight indigo backdrop
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle retro horizontal scanlines
      ctx.fillStyle = '#1B1936';
      for (var sy = 0; sy < LOGICAL_H; sy += 8) {
        ctx.fillRect(0, sy, LOGICAL_W, 2);
      }

      renderTopBanner(ctx);
      renderPlayfield(ctx);
      renderPlayerCards(ctx);
    }

    function destroy() {
      destroyed = true;
      active = false;
      pointerDown = false;
      actors = {};
      terminals = [];
      footprints = [];
      alarmWaves = [];
      dataBits = [];
      stars = [];
      buildings = [];
      pendingEvents = [];
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onRemoteAction: onRemoteAction,
      onPrivateData: onPrivateData,
      onPublicData: onPublicData,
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
      category: GAME_CATEGORY,
      duration: GAME_DURATION,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
