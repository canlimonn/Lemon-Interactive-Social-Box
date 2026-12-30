/* Lemon Interactive - Social Box
 * Mini Game 33: Sahte Radar (Blof - Denizalti Gizli Bilgi & Blof)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'sahte-radar';
  var GAME_NUMBER = '33';
  var GAME_TITLE = 'Sahte Radar';
  var GAME_GENRE = 'Blöf';
  var GAME_CATEGORY = 'Blöf';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = 'Sadece kendi çeyreğini gör! Fişekle yönlendir ya da rakipleri mayına çek!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Match & phase timing (4 turn-based rounds with fast-advance when all players lock in)
  var TOTAL_ROUNDS = 4;
  var FLARE_DURATION = 14.0;
  var DIVE_DURATION = 14.0;
  var REVEAL_DURATION = 3.6;
  var FAST_ADVANCE_BUFFER = 0.7;
  var MATCH_END_DURATION = 1.2;

  // Scoring rules
  var SCORE_TREASURE = 30;
  var SCORE_MINE = -20;
  var SCORE_EMPTY = 0;
  var SCORE_BLUFF_BONUS = 15;

  // 32-bit Modern Pixel Art Palette (Submarine Sonar)
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_CARD = '#1B1E38';
  var COL_CARD_DARK = '#11152A';
  var COL_SONAR_BG = '#0A1624';
  var COL_SONAR_FOG = '#0D1326';
  var COL_SONAR_OWN = '#0E242E';
  var COL_BORDER = '#38467A';
  var COL_BULKHEAD = '#243456';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_MINT = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_TEXT = '#F4F6FF';
  var COL_MUTED = '#8F9DC4';
  var COL_SHADOW = '#05060E';

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Quadrant definitions (4x4 grid split into four 2x2 quadrants)
  var QUADRANTS = [
    { index: 0, name: 'SOL-ÜST', shortName: 'K-B', rows: [0, 1], cols: [0, 1], cells: [0, 1, 4, 5] },
    { index: 1, name: 'SAĞ-ÜST', shortName: 'K-D', rows: [0, 1], cols: [2, 3], cells: [2, 3, 6, 7] },
    { index: 2, name: 'SOL-ALT', shortName: 'G-B', rows: [2, 3], cols: [0, 1], cells: [8, 9, 12, 13] },
    { index: 3, name: 'SAĞ-ALT', shortName: 'G-D', rows: [2, 3], cols: [2, 3], cells: [10, 11, 14, 15] }
  ];

  var COL_LABELS = ['A', 'B', 'C', 'D'];
  var ROW_LABELS = ['1', '2', '3', '4'];

  // Layout constants (strictly inside x:[10..350], y:[8..630])
  var TOP_RECT = { x: 10, y: 10, w: 340, h: 58 };
  var SECRET_BAR = { x: 10, y: 74, w: 340, h: 40 };

  var RADAR_FRAME = { x: 16, y: 120, w: 328, h: 328 };
  var GRID_X = 26;
  var GRID_Y = 130;
  var CELL_SIZE = 70;
  var INNER_GAP = 6;
  var QUAD_GAP = 16;
  var RADAR_CX = 180;
  var RADAR_CY = 284;

  var ACTION_BAR = { x: 10, y: 454, w: 340, h: 52 };
  var ACTION_INFO_RECT = { x: 10, y: 454, w: 206, h: 52 };
  var ACTION_LOCK_BTN = { x: 222, y: 454, w: 128, h: 52 };

  var SCORE_Y = 514;
  var SCORE_W = 82;
  var SCORE_H = 112;

  // Safe LemonBox & PixelArt helper wrappers
  function getLB() {
    return window.LemonBox || {};
  }

  function getPA() {
    return window.PixelArt || null;
  }

  function enforcePixelCrisp(ctx) {
    var PA = getPA();
    if (PA && typeof PA.enforceCrisp === 'function') {
      PA.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thick) {
    var PA = getPA();
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, thick || 2);
      return;
    }
    var s = 2;
    var steps = Math.max(16, Math.ceil((Math.PI * 2 * Math.max(4, r)) / s));
    var t = Math.max(s, Math.round((thick || s) / s) * s);
    var half = Math.floor(t / 2);
    ctx.fillStyle = col;
    for (var i = 0; i < steps; i++) {
      var a = (Math.PI * 2 * i) / steps;
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxDrawArc(ctx, cx, cy, r, startAng, endAng, col, thick) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, Math.round(cx), Math.round(cy), Math.round(r), startAng, endAng, col, thick || 2);
      return;
    }
    var s = 2;
    var steps = Math.max(8, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var t = Math.max(s, Math.round((thick || s) / s) * s);
    var half = Math.floor(t / 2);
    ctx.fillStyle = col;
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxDrawLine(ctx, x0, y0, x1, y1, col, thick) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), col, thick || 2);
      return;
    }
    var s = 2;
    var gx0 = Math.round(x0 / s);
    var gy0 = Math.round(y0 / s);
    var gx1 = Math.round(x1 / s);
    var gy1 = Math.round(y1 / s);
    var dx = Math.abs(gx1 - gx0);
    var dy = Math.abs(gy1 - gy0);
    var sx = gx0 < gx1 ? 1 : -1;
    var sy = gy0 < gy1 ? 1 : -1;
    var err = dx - dy;
    var t = Math.max(s, Math.round((thick || s) / s) * s);
    ctx.fillStyle = col;
    var guard = 0;
    while (guard++ < 1000) {
      ctx.fillRect(gx0 * s, gy0 * s, t, t);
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
    var s = 2;
    var rX = Math.max(s, Math.round(rx));
    var rY = Math.max(s, Math.round(ry));
    ctx.fillStyle = '#16112E';
    ctx.fillRect(Math.round(cx - rX), Math.round(cy - rY / 2), rX * 2, rY);
  }

  function pxDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherBand === 'function') {
      PA.fillDitherBand(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), topCol, botCol);
      return;
    }
    ctx.fillStyle = topCol;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h / 2));
    ctx.fillStyle = botCol;
    ctx.fillRect(Math.round(x), Math.round(y + h / 2), Math.round(w), Math.round(h - h / 2));
  }

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, Math.round(cx), Math.round(cy), Math.round(r), col, density);
      return;
    }
    var rr = Math.round(r * 0.7);
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx - rr), Math.round(cy - rr), rr * 2, rr * 2);
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
      return;
    }
    var PA = getPA();
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill || COL_CARD, border || COL_BORDER, shadow);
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
    ctx.fillStyle = fill || COL_CARD;
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 12);
    ctx.save();
    ctx.font = '900 ' + px + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 2, Math.round(y) + 2);
    }
    ctx.fillStyle = color || COL_TEXT;
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function shortName(p) {
    if (!p || !p.name) return 'Oyuncu';
    return String(p.name).slice(0, 7);
  }

  function getPlayerColor(p, idx) {
    if (p && p.color) return p.color;
    return SEAT_FALLBACK_COLORS[(idx || 0) % SEAT_FALLBACK_COLORS.length];
  }

  function cellCoordName(cellIndex) {
    var r = Math.floor(cellIndex / 4);
    var c = cellIndex % 4;
    return COL_LABELS[c] + ROW_LABELS[r];
  }

  function cellQuadrant(cellIndex) {
    var r = Math.floor(cellIndex / 4);
    var c = cellIndex % 4;
    return (r >= 2 ? 2 : 0) + (c >= 2 ? 1 : 0);
  }

  function getCellRect(cellIndex) {
    var r = Math.floor(cellIndex / 4);
    var c = cellIndex % 4;
    var x = GRID_X + c * CELL_SIZE + (c >= 1 ? INNER_GAP : 0) + (c >= 2 ? (QUAD_GAP - INNER_GAP) : 0) + (c >= 3 ? INNER_GAP : 0);
    var y = GRID_Y + r * CELL_SIZE + (r >= 1 ? INNER_GAP : 0) + (r >= 2 ? (QUAD_GAP - INNER_GAP) : 0) + (r >= 3 ? INNER_GAP : 0);
    return { x: x, y: y, w: CELL_SIZE, h: CELL_SIZE, cx: x + CELL_SIZE / 2, cy: y + CELL_SIZE / 2, row: r, col: c };
  }

  function getQuadrantRect(qIdx) {
    var q = QUADRANTS[qIdx];
    var topLeft = getCellRect(q.cells[0]);
    var botRight = getCellRect(q.cells[3]);
    return {
      x: topLeft.x,
      y: topLeft.y,
      w: (botRight.x + botRight.w) - topLeft.x,
      h: (botRight.y + botRight.h) - topLeft.y
    };
  }

  function findCellAtPoint(px, py) {
    for (var i = 0; i < 16; i++) {
      var rect = getCellRect(i);
      if (hitRect(px, py, rect)) {
        return i;
      }
    }
    return -1;
  }

  function cloneMap(obj) {
    var out = {};
    if (!obj) return out;
    var keys = Object.keys(obj);
    for (var i = 0; i < keys.length; i++) {
      out[keys[i]] = obj[keys[i]];
    }
    return out;
  }

  function shuffleArray(arr, rng) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  // Pixel art drawing helpers (crisp integer geometry)
  function drawTreasureIcon(ctx, cx, cy, animTime, compact) {
    var x = Math.round(cx);
    var y = Math.round(cy);
    var s = compact ? 2 : 3;

    ctx.save();
    // Stepped Bayer-dithered golden glow halo & contact shadow
    var pulse = 0.28 + 0.14 * Math.sin(animTime * 5.2);
    pxDitherRadial(ctx, x, y, 6 * s, 'rgba(255, 230, 0, ' + pulse.toFixed(2) + ')', 0.55);
    pxContactShadow(ctx, x, y + 4 * s, 5 * s, 2 * s);

    // Chest hue-shifted deep indigo outline
    ctx.fillStyle = '#121024';
    ctx.fillRect(x - 5 * s, y - 3 * s, 10 * s, 7 * s);
    ctx.fillRect(x - 4 * s, y - 4 * s, 8 * s, 1 * s);

    // Chest lid & base (amber/gold wood)
    ctx.fillStyle = '#C97A10';
    ctx.fillRect(x - 4 * s, y - 3 * s, 8 * s, 2 * s);
    ctx.fillStyle = '#9E5808';
    ctx.fillRect(x - 4 * s, y, 8 * s, 3 * s);

    // Gleaming gold bars peeking out
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(x - 4 * s, y - 1 * s, 8 * s, 2 * s);
    ctx.fillStyle = '#FFF9B8';
    ctx.fillRect(x - 3 * s, y - 1 * s, 3 * s, 1 * s);
    ctx.fillRect(x + 1 * s, y - 1 * s, 2 * s, 1 * s);

    // Gold metal bands & clasp
    ctx.fillStyle = '#FF9933';
    ctx.fillRect(x - 3 * s, y - 3 * s, 1 * s, 6 * s);
    ctx.fillRect(x + 2 * s, y - 3 * s, 1 * s, 6 * s);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(x - 1 * s, y - 1 * s, 2 * s, 2 * s);

    // Animated pixel sparkles
    var sp = Math.floor(animTime * 4) % 2;
    ctx.fillStyle = '#FFFFFF';
    if (sp === 0) {
      ctx.fillRect(x - 5 * s, y - 4 * s, s, s);
      ctx.fillRect(x + 4 * s, y - 3 * s, s, s);
    } else {
      ctx.fillRect(x + 3 * s, y - 5 * s, s, s);
      ctx.fillRect(x - 4 * s, y + 3 * s, s, s);
    }
    ctx.restore();
  }

  function drawMineIcon(ctx, cx, cy, animTime, compact) {
    var x = Math.round(cx);
    var y = Math.round(cy);
    var s = compact ? 2 : 3;

    ctx.save();
    // Danger red Bayer-dither glow pulse & contact shadow
    var blink = Math.sin(animTime * 7.5) > 0;
    pxDitherRadial(ctx, x, y, 6 * s, blink ? 'rgba(255, 51, 102, 0.30)' : 'rgba(255, 51, 102, 0.14)', 0.55);
    pxContactShadow(ctx, x, y + 4 * s, 4 * s, 2 * s);

    // Spikes (8 directions)
    ctx.fillStyle = '#8FA0C8';
    ctx.fillRect(x - 1 * s, y - 5 * s, 2 * s, 10 * s);
    ctx.fillRect(x - 5 * s, y - 1 * s, 10 * s, 2 * s);
    ctx.fillRect(x - 4 * s, y - 4 * s, 2 * s, 2 * s);
    ctx.fillRect(x + 2 * s, y - 4 * s, 2 * s, 2 * s);
    ctx.fillRect(x - 4 * s, y + 2 * s, 2 * s, 2 * s);
    ctx.fillRect(x + 2 * s, y + 2 * s, 2 * s, 2 * s);

    // Mine iron body outline
    ctx.fillStyle = '#121024';
    ctx.fillRect(x - 4 * s, y - 3 * s, 8 * s, 6 * s);
    ctx.fillRect(x - 3 * s, y - 4 * s, 6 * s, 8 * s);

    // Iron shell shading
    ctx.fillStyle = '#3A4266';
    ctx.fillRect(x - 3 * s, y - 3 * s, 6 * s, 6 * s);
    ctx.fillStyle = '#5D6A99';
    ctx.fillRect(x - 3 * s, y - 3 * s, 2 * s, 2 * s);

    // Blinking crimson detonator core
    ctx.fillStyle = blink ? '#FF3366' : '#9E1A3B';
    ctx.fillRect(x - 1 * s, y - 1 * s, 2 * s, 2 * s);
    if (blink) {
      ctx.fillStyle = '#FFD1DC';
      ctx.fillRect(x - 1 * s, y - 1 * s, s, s);
    }
    ctx.restore();
  }

  function drawEmptyWaterIcon(ctx, cx, cy, animTime) {
    var x = Math.round(cx);
    var y = Math.round(cy);
    var shift = Math.round(Math.sin(animTime * 2.2 + cx * 0.05) * 2);
    ctx.save();
    ctx.fillStyle = '#1E4663';
    ctx.fillRect(x - 12 + shift, y - 2, 8, 2);
    ctx.fillRect(x + 2 - shift, y + 4, 10, 2);
    ctx.fillStyle = '#2B6287';
    ctx.fillRect(x - 4 + shift, y - 6, 6, 2);
    ctx.restore();
  }

  function drawFlareIcon(ctx, cx, cy, animTime, primaryColor, count) {
    var x = Math.round(cx);
    var y = Math.round(cy);
    var pulse = Math.sin(animTime * 8.0);

    ctx.save();
    // Pulsing golden beacon ring
    var ringR = Math.round(8 + (pulse * 0.5 + 0.5) * 4);
    ctx.strokeStyle = 'rgba(255, 230, 0, ' + (0.45 + 0.35 * (pulse * 0.5 + 0.5)).toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - ringR, y - ringR, ringR * 2, ringR * 2);

    // Flare dark silhouette
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(x - 6, y - 8, 12, 16);

    // Bright flame tip
    ctx.fillStyle = pulse > 0 ? '#FFFFFF' : '#FFF7A8';
    ctx.fillRect(x - 2, y - 7, 4, 4);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(x - 4, y - 4, 8, 4);

    // Buoy collar (player accent color)
    ctx.fillStyle = primaryColor || '#FFE600';
    ctx.fillRect(x - 5, y, 10, 4);
    ctx.fillStyle = '#FF9933';
    ctx.fillRect(x - 3, y + 4, 6, 3);

    // Multiple flare badge if >1
    if (count > 1) {
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(x + 3, y - 10, 12, 11);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(x + 4, y - 9, 10, 9);
      drawText(ctx, 'x' + count, x + 9, y - 4, 7, '#0B0C18', 'center', null);
    }
    ctx.restore();
  }

  function drawSubmarineIcon(ctx, cx, cy, color) {
    var x = Math.round(cx);
    var y = Math.round(cy);
    ctx.save();
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(x - 10, y - 4, 20, 9);
    ctx.fillRect(x - 3, y - 8, 6, 4);
    ctx.fillStyle = color || COL_CYAN;
    ctx.fillRect(x - 8, y - 2, 16, 5);
    ctx.fillRect(x - 2, y - 6, 4, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 5, y - 1, 2, 2);
    ctx.fillRect(x, y - 1, 2, 2);
    ctx.fillRect(x + 4, y - 1, 2, 2);
    ctx.restore();
  }

  // Register Mini-Game #33
  window.LemonBox.registerGame({
    id: GAME_ID,
    number: GAME_NUMBER,
    title: GAME_TITLE,
    genre: GAME_GENRE,
    category: GAME_CATEGORY,
    duration: GAME_DURATION,
    turnBased: true,
    totalRounds: 4,
    accent: GAME_ACCENT,
    ruleText: GAME_RULE,

    create: function (api) {
      var players = api.players || [];
      var localId = api.localPlayerId;
      var isHost = !!api.isHost;

      // Shared public / view state
      var started = false;
      var destroyed = false;
      var phase = 'ready'; // 'ready' | 'flare' | 'dive' | 'reveal' | 'ended'
      var roundNum = 1;
      var phaseTimer = 0;
      var phaseMaxTime = FLARE_DURATION;
      var lastTickSec = -1;
      var matchEndTimer = 0;
      var animTime = 0;
      var sweepAngle = -Math.PI / 2;
      var revealFlash = 0;
      var cursorCell = 0;

      // Local player's PRIVATE secret state (ONLY their own 2x2 quadrant)
      var localSecret = null; // { round, quadrantIndex, cells: [...], cellMap: {} }

      // Public round state synced across players
      var flares = {}; // playerId -> cellIndex
      var flareLocked = {}; // playerId -> boolean
      var diveReady = {}; // playerId -> boolean (whether player has locked dive)

      // Local player's own dive choice during Phase 2
      var localDiveCell = -1;
      var localDiveLocked = false;

      // Reveal phase public snapshot (ONLY populated in Phase 3)
      var revealedBoard = null; // Array(16) of 'treasure'|'mine'|'empty'
      var revealedQuadrantOwners = null; // quadrantIndex -> playerId
      var revealedDives = null; // playerId -> cellIndex
      var revealedResults = null; // playerId -> { diveCell, cellType, baseDelta, bluffBonus, totalDelta, luredCount }
      var revealedBluffLinks = []; // [{ blufferId, victimId, cellIndex }]
      var revealSummaryText = '';
      var revealSummaryColor = COL_MINT;

      // Host-only secret & bot state (NEVER sent to guests!)
      var hostBoard = null; // Array(16)
      var hostQuadrantOwners = {}; // quadrantIndex -> playerId
      var hostSecrets = {}; // playerId -> { round, quadrantIndex, cells, treasureCell, mineCell, emptyCells }
      var hostDives = {}; // playerId -> cellIndex
      var hostDiveLocked = {}; // playerId -> boolean
      var hostBotPlans = {}; // botId -> { flareDelay, flareCell, flareDone, diveDelay, diveDone, isMineTrap }
      var hostBluffHistory = {}; // playerId -> { total, fake, honest }

      // Ambient submarine bubbles & sonar pings
      var bubbles = [];
      var pings = [];

      function initAmbient() {
        bubbles = [];
        for (var i = 0; i < 16; i++) {
          bubbles.push({
            x: 18 + Math.floor(api.rng() * 324),
            y: 80 + Math.floor(api.rng() * 440),
            r: 2 + Math.floor(api.rng() * 3),
            speed: 14 + api.rng() * 22,
            wobble: api.rng() * Math.PI * 2
          });
        }
      }

      function addSonarPing(x, y, color) {
        pings.push({ x: x, y: y, r: 4, maxR: 38, color: color || COL_MINT, alpha: 1.0 });
      }

      function findPlayer(pid) {
        for (var i = 0; i < players.length; i++) {
          if (players[i].id === pid) return players[i];
        }
        return null;
      }

      function getPlayerIndex(pid) {
        for (var i = 0; i < players.length; i++) {
          if (players[i].id === pid) return i;
        }
        return 0;
      }

      function getScoreMap() {
        var m = {};
        for (var i = 0; i < players.length; i++) {
          m[players[i].id] = players[i].score || 0;
        }
        return m;
      }

      function syncScoresFromMap(scoreMap) {
        if (!scoreMap) return;
        for (var i = 0; i < players.length; i++) {
          var pid = players[i].id;
          if (typeof scoreMap[pid] === 'number') {
            api.setScore(pid, scoreMap[pid]);
          }
        }
      }

      function initBluffHistory() {
        hostBluffHistory = {};
        for (var i = 0; i < players.length; i++) {
          hostBluffHistory[players[i].id] = { total: 0, fake: 0, honest: 0 };
        }
      }

      function buildBoard() {
        var board = new Array(16);
        for (var q = 0; q < 4; q++) {
          var qCells = QUADRANTS[q].cells;
          var types = shuffleArray(['treasure', 'mine', 'empty', 'empty'], api.rng);
          for (var j = 0; j < 4; j++) {
            board[qCells[j]] = types[j];
          }
        }
        return board;
      }

      function extractQuadrantPayload(board, round, qIdx) {
        var q = QUADRANTS[qIdx];
        var cells = [];
        var treasureCell = -1;
        var mineCell = -1;
        var emptyCells = [];
        for (var i = 0; i < q.cells.length; i++) {
          var ci = q.cells[i];
          var t = board[ci];
          cells.push({
            cellIndex: ci,
            row: Math.floor(ci / 4),
            col: ci % 4,
            localIndex: i,
            type: t
          });
          if (t === 'treasure') treasureCell = ci;
          else if (t === 'mine') mineCell = ci;
          else emptyCells.push(ci);
        }
        return {
          payload: {
            round: round,
            quadrantIndex: qIdx,
            cells: cells
          },
          meta: {
            round: round,
            quadrantIndex: qIdx,
            cells: cells,
            treasureCell: treasureCell,
            mineCell: mineCell,
            emptyCells: emptyCells
          }
        };
      }

      // Smart Bot Decision Logic:
      // - Knows its own secret quadrant's real treasure and mine.
      // - 40% probability: drops a fake golden flare on its OWN quadrant's mine to trap opponents.
      // - 60% probability: drops an honest/decoy flare and aims to secure treasure.
      // - In Phase 2 (Dive): 60% probability dives into its own known real treasure;
      //   40% probability dives into another quadrant by weighing flare trustworthiness.
      function planBotForRound(bot, secretMeta) {
        var diff = bot.difficulty || 'normal';
        var trapChance = 0.40;
        if (diff === 'hard') trapChance = 0.44;
        else if (diff === 'easy') trapChance = 0.36;

        var rollTrap = api.rng();
        var isMineTrap = rollTrap < trapChance;
        var flareCell = secretMeta.mineCell;

        if (!isMineTrap) {
          var r2 = api.rng();
          if (r2 < 0.42) {
            // Honest flare on own real treasure (builds trust or reverse-bluff)
            flareCell = secretMeta.treasureCell;
          } else if (r2 < 0.72 && secretMeta.emptyCells.length > 0) {
            // Decoy flare on an empty water cell inside own quadrant
            flareCell = secretMeta.emptyCells[Math.floor(api.rng() * secretMeta.emptyCells.length)];
          } else {
            // Distraction flare on a cell in another quadrant
            var otherCells = [];
            for (var c = 0; c < 16; c++) {
              if (cellQuadrant(c) !== secretMeta.quadrantIndex) {
                otherCells.push(c);
              }
            }
            flareCell = otherCells[Math.floor(api.rng() * otherCells.length)];
          }
        }

        var flareDelay = 0.9 + api.rng() * 3.1;
        var diveDelay = 1.0 + api.rng() * 3.6;

        return {
          flareDelay: flareDelay,
          flareCell: flareCell,
          flareDone: false,
          diveDelay: diveDelay,
          diveDone: false,
          isMineTrap: isMineTrap
        };
      }

      function chooseBotDiveCell(bot) {
        var secret = hostSecrets[bot.id];
        if (!secret) return Math.floor(api.rng() * 16);

        var diff = bot.difficulty || 'normal';
        var ownTreasureChance = 0.60;
        if (diff === 'hard') ownTreasureChance = 0.64;
        else if (diff === 'easy') ownTreasureChance = 0.56;

        // 60% chance: dive directly into own known real treasure
        if (api.rng() < ownTreasureChance) {
          return secret.treasureCell;
        }

        // 40% chance: dive into another quadrant while weighing flare trustworthiness
        var ownQ = secret.quadrantIndex;
        var candidateScores = [];
        var oppFlaresByCell = {};

        for (var i = 0; i < players.length; i++) {
          var op = players[i];
          if (op.id === bot.id) continue;
          var fc = flares[op.id];
          if (typeof fc === 'number' && fc >= 0 && fc < 16 && cellQuadrant(fc) !== ownQ) {
            if (!oppFlaresByCell[fc]) oppFlaresByCell[fc] = [];
            oppFlaresByCell[fc].push(op.id);
          }
        }

        for (var ci = 0; ci < 16; ci++) {
          if (cellQuadrant(ci) === ownQ) continue;
          var weight = 1.0;
          var flareOwners = oppFlaresByCell[ci];
          if (flareOwners && flareOwners.length > 0) {
            var avgTrust = 0;
            for (var k = 0; k < flareOwners.length; k++) {
              var ownerId = flareOwners[k];
              var hist = hostBluffHistory[ownerId] || { total: 0, fake: 0, honest: 0 };
              var ownerTrust;
              if (hist.total === 0) {
                // Unknown reputation: easy bots trust more, hard bots are skeptical
                ownerTrust = diff === 'easy' ? 0.72 : (diff === 'hard' ? 0.38 : 0.55);
              } else {
                var honestRatio = (hist.honest + 0.5) / (hist.total + 1.0);
                ownerTrust = honestRatio;
              }
              avgTrust += ownerTrust;
            }
            avgTrust /= flareOwners.length;

            if (diff === 'easy') {
              // Gullible: shiny flares attract easy bots strongly
              weight = 1.8 + avgTrust * 2.2;
            } else if (diff === 'normal') {
              // Weighs flare trust balanced against skepticism
              weight = avgTrust >= 0.5 ? (1.2 + avgTrust * 1.8) : (0.5 + avgTrust * 0.9);
            } else {
              // Hard: avoids known bluffers' flares and favors credible flares or unflagged cells
              weight = avgTrust >= 0.58 ? (1.6 + avgTrust * 2.0) : (0.25 + avgTrust * 0.6);
            }
          } else {
            // Unflagged cell in another quadrant
            weight = diff === 'hard' ? 1.15 : 0.85;
          }
          candidateScores.push({ cellIndex: ci, weight: Math.max(0.1, weight) });
        }

        var totalW = 0;
        for (var s = 0; s < candidateScores.length; s++) {
          totalW += candidateScores[s].weight;
        }
        var pick = api.rng() * totalW;
        var acc = 0;
        for (var m = 0; m < candidateScores.length; m++) {
          acc += candidateScores[m].weight;
          if (pick <= acc) {
            return candidateScores[m].cellIndex;
          }
        }
        return candidateScores[0].cellIndex;
      }

      // Host: Start a new sonar round
      function hostStartRound(newRound) {
        roundNum = newRound;
        if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
        phase = 'flare';
        phaseTimer = FLARE_DURATION;
        phaseMaxTime = FLARE_DURATION;
        lastTickSec = -1;
        revealFlash = 0;

        flares = {};
        flareLocked = {};
        diveReady = {};
        hostDives = {};
        hostDiveLocked = {};
        localDiveCell = -1;
        localDiveLocked = false;
        revealedBoard = null;
        revealedQuadrantOwners = null;
        revealedDives = null;
        revealedResults = null;
        revealedBluffLinks = [];
        revealSummaryText = '';

        // Generate fresh 4x4 board and assign distinct quadrants to each player
        hostBoard = buildBoard();
        hostQuadrantOwners = {};
        hostSecrets = {};
        hostBotPlans = {};

        var shuffledQuads = shuffleArray([0, 1, 2, 3], api.rng);
        for (var i = 0; i < players.length; i++) {
          var p = players[i];
          var qIdx = shuffledQuads[i % 4];
          hostQuadrantOwners[qIdx] = p.id;
          var extracted = extractQuadrantPayload(hostBoard, roundNum, qIdx);
          hostSecrets[p.id] = extracted.meta;

          // CRITICAL: Send ONLY this player's 2x2 quadrant privately!
          api.sendPrivate(p.id, extracted.payload);

          if (p.isBot) {
            hostBotPlans[p.id] = planBotForRound(p, extracted.meta);
          }
        }

        // Broadcast ONLY public round metadata (NEVER any secrets!)
        api.broadcastPublic({
          type: 'ROUND_START',
          round: roundNum,
          phase: 'flare',
          phaseTimer: phaseTimer,
          scores: getScoreMap()
        });

        // Position keyboard cursor inside local player's quadrant
        if (localSecret && localSecret.cells && localSecret.cells.length > 0) {
          cursorCell = localSecret.cells[0].cellIndex;
        }

        api.sfx.start();
      }

      function allPlayersFlareLocked() {
        for (var i = 0; i < players.length; i++) {
          if (!flareLocked[players[i].id]) return false;
        }
        return true;
      }

      function allPlayersDiveLocked() {
        for (var i = 0; i < players.length; i++) {
          if (!hostDiveLocked[players[i].id]) return false;
        }
        return true;
      }

      function hostApplyFlare(pid, cellIndex, lock) {
        if (phase !== 'flare') return;
        if (typeof cellIndex !== 'number' || cellIndex < 0 || cellIndex > 15) return;
        if (flareLocked[pid] && !lock) return;

        var changedCell = flares[pid] !== cellIndex;
        flares[pid] = cellIndex;
        if (lock) {
          flareLocked[pid] = true;
        }

        var rect = getCellRect(cellIndex);
        var pObj = findPlayer(pid);
        var pCol = getPlayerColor(pObj, getPlayerIndex(pid));
        if (changedCell || lock) {
          addSonarPing(rect.cx, rect.cy, lock ? COL_YELLOW : pCol);
          if (pid === localId) {
            api.burst(rect.cx, rect.cy, lock ? COL_YELLOW : pCol, lock ? 10 : 6);
            if (lock) api.sfx.good();
            else api.sfx.tap();
          }
        }

        if (allPlayersFlareLocked() && phaseTimer > FAST_ADVANCE_BUFFER) {
          phaseTimer = FAST_ADVANCE_BUFFER;
        }

        api.broadcastPublic({
          type: 'FLARES_UPDATE',
          round: roundNum,
          flares: cloneMap(flares),
          flareLocked: cloneMap(flareLocked),
          phaseTimer: phaseTimer
        });
      }

      function hostEnterDivePhase() {
        // Auto-place flare for any player who didn't place one
        for (var i = 0; i < players.length; i++) {
          var p = players[i];
          if (typeof flares[p.id] !== 'number') {
            if (p.isBot && hostBotPlans[p.id]) {
              flares[p.id] = hostBotPlans[p.id].flareCell;
            } else {
              var sec = hostSecrets[p.id];
              flares[p.id] = sec ? sec.cells[Math.floor(api.rng() * 4)].cellIndex : Math.floor(api.rng() * 16);
            }
          }
          flareLocked[p.id] = true;
        }

        phase = 'dive';
        phaseTimer = DIVE_DURATION;
        phaseMaxTime = DIVE_DURATION;
        lastTickSec = -1;
        diveReady = {};
        hostDives = {};
        hostDiveLocked = {};
        localDiveCell = -1;
        localDiveLocked = false;

        api.broadcastPublic({
          type: 'PHASE_DIVE',
          round: roundNum,
          flares: cloneMap(flares),
          phaseTimer: phaseTimer
        });

        api.sfx.tap();
      }

      function hostApplyDive(pid, cellIndex, lock) {
        if (phase !== 'dive') return;
        if (typeof cellIndex !== 'number' || cellIndex < 0 || cellIndex > 15) return;
        if (hostDiveLocked[pid] && !lock) return;

        hostDives[pid] = cellIndex;
        if (lock) {
          hostDiveLocked[pid] = true;
          diveReady[pid] = true;
        }

        if (pid === localId) {
          localDiveCell = cellIndex;
          if (lock) localDiveLocked = true;
          var rect = getCellRect(cellIndex);
          addSonarPing(rect.cx, rect.cy, COL_CYAN);
          api.burst(rect.cx, rect.cy, COL_CYAN, lock ? 10 : 6);
          if (lock) api.sfx.good();
          else api.sfx.tap();
        }

        if (allPlayersDiveLocked() && phaseTimer > FAST_ADVANCE_BUFFER) {
          phaseTimer = FAST_ADVANCE_BUFFER;
        }

        // Broadcast ONLY who is ready/locked, NEVER reveal dive cell coordinates before Phase 3!
        api.broadcastPublic({
          type: 'DIVE_STATUS',
          round: roundNum,
          diveReady: cloneMap(diveReady),
          phaseTimer: phaseTimer
        });
      }

      function applyRevealFeedback() {
        revealFlash = 1.0;
        var localRes = revealedResults ? revealedResults[localId] : null;

        // Visual bursts on every player's dive cell
        if (revealedDives && revealedBoard) {
          for (var i = 0; i < players.length; i++) {
            var p = players[i];
            var dc = revealedDives[p.id];
            if (typeof dc !== 'number' || dc < 0 || dc > 15) continue;
            var rect = getCellRect(dc);
            var cellType = revealedBoard[dc];
            if (cellType === 'treasure') {
              api.burst(rect.cx, rect.cy, COL_YELLOW, p.id === localId ? 16 : 9);
              addSonarPing(rect.cx, rect.cy, COL_YELLOW);
              if (p.id === localId) {
                api.popup(rect.cx, rect.cy - 12, '+30 HAZİNE!', COL_YELLOW);
              }
            } else if (cellType === 'mine') {
              api.burst(rect.cx, rect.cy, COL_PINK, p.id === localId ? 18 : 10);
              addSonarPing(rect.cx, rect.cy, COL_PINK);
              if (p.id === localId) {
                api.popup(rect.cx, rect.cy - 12, '-20 MAYIN!', COL_PINK);
              }
            } else {
              api.burst(rect.cx, rect.cy, COL_CYAN, 5);
              if (p.id === localId) {
                api.popup(rect.cx, rect.cy - 10, 'BOŞ SU', COL_MUTED);
              }
            }
          }
        }

        // Bluff bonus popups
        if (revealedBluffLinks && revealedBluffLinks.length > 0) {
          for (var b = 0; b < revealedBluffLinks.length; b++) {
            var link = revealedBluffLinks[b];
            var lRect = getCellRect(link.cellIndex);
            if (link.blufferId === localId) {
              api.popup(lRect.cx, lRect.cy + 14, '+15 BLÖF!', COL_PURPLE);
              api.burst(lRect.cx, lRect.cy, COL_PURPLE, 12);
            }
          }
        }

        // Audio & screen shake tailored to local player outcome
        if (localRes) {
          var parts = [];
          if (localRes.cellType === 'treasure') parts.push('HAZİNE +30');
          else if (localRes.cellType === 'mine') parts.push('MAYIN -20');
          else parts.push('BOŞ SU 0');

          if (localRes.bluffBonus > 0) {
            parts.push('BLÖF +' + localRes.bluffBonus);
          }
          revealSummaryText = parts.join('  •  ');

          if (localRes.cellType === 'mine') {
            api.shake(11);
            api.sfx.bad();
            revealSummaryColor = localRes.totalDelta >= 0 ? COL_YELLOW : COL_PINK;
          } else if (localRes.cellType === 'treasure' && localRes.bluffBonus > 0) {
            api.shake(5);
            api.sfx.combo(3);
            revealSummaryColor = COL_MINT;
          } else if (localRes.totalDelta > 0) {
            api.sfx.good();
            revealSummaryColor = COL_MINT;
          } else {
            api.sfx.tap();
            revealSummaryColor = COL_CYAN;
          }
        } else {
          revealSummaryText = 'SONAR AÇILDI! TUR ' + roundNum + '/' + TOTAL_ROUNDS;
          revealSummaryColor = COL_MINT;
          api.sfx.tap();
        }
      }

      function hostEnterRevealPhase() {
        // Fill any missing dive selections
        for (var i = 0; i < players.length; i++) {
          var p = players[i];
          if (typeof hostDives[p.id] !== 'number') {
            if (p.isBot) {
              hostDives[p.id] = chooseBotDiveCell(p);
            } else {
              var sec = hostSecrets[p.id];
              hostDives[p.id] = sec ? sec.treasureCell : Math.floor(api.rng() * 16);
            }
          }
          hostDiveLocked[p.id] = true;
          diveReady[p.id] = true;
        }

        // Calculate scoring for every player
        var results = {};
        var bluffLinks = [];

        for (var j = 0; j < players.length; j++) {
          var pl = players[j];
          var dc = hostDives[pl.id];
          var cType = hostBoard[dc] || 'empty';
          var baseDelta = SCORE_EMPTY;
          if (cType === 'treasure') baseDelta = SCORE_TREASURE;
          else if (cType === 'mine') baseDelta = SCORE_MINE;

          results[pl.id] = {
            diveCell: dc,
            cellType: cType,
            baseDelta: baseDelta,
            bluffBonus: 0,
            totalDelta: baseDelta,
            luredCount: 0
          };
        }

        // Check fake flares -> +15 bluff bonus per opponent lured onto your fake flare
        for (var a = 0; a < players.length; a++) {
          var bluffer = players[a];
          var fCell = flares[bluffer.id];
          if (typeof fCell !== 'number' || fCell < 0 || fCell > 15) continue;

          var isFakeFlare = hostBoard[fCell] !== 'treasure';

          // Record bluff reputation for bot AI next round
          if (!hostBluffHistory[bluffer.id]) {
            hostBluffHistory[bluffer.id] = { total: 0, fake: 0, honest: 0 };
          }
          hostBluffHistory[bluffer.id].total += 1;
          if (isFakeFlare) hostBluffHistory[bluffer.id].fake += 1;
          else hostBluffHistory[bluffer.id].honest += 1;

          if (isFakeFlare) {
            for (var v = 0; v < players.length; v++) {
              var victim = players[v];
              if (victim.id === bluffer.id) continue;
              if (hostDives[victim.id] === fCell) {
                results[bluffer.id].bluffBonus += SCORE_BLUFF_BONUS;
                results[bluffer.id].totalDelta += SCORE_BLUFF_BONUS;
                results[bluffer.id].luredCount += 1;
                bluffLinks.push({
                  blufferId: bluffer.id,
                  victimId: victim.id,
                  cellIndex: fCell
                });
              }
            }
          }
        }

        // Commit scores on Host
        for (var s = 0; s < players.length; s++) {
          var sp = players[s];
          var delta = results[sp.id].totalDelta;
          if (delta !== 0) {
            api.addScore(sp.id, delta);
          }
        }

        phase = 'reveal';
        phaseTimer = REVEAL_DURATION;
        phaseMaxTime = REVEAL_DURATION;
        lastTickSec = -1;

        revealedBoard = hostBoard.slice();
        revealedQuadrantOwners = cloneMap(hostQuadrantOwners);
        revealedDives = cloneMap(hostDives);
        revealedResults = results;
        revealedBluffLinks = bluffLinks;

        api.broadcastPublic({
          type: 'REVEAL',
          round: roundNum,
          board: revealedBoard.slice(),
          quadrantOwners: cloneMap(revealedQuadrantOwners),
          flares: cloneMap(flares),
          dives: cloneMap(revealedDives),
          roundResults: results,
          bluffLinks: bluffLinks,
          scores: getScoreMap(),
          phaseTimer: phaseTimer
        });

        applyRevealFeedback();
      }

      function hostFinishMatch() {
        if (phase === 'ended') return;
        phase = 'ended';
        matchEndTimer = MATCH_END_DURATION;
        api.broadcastPublic({
          type: 'MATCH_END',
          scores: getScoreMap()
        });
        api.sfx.win();
      }

      function updateBots(dt) {
        if (!isHost) return;
        if (phase === 'flare') {
          var elapsedFlare = FLARE_DURATION - phaseTimer;
          for (var i = 0; i < players.length; i++) {
            var bp = players[i];
            if (!bp.isBot) continue;
            var plan = hostBotPlans[bp.id];
            if (plan && !plan.flareDone && elapsedFlare >= plan.flareDelay) {
              plan.flareDone = true;
              hostApplyFlare(bp.id, plan.flareCell, true);
            }
          }
        } else if (phase === 'dive') {
          var elapsedDive = DIVE_DURATION - phaseTimer;
          for (var j = 0; j < players.length; j++) {
            var dp = players[j];
            if (!dp.isBot) continue;
            var dPlan = hostBotPlans[dp.id];
            if (dPlan && !dPlan.diveDone && elapsedDive >= dPlan.diveDelay) {
              dPlan.diveDone = true;
              var targetCell = chooseBotDiveCell(dp);
              hostApplyDive(dp.id, targetCell, true);
            }
          }
        }
      }

      // Local player input helpers
      function submitLocalCellPick(cellIndex) {
        if (!started || destroyed) return;
        if (cellIndex < 0 || cellIndex > 15) return;
        cursorCell = cellIndex;

        if (phase === 'flare') {
          if (flareLocked[localId]) return;
          if (isHost) {
            hostApplyFlare(localId, cellIndex, false);
          } else {
            flares[localId] = cellIndex;
            var fRect = getCellRect(cellIndex);
            addSonarPing(fRect.cx, fRect.cy, COL_YELLOW);
            api.burst(fRect.cx, fRect.cy, COL_YELLOW, 6);
            api.sfx.tap();
            api.sendAction({ type: 'FLARE', cellIndex: cellIndex, lock: false });
          }
        } else if (phase === 'dive') {
          if (localDiveLocked) return;
          if (isHost) {
            hostApplyDive(localId, cellIndex, false);
          } else {
            localDiveCell = cellIndex;
            var dRect = getCellRect(cellIndex);
            addSonarPing(dRect.cx, dRect.cy, COL_CYAN);
            api.burst(dRect.cx, dRect.cy, COL_CYAN, 6);
            api.sfx.tap();
            api.sendAction({ type: 'DIVE', cellIndex: cellIndex, lock: false });
          }
        }
      }

      function submitLocalLock() {
        if (!started || destroyed) return;
        if (phase === 'flare') {
          if (flareLocked[localId]) return;
          var chosenF = flares[localId];
          if (typeof chosenF !== 'number') return;
          if (isHost) {
            hostApplyFlare(localId, chosenF, true);
          } else {
            flareLocked[localId] = true;
            api.sfx.good();
            api.sendAction({ type: 'FLARE', cellIndex: chosenF, lock: true });
          }
        } else if (phase === 'dive') {
          if (localDiveLocked) return;
          if (localDiveCell < 0) return;
          if (isHost) {
            hostApplyDive(localId, localDiveCell, true);
          } else {
            localDiveLocked = true;
            diveReady[localId] = true;
            api.sfx.good();
            api.sendAction({ type: 'DIVE', cellIndex: localDiveCell, lock: true });
          }
        }
      }

      // Rendering sub-routines
      function drawBackground(ctx) {
        ctx.fillStyle = COL_BG;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Stepped deep-sea trench pixel bands with 4x4 Bayer dither transitions
        var bands = ['#121024', '#0D1428', '#0C182D', '#0B1424', '#121024'];
        var bandH = Math.ceil(LOGICAL_H / bands.length);
        for (var i = 0; i < bands.length; i++) {
          var by0 = i * bandH;
          ctx.fillStyle = bands[i];
          ctx.fillRect(0, by0, LOGICAL_W, bandH);
          if (i < bands.length - 1) {
            pxDitherBand(ctx, 0, by0 + bandH - 16, LOGICAL_W, 16, bands[i], bands[i + 1]);
          }
        }

        // Subtle horizontal pixel scanlines
        ctx.fillStyle = 'rgba(0, 255, 157, 0.025)';
        for (var y = 0; y < LOGICAL_H; y += 6) {
          ctx.fillRect(0, y, LOGICAL_W, 2);
        }

        // Ambient rising pixel bubbles
        for (var b = 0; b < bubbles.length; b++) {
          var bub = bubbles[b];
          var bx = Math.round(bub.x + Math.sin(animTime * 1.8 + bub.wobble) * 4);
          var by = Math.round(bub.y);
          var br = Math.max(2, Math.round(bub.r));
          ctx.fillStyle = 'rgba(0, 240, 255, 0.16)';
          ctx.fillRect(bx, by, br, br);
          ctx.fillStyle = 'rgba(244, 246, 255, 0.28)';
          ctx.fillRect(bx, by, 2, 2);
        }
      }

      function drawTopBanner(ctx) {
        var accent = COL_MINT;
        var phaseLabel = 'HAZIRLAN';
        if (phase === 'flare') {
          accent = COL_YELLOW;
          phaseLabel = '1. FİŞEK BLÖFÜ';
        } else if (phase === 'dive') {
          accent = COL_CYAN;
          phaseLabel = '2. DALIŞ SEÇİMİ';
        } else if (phase === 'reveal') {
          accent = COL_MINT;
          phaseLabel = '3. SONAR AÇILIŞI';
        } else if (phase === 'ended') {
          accent = COL_PURPLE;
          phaseLabel = 'SONAR TAMAMLANDI';
        }

        drawBox(ctx, TOP_RECT.x, TOP_RECT.y, TOP_RECT.w, TOP_RECT.h, COL_PANEL, accent, COL_SHADOW);

        // Round label & phase heading (all >= 12px from borders)
        drawText(ctx, 'TUR ' + roundNum + '/' + TOTAL_ROUNDS + '  •  SAHTE RADAR', TOP_RECT.x + 12, TOP_RECT.y + 16, 9, COL_MINT, 'left', COL_SHADOW);
        drawText(ctx, phaseLabel, TOP_RECT.x + 12, TOP_RECT.y + 38, 13, accent, 'left', COL_SHADOW);

        // Phase countdown badge on right
        var timerBoxX = TOP_RECT.x + TOP_RECT.w - 76;
        var timerBoxY = TOP_RECT.y + 8;
        var timerBoxW = 66;
        var timerBoxH = 38;
        var urgent = (phase === 'flare' || phase === 'dive') && phaseTimer <= 2.0;
        var tBorder = urgent ? COL_PINK : COL_BORDER;
        var tCol = urgent ? COL_PINK : COL_TEXT;

        drawBox(ctx, timerBoxX, timerBoxY, timerBoxW, timerBoxH, COL_CARD_DARK, tBorder, null);
        var timeStr = (phase === 'ready' || phase === 'ended') ? '--' : (Math.max(0, phaseTimer).toFixed(1) + 's');
        drawText(ctx, timeStr, timerBoxX + timerBoxW / 2, timerBoxY + 19, 13, tCol, 'center', COL_SHADOW);

        // Slim phase progress bar at bottom edge of top banner
        var barX = TOP_RECT.x + 10;
        var barY = TOP_RECT.y + TOP_RECT.h - 8;
        var barW = TOP_RECT.w - 20;
        var ratio = phaseMaxTime > 0 ? clamp(phaseTimer / phaseMaxTime, 0, 1) : 1;
        ctx.fillStyle = '#090B16';
        ctx.fillRect(barX, barY, barW, 4);
        ctx.fillStyle = urgent ? COL_PINK : accent;
        ctx.fillRect(barX, barY, Math.round(barW * ratio), 4);
      }

      function drawSecretBar(ctx) {
        var hasSecret = localSecret && typeof localSecret.quadrantIndex === 'number';
        var qName = hasSecret ? QUADRANTS[localSecret.quadrantIndex].name : 'BEKLENİYOR';
        var barBorder = phase === 'reveal' ? COL_CYAN : COL_MINT;
        var barFill = phase === 'reveal' ? '#102138' : '#0B2424';

        drawBox(ctx, SECRET_BAR.x, SECRET_BAR.y, SECRET_BAR.w, SECRET_BAR.h, barFill, barBorder, COL_SHADOW);

        // Blinking security dot
        var dotOn = Math.floor(animTime * 3) % 2 === 0;
        ctx.fillStyle = dotOn ? COL_MINT : '#0E6B48';
        ctx.fillRect(SECRET_BAR.x + 10, SECRET_BAR.y + 17, 6, 6);

        var leftText = phase === 'reveal'
          ? 'TÜM SONAR AÇILDI'
          : ('GİZLİ EKRAN: ' + qName);
        drawText(ctx, leftText, SECRET_BAR.x + 22, SECRET_BAR.y + 20, 10, COL_MINT, 'left', COL_SHADOW);

        var rightText = '+30 ALTIN  -20 MAYIN';
        var rightColor = COL_YELLOW;
        if (phase === 'flare') {
          rightText = 'BLÖF +15 PUAN!';
          rightColor = COL_PURPLE;
        } else if (phase === 'dive') {
          rightText = 'SADECE SEN GÖRÜRSÜN';
          rightColor = COL_CYAN;
        } else if (phase === 'reveal') {
          rightText = '+30 / -20 / BLÖF +15';
          rightColor = COL_YELLOW;
        }
        drawText(ctx, rightText, SECRET_BAR.x + SECRET_BAR.w - 10, SECRET_BAR.y + 20, 9, rightColor, 'right', COL_SHADOW);
      }

      function getFlaresOnCell(cellIndex) {
        var list = [];
        for (var i = 0; i < players.length; i++) {
          var p = players[i];
          if (flares[p.id] === cellIndex) {
            list.push({ player: p, idx: i });
          }
        }
        return list;
      }

      function getRevealedDivesOnCell(cellIndex) {
        var list = [];
        if (!revealedDives) return list;
        for (var i = 0; i < players.length; i++) {
          var p = players[i];
          if (revealedDives[p.id] === cellIndex) {
            list.push({ player: p, idx: i });
          }
        }
        return list;
      }

      function drawRadarGrid(ctx) {
        // Submarine bulkhead outer housing
        drawBox(ctx, RADAR_FRAME.x, RADAR_FRAME.y, RADAR_FRAME.w, RADAR_FRAME.h, COL_SONAR_BG, COL_BULKHEAD, COL_SHADOW);

        // Subtle tiled pixel grid backing inside bulkhead
        var PA = getPA();
        if (PA && typeof PA.fillTileTexture === 'function') {
          ctx.save();
          ctx.globalAlpha = 0.28;
          PA.fillTileTexture(ctx, GRID_X - 4, GRID_Y - 4, 316, 316, 'grid');
          ctx.restore();
        }

        // Corner metal rivets
        var rivets = [
          [RADAR_FRAME.x + 5, RADAR_FRAME.y + 5],
          [RADAR_FRAME.x + RADAR_FRAME.w - 9, RADAR_FRAME.y + 5],
          [RADAR_FRAME.x + 5, RADAR_FRAME.y + RADAR_FRAME.h - 9],
          [RADAR_FRAME.x + RADAR_FRAME.w - 9, RADAR_FRAME.y + RADAR_FRAME.h - 9]
        ];
        for (var rv = 0; rv < rivets.length; rv++) {
          ctx.fillStyle = '#4C6494';
          ctx.fillRect(Math.round(rivets[rv][0]), Math.round(rivets[rv][1]), 4, 4);
          ctx.fillStyle = '#121024';
          ctx.fillRect(Math.round(rivets[rv][0]) + 2, Math.round(rivets[rv][1]) + 2, 2, 2);
        }

        // Crosshair quadrant dividers (vertical & horizontal center channels)
        ctx.fillStyle = '#1E3A54';
        ctx.fillRect(RADAR_CX - 1, GRID_Y - 2, 2, 312);
        ctx.fillRect(GRID_X - 2, RADAR_CY - 1, 312, 2);

        // Highlight local player's PRIVATE 2x2 quadrant during flare/dive
        var ownQIdx = (localSecret && typeof localSecret.quadrantIndex === 'number') ? localSecret.quadrantIndex : -1;
        if (ownQIdx >= 0) {
          var qr = getQuadrantRect(ownQIdx);
          var glowA = 0.55 + 0.30 * Math.sin(animTime * 4.0);
          ctx.save();
          ctx.strokeStyle = phase === 'reveal' ? 'rgba(0, 240, 255, 0.55)' : ('rgba(0, 255, 157, ' + glowA.toFixed(2) + ')');
          ctx.lineWidth = 3;
          ctx.strokeRect(Math.round(qr.x - 4), Math.round(qr.y - 4), Math.round(qr.w + 8), Math.round(qr.h + 8));
          ctx.restore();
        }

        // Draw all 16 sonar cells
        for (var ci = 0; ci < 16; ci++) {
          drawCell(ctx, ci, ownQIdx);
        }

        // Animated sonar sweep & concentric range rings clipped inside the radar interior
        ctx.save();
        ctx.beginPath();
        ctx.rect(GRID_X - 4, GRID_Y - 4, 316, 316);
        ctx.clip();

        // Concentric stepped pixel radar rings (zero ctx.arc)
        var radii = [56, 112, 162];
        for (var rr = 0; rr < radii.length; rr++) {
          pxStrokeCircle(ctx, RADAR_CX, RADAR_CY, radii[rr], 'rgba(0, 255, 157, 0.13)', 2);
        }

        // Sweeping sonar phosphor fan using stepped pixel arcs & Bresenham rays (zero ctx.arc)
        var sweepArcRadii = [34, 68, 102, 136, 170, 204];
        for (var sr = 0; sr < sweepArcRadii.length; sr++) {
          pxDrawArc(ctx, RADAR_CX, RADAR_CY, sweepArcRadii[sr], sweepAngle - 0.34, sweepAngle, 'rgba(0, 255, 157, 0.09)', 4);
        }
        for (var ray = 1; ray <= 4; ray++) {
          var rAng = sweepAngle - ray * 0.085;
          var rAlpha = (0.14 - ray * 0.025).toFixed(3);
          pxDrawLine(
            ctx,
            RADAR_CX,
            RADAR_CY,
            Math.round(RADAR_CX + Math.cos(rAng) * 225),
            Math.round(RADAR_CY + Math.sin(rAng) * 225),
            'rgba(0, 255, 157, ' + rAlpha + ')',
            2
          );
        }

        // Leading bright pixel sonar beam
        pxDrawLine(
          ctx,
          RADAR_CX,
          RADAR_CY,
          Math.round(RADAR_CX + Math.cos(sweepAngle) * 225),
          Math.round(RADAR_CY + Math.sin(sweepAngle) * 225),
          'rgba(0, 255, 157, 0.38)',
          2
        );

        // Expanding stepped pixel-circle sonar pings
        for (var p = 0; p < pings.length; p++) {
          var pg = pings[p];
          ctx.globalAlpha = clamp(pg.alpha, 0, 1);
          pxStrokeCircle(ctx, Math.round(pg.x), Math.round(pg.y), Math.max(4, Math.round(pg.r)), pg.color, 2);
        }
        ctx.globalAlpha = 1;

        // Reveal flash sweep overlay
        if (revealFlash > 0.01) {
          ctx.fillStyle = 'rgba(0, 255, 157, ' + (revealFlash * 0.30).toFixed(2) + ')';
          ctx.fillRect(GRID_X - 4, GRID_Y - 4, 316, 316);
        }

        ctx.restore();

        // Center radar crosshair pip
        ctx.fillStyle = COL_MINT;
        ctx.fillRect(RADAR_CX - 3, RADAR_CY - 3, 6, 6);
        ctx.fillStyle = COL_BG;
        ctx.fillRect(RADAR_CX - 1, RADAR_CY - 1, 2, 2);
      }

      function drawCell(ctx, ci, ownQIdx) {
        var rect = getCellRect(ci);
        var qIdx = cellQuadrant(ci);
        var isOwnQuad = (qIdx === ownQIdx);
        var isRevealed = (phase === 'reveal' || phase === 'ended') && revealedBoard !== null;

        // Determine visible content ONLY if in localSecret (own quadrant) OR revealed!
        var visibleType = null;
        if (isRevealed) {
          visibleType = revealedBoard[ci];
        } else if (isOwnQuad && localSecret && localSecret.cellMap && localSecret.cellMap[ci]) {
          visibleType = localSecret.cellMap[ci];
        }

        var cellFlares = getFlaresOnCell(ci);
        var isLocalFlare = (flares[localId] === ci);
        var isLocalDive = (phase === 'dive' && localDiveCell === ci);

        // Cell fill & border
        var fill = COL_SONAR_FOG;
        var border = '#1F2C4D';

        if (visibleType !== null) {
          if (visibleType === 'treasure') {
            fill = '#232014';
            border = isRevealed ? COL_YELLOW : '#6E6622';
          } else if (visibleType === 'mine') {
            fill = '#261220';
            border = isRevealed ? COL_PINK : '#6B263F';
          } else {
            fill = COL_SONAR_OWN;
            border = isOwnQuad ? '#1E5954' : '#213B57';
          }
        } else {
          // Fog of war on other 3 quadrants
          fill = COL_SONAR_FOG;
          border = '#1E2947';
        }

        if (phase === 'flare' && isLocalFlare) {
          border = COL_YELLOW;
        } else if (isLocalDive) {
          border = COL_CYAN;
        }

        // Draw cell pixel box
        ctx.fillStyle = border;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.fillStyle = fill;
        ctx.fillRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);

        // Fog-of-war subtle pixel dither & '?' glyph when hidden
        if (visibleType === null) {
          ctx.fillStyle = 'rgba(38, 56, 98, 0.35)';
          for (var dy = 6; dy < rect.h - 6; dy += 8) {
            for (var dx = 6; dx < rect.w - 6; dx += 8) {
              if (((dx + dy) / 8) % 2 === 0) {
                ctx.fillRect(rect.x + dx, rect.y + dy, 2, 2);
              }
            }
          }
          if (cellFlares.length === 0 && !isLocalDive) {
            drawText(ctx, '?', rect.cx, rect.cy + 2, 16, '#273966', 'center', null);
          }
        } else {
          // Visible true sonar content
          var iconY = isRevealed ? (rect.cy - 8) : (rect.cy + 2);
          var compactIcon = isRevealed || cellFlares.length > 0;
          if (visibleType === 'treasure') {
            drawTreasureIcon(ctx, rect.cx, iconY, animTime, compactIcon);
          } else if (visibleType === 'mine') {
            drawMineIcon(ctx, rect.cx, iconY, animTime, compactIcon);
          } else {
            drawEmptyWaterIcon(ctx, rect.cx, iconY, animTime);
          }
        }

        // Coordinate tag in top-left (strictly >=12px from edge? Wait: cell is small grid tile, keep clean inside)
        drawText(ctx, cellCoordName(ci), rect.x + 12, rect.y + 12, 8, isOwnQuad ? '#5AD9B4' : '#4B6294', 'center', null);

        // Draw golden flares placed on this cell
        if (cellFlares.length > 0 && phase !== 'ready') {
          var mainCol = getPlayerColor(cellFlares[0].player, cellFlares[0].idx);
          var fx = visibleType !== null ? (rect.x + rect.w - 14) : rect.cx;
          var fy = visibleType !== null ? (rect.y + 16) : (rect.cy - 2);
          drawFlareIcon(ctx, fx, fy, animTime, mainCol, cellFlares.length);

          // Colored owner dots along bottom-left of cell so players can tell WHO dropped each flare
          var dotStartX = rect.x + 6;
          var dotY = rect.y + rect.h - 11;
          for (var f = 0; f < cellFlares.length; f++) {
            var fCol = getPlayerColor(cellFlares[f].player, cellFlares[f].idx);
            ctx.fillStyle = '#0B0C18';
            ctx.fillRect(dotStartX + f * 10 - 1, dotY - 1, 9, 9);
            ctx.fillStyle = fCol;
            ctx.fillRect(dotStartX + f * 10, dotY, 7, 7);
          }

          // Mark fake trap flair on reveal!
          if (isRevealed && visibleType !== 'treasure') {
            var trapHit = false;
            for (var bl = 0; bl < revealedBluffLinks.length; bl++) {
              if (revealedBluffLinks[bl].cellIndex === ci) {
                trapHit = true;
                break;
              }
            }
            if (trapHit) {
              ctx.strokeStyle = COL_PURPLE;
              ctx.lineWidth = 2;
              ctx.strokeRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2);
            }
          }
        }

        // Phase 2: Local player's selected dive reticle
        if (isLocalDive) {
          var bLen = 12;
          ctx.fillStyle = localDiveLocked ? COL_MINT : COL_CYAN;
          // Top-left bracket
          ctx.fillRect(rect.x + 3, rect.y + 3, bLen, 3);
          ctx.fillRect(rect.x + 3, rect.y + 3, 3, bLen);
          // Top-right bracket
          ctx.fillRect(rect.x + rect.w - 3 - bLen, rect.y + 3, bLen, 3);
          ctx.fillRect(rect.x + rect.w - 6, rect.y + 3, 3, bLen);
          // Bottom-left bracket
          ctx.fillRect(rect.x + 3, rect.y + rect.h - 6, bLen, 3);
          ctx.fillRect(rect.x + 3, rect.y + rect.h - 3 - bLen, 3, bLen);
          // Bottom-right bracket
          ctx.fillRect(rect.x + rect.w - 3 - bLen, rect.y + rect.h - 6, bLen, 3);
          ctx.fillRect(rect.x + rect.w - 6, rect.y + rect.h - 3 - bLen, 3, bLen);

          // Submarine emblem at bottom center
          drawSubmarineIcon(ctx, rect.cx, rect.y + rect.h - 14, localDiveLocked ? COL_MINT : COL_CYAN);
        }

        // Phase 3: Revealed player dive avatar pins
        if (isRevealed) {
          var divers = getRevealedDivesOnCell(ci);
          if (divers.length > 0) {
            var avSize = divers.length === 1 ? 20 : 14;
            var totalW = divers.length * (avSize + 2) - 2;
            var startX = Math.round(rect.cx - totalW / 2);
            var avY = Math.round(rect.y + rect.h - avSize - 4);
            for (var d = 0; d < divers.length; d++) {
              var dp = divers[d].player;
              var dCol = getPlayerColor(dp, divers[d].idx);
              var ax = startX + d * (avSize + 2);
              ctx.fillStyle = '#0B0C18';
              ctx.fillRect(ax - 2, avY - 2, avSize + 4, avSize + 4);
              ctx.fillStyle = dCol;
              ctx.fillRect(ax - 1, avY - 1, avSize + 2, avSize + 2);
              api.drawAvatar(ctx, dp.avatarId, ax, avY, avSize);
            }
          }
        }
      }

      function getOwnCellHint(cellIndex) {
        if (!localSecret || !localSecret.cellMap) return 'GİZLİ BÖLGE';
        var t = localSecret.cellMap[cellIndex];
        if (t === 'treasure') return 'ALTIN HAZİNE';
        if (t === 'mine') return 'MAYIN TUZAĞI';
        if (t === 'empty') return 'BOŞ SU';
        return 'SİSLİ BÖLGE';
      }

      function drawActionBar(ctx) {
        if (phase === 'ready') {
          drawBox(ctx, ACTION_BAR.x, ACTION_BAR.y, ACTION_BAR.w, ACTION_BAR.h, COL_CARD, COL_MINT, COL_SHADOW);
          drawText(ctx, 'SADECE KENDİ ÇEYREĞİNİ GÖRECEKSİN!', ACTION_BAR.x + ACTION_BAR.w / 2, ACTION_BAR.y + 26, 10, COL_TEXT, 'center', COL_SHADOW);
          return;
        }

        if (phase === 'flare') {
          var myFlare = flares[localId];
          var hasFlare = typeof myFlare === 'number' && myFlare >= 0;
          var isLocked = !!flareLocked[localId];

          if (!hasFlare) {
            var pulseBorder = Math.sin(animTime * 6) > 0 ? COL_YELLOW : COL_ORANGE;
            drawBox(ctx, ACTION_BAR.x, ACTION_BAR.y, ACTION_BAR.w, ACTION_BAR.h, '#221E12', pulseBorder, COL_SHADOW);
            drawText(ctx, 'BİR HÜCREYE DOKUN -> ALTIN FİŞEK AT!', ACTION_BAR.x + ACTION_BAR.w / 2, ACTION_BAR.y + 26, 10, COL_YELLOW, 'center', COL_SHADOW);
          } else {
            // Left info panel + Right confirm lock button
            drawBox(ctx, ACTION_INFO_RECT.x, ACTION_INFO_RECT.y, ACTION_INFO_RECT.w, ACTION_INFO_RECT.h, COL_CARD, COL_YELLOW, COL_SHADOW);
            drawText(ctx, 'FİŞEK: ' + cellCoordName(myFlare), ACTION_INFO_RECT.x + 12, ACTION_INFO_RECT.y + 17, 10, COL_YELLOW, 'left', COL_SHADOW);
            drawText(ctx, getOwnCellHint(myFlare), ACTION_INFO_RECT.x + 12, ACTION_INFO_RECT.y + 36, 9, COL_MUTED, 'left', COL_SHADOW);

            var btnFill = isLocked ? '#0E332A' : '#3B320B';
            var btnBorder = isLocked ? COL_MINT : COL_YELLOW;
            var btnTxt = isLocked ? 'KİLİTLENDİ ✓' : 'FİŞEK KİLİTLE';
            drawBox(ctx, ACTION_LOCK_BTN.x, ACTION_LOCK_BTN.y, ACTION_LOCK_BTN.w, ACTION_LOCK_BTN.h, btnFill, btnBorder, COL_SHADOW);
            drawText(ctx, btnTxt, ACTION_LOCK_BTN.x + ACTION_LOCK_BTN.w / 2, ACTION_LOCK_BTN.y + 26, 10, isLocked ? COL_MINT : COL_YELLOW, 'center', COL_SHADOW);
          }
          return;
        }

        if (phase === 'dive') {
          var hasDive = localDiveCell >= 0;
          if (!hasDive) {
            var divePulse = Math.sin(animTime * 6) > 0 ? COL_CYAN : COL_MINT;
            drawBox(ctx, ACTION_BAR.x, ACTION_BAR.y, ACTION_BAR.w, ACTION_BAR.h, '#0D2133', divePulse, COL_SHADOW);
            drawText(ctx, 'DALMAK İSTEDİĞİN HÜCREYE DOKUN!', ACTION_BAR.x + ACTION_BAR.w / 2, ACTION_BAR.y + 26, 10, COL_CYAN, 'center', COL_SHADOW);
          } else {
            drawBox(ctx, ACTION_INFO_RECT.x, ACTION_INFO_RECT.y, ACTION_INFO_RECT.w, ACTION_INFO_RECT.h, COL_CARD, COL_CYAN, COL_SHADOW);
            drawText(ctx, 'DALIŞ: ' + cellCoordName(localDiveCell), ACTION_INFO_RECT.x + 12, ACTION_INFO_RECT.y + 17, 10, COL_CYAN, 'left', COL_SHADOW);
            var hint = getOwnCellHint(localDiveCell);
            var hintCol = hint === 'MAYIN TUZAĞI' ? COL_PINK : (hint === 'ALTIN HAZİNE' ? COL_YELLOW : COL_MUTED);
            drawText(ctx, hint, ACTION_INFO_RECT.x + 12, ACTION_INFO_RECT.y + 36, 9, hintCol, 'left', COL_SHADOW);

            var dFill = localDiveLocked ? '#0E332A' : '#0B3042';
            var dBorder = localDiveLocked ? COL_MINT : COL_CYAN;
            var dTxt = localDiveLocked ? 'DALINDI ✓' : 'DAL!';
            drawBox(ctx, ACTION_LOCK_BTN.x, ACTION_LOCK_BTN.y, ACTION_LOCK_BTN.w, ACTION_LOCK_BTN.h, dFill, dBorder, COL_SHADOW);
            drawText(ctx, dTxt, ACTION_LOCK_BTN.x + ACTION_LOCK_BTN.w / 2, ACTION_LOCK_BTN.y + 26, 12, localDiveLocked ? COL_MINT : COL_CYAN, 'center', COL_SHADOW);
          }
          return;
        }

        if (phase === 'reveal' || phase === 'ended') {
          drawBox(ctx, ACTION_BAR.x, ACTION_BAR.y, ACTION_BAR.w, ACTION_BAR.h, '#121B30', revealSummaryColor, COL_SHADOW);
          var txt = phase === 'ended' ? 'SONAR GÖREVİ TAMAMLANDI!' : (revealSummaryText || 'SONAR AÇILDI!');
          drawText(ctx, txt, ACTION_BAR.x + ACTION_BAR.w / 2, ACTION_BAR.y + 26, 11, revealSummaryColor, 'center', COL_SHADOW);
        }
      }

      function drawScoreCards(ctx) {
        // Find top score for leader crown highlight
        var topScore = -99999;
        for (var k = 0; k < players.length; k++) {
          if ((players[k].score || 0) > topScore) topScore = players[k].score || 0;
        }

        for (var i = 0; i < 4; i++) {
          var cx = 10 + i * 86;
          var cy = SCORE_Y;
          var p = players[i];

          if (!p) {
            drawBox(ctx, cx, cy, SCORE_W, SCORE_H, '#0F1222', '#222844', COL_SHADOW);
            drawText(ctx, 'BOŞ', cx + SCORE_W / 2, cy + SCORE_H / 2, 10, '#444E78', 'center', null);
            continue;
          }

          var pCol = getPlayerColor(p, i);
          var isLocal = (p.id === localId);
          var borderCol = isLocal ? COL_MINT : pCol;
          var cardFill = isLocal ? '#172638' : COL_CARD;

          drawBox(ctx, cx, cy, SCORE_W, SCORE_H, cardFill, borderCol, COL_SHADOW);

          // Top player name (y: 529 -> 15px from top border 514)
          drawText(ctx, shortName(p), cx + SCORE_W / 2, cy + 15, 9, isLocal ? COL_MINT : COL_TEXT, 'center', COL_SHADOW);

          // Avatar (32x32 crisp pixel art)
          var avX = cx + Math.round((SCORE_W - 32) / 2);
          var avY = cy + 26;
          ctx.fillStyle = '#0A0D1C';
          ctx.fillRect(avX - 2, avY - 2, 36, 36);
          api.drawAvatar(ctx, p.avatarId, avX, avY, 32);

          // Live score (y: 587)
          var sc = p.score || 0;
          var scColor = (sc === topScore && sc > 0) ? COL_YELLOW : (sc < 0 ? COL_PINK : COL_TEXT);
          drawText(ctx, String(sc), cx + SCORE_W / 2, cy + 73, 14, scColor, 'center', COL_SHADOW);

          // Bottom status pill (y: 609 -> 17px from bottom border 626)
          var statusTxt = 'HAZIR';
          var statusCol = COL_MUTED;

          if (phase === 'flare') {
            if (flareLocked[p.id]) {
              statusTxt = 'FİŞEK ✓';
              statusCol = COL_YELLOW;
            } else if (typeof flares[p.id] === 'number') {
              statusTxt = 'SEÇTİ';
              statusCol = COL_ORANGE;
            } else {
              statusTxt = 'BLÖF...';
              statusCol = COL_MUTED;
            }
          } else if (phase === 'dive') {
            var isDone = !!diveReady[p.id] || (isLocal && localDiveLocked);
            if (isDone) {
              statusTxt = 'DALDI ✓';
              statusCol = COL_CYAN;
            } else {
              statusTxt = 'DALIŞ...';
              statusCol = COL_MUTED;
            }
          } else if (phase === 'reveal' || phase === 'ended') {
            var res = revealedResults ? revealedResults[p.id] : null;
            if (res) {
              if (res.totalDelta > 0) {
                statusTxt = '+' + res.totalDelta + (res.bluffBonus > 0 ? '★' : '');
                statusCol = COL_MINT;
              } else if (res.totalDelta < 0) {
                statusTxt = String(res.totalDelta);
                statusCol = COL_PINK;
              } else {
                statusTxt = '0';
                statusCol = COL_MUTED;
              }
            }
          }

          drawText(ctx, statusTxt, cx + SCORE_W / 2, cy + 95, 9, statusCol, 'center', COL_SHADOW);
        }
      }

      // Initialize ambient particles immediately so pre-start render looks alive
      initAmbient();

      return {
        start: function () {
          started = true;
          destroyed = false;
          initBluffHistory();
          if (isHost) {
            hostStartRound(1);
          } else {
            phase = 'flare';
            phaseTimer = FLARE_DURATION;
            phaseMaxTime = FLARE_DURATION;
          }
        },

        update: function (dt, timeLeft) {
          if (destroyed) return;
          var safeDt = clamp(dt || 0, 0, 0.1);
          animTime += safeDt;
          sweepAngle += safeDt * 1.45;
          if (sweepAngle > Math.PI * 2) sweepAngle -= Math.PI * 2;
          if (revealFlash > 0) revealFlash = Math.max(0, revealFlash - safeDt * 1.8);

          // Update ambient bubbles
          for (var i = 0; i < bubbles.length; i++) {
            bubbles[i].y -= bubbles[i].speed * safeDt;
            if (bubbles[i].y < 76) {
              bubbles[i].y = 512;
              bubbles[i].x = 18 + Math.floor(api.rng() * 324);
            }
          }

          // Update sonar pings
          for (var p = pings.length - 1; p >= 0; p--) {
            pings[p].r += 54 * safeDt;
            pings[p].alpha -= 1.55 * safeDt;
            if (pings[p].alpha <= 0 || pings[p].r >= pings[p].maxR) {
              pings.splice(p, 1);
            }
          }

          if (!started) return;

          if (phase === 'flare' || phase === 'dive' || phase === 'reveal') {
            phaseTimer = Math.max(0, phaseTimer - safeDt);

            // Countdown tick SFX in final 3 seconds of active input phases
            if (phase === 'flare' || phase === 'dive') {
              var secInt = Math.ceil(phaseTimer);
              if (secInt <= 3 && secInt >= 1 && secInt !== lastTickSec) {
                lastTickSec = secInt;
                api.sfx.tick();
              }
            }

            if (isHost) {
              updateBots(safeDt);

              // Safety net: if global match timer is about to expire during final dive, resolve immediately
              if (phase === 'dive' && typeof timeLeft === 'number' && timeLeft <= 1.2) {
                hostEnterRevealPhase();
                return;
              }

              if (phaseTimer <= 0) {
                if (phase === 'flare') {
                  hostEnterDivePhase();
                } else if (phase === 'dive') {
                  hostEnterRevealPhase();
                } else if (phase === 'reveal') {
                  if (roundNum < TOTAL_ROUNDS && (typeof timeLeft !== 'number' || timeLeft > 3.5)) {
                    hostStartRound(roundNum + 1);
                  } else {
                    hostFinishMatch();
                  }
                }
              }
            }
          } else if (phase === 'ended') {
            matchEndTimer -= safeDt;
            if (matchEndTimer <= 0 && isHost) {
              api.finish();
            }
          }
        },

        render: function (ctx) {
          enforcePixelCrisp(ctx);
          drawBackground(ctx);
          drawTopBanner(ctx);
          drawSecretBar(ctx);
          drawRadarGrid(ctx);
          drawActionBar(ctx);
          drawScoreCards(ctx);
        },

        onPointerDown: function (x, y) {
          if (!started || destroyed) return;

          // Check lock/confirm button tap
          if ((phase === 'flare' && typeof flares[localId] === 'number' && !flareLocked[localId]) ||
              (phase === 'dive' && localDiveCell >= 0 && !localDiveLocked)) {
            if (hitRect(x, y, ACTION_LOCK_BTN)) {
              submitLocalLock();
              return;
            }
          }

          // Check 4x4 radar cell tap
          var cellIdx = findCellAtPoint(x, y);
          if (cellIdx >= 0) {
            submitLocalCellPick(cellIdx);
          }
        },

        onPointerMove: function () {},

        onPointerUp: function () {},

        onRemoteAction: function (playerId, action) {
          if (!isHost || !started || destroyed || !action) return;
          if (action.type === 'FLARE') {
            hostApplyFlare(playerId, action.cellIndex, !!action.lock);
          } else if (action.type === 'DIVE') {
            hostApplyDive(playerId, action.cellIndex, !!action.lock);
          }
        },

        onPrivateData: function (payload) {
          if (!payload || typeof payload.quadrantIndex !== 'number' || !Array.isArray(payload.cells)) return;
          var cellMap = {};
          for (var i = 0; i < payload.cells.length; i++) {
            var item = payload.cells[i];
            if (item && typeof item.cellIndex === 'number') {
              cellMap[item.cellIndex] = item.type;
            }
          }
          localSecret = {
            round: payload.round || roundNum,
            quadrantIndex: payload.quadrantIndex,
            cells: payload.cells.slice(),
            cellMap: cellMap
          };
          if (payload.cells.length > 0) {
            cursorCell = payload.cells[0].cellIndex;
          }
        },

        onPublicData: function (payload) {
          if (!payload || !payload.type) return;

          if (payload.type === 'ROUND_START') {
            roundNum = payload.round || 1;
            if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
            phase = 'flare';
            phaseTimer = typeof payload.phaseTimer === 'number' ? payload.phaseTimer : FLARE_DURATION;
            phaseMaxTime = FLARE_DURATION;
            lastTickSec = -1;
            flares = {};
            flareLocked = {};
            diveReady = {};
            localDiveCell = -1;
            localDiveLocked = false;
            revealedBoard = null;
            revealedQuadrantOwners = null;
            revealedDives = null;
            revealedResults = null;
            revealedBluffLinks = [];
            revealSummaryText = '';
            if (localSecret && localSecret.round < roundNum) {
              localSecret = null;
            }
            syncScoresFromMap(payload.scores);
            api.sfx.start();
          } else if (payload.type === 'FLARES_UPDATE') {
            if (payload.round === roundNum && phase === 'flare') {
              flares = cloneMap(payload.flares);
              flareLocked = cloneMap(payload.flareLocked);
              if (typeof payload.phaseTimer === 'number') {
                phaseTimer = payload.phaseTimer;
              }
            }
          } else if (payload.type === 'PHASE_DIVE') {
            roundNum = payload.round || roundNum;
            phase = 'dive';
            flares = cloneMap(payload.flares);
            phaseTimer = typeof payload.phaseTimer === 'number' ? payload.phaseTimer : DIVE_DURATION;
            phaseMaxTime = DIVE_DURATION;
            lastTickSec = -1;
            diveReady = {};
            localDiveCell = -1;
            localDiveLocked = false;
            api.sfx.tap();
          } else if (payload.type === 'DIVE_STATUS') {
            if (payload.round === roundNum && phase === 'dive') {
              diveReady = cloneMap(payload.diveReady);
              if (typeof payload.phaseTimer === 'number') {
                phaseTimer = payload.phaseTimer;
              }
            }
          } else if (payload.type === 'REVEAL') {
            roundNum = payload.round || roundNum;
            phase = 'reveal';
            phaseTimer = typeof payload.phaseTimer === 'number' ? payload.phaseTimer : REVEAL_DURATION;
            phaseMaxTime = REVEAL_DURATION;
            lastTickSec = -1;
            flares = cloneMap(payload.flares);
            revealedBoard = Array.isArray(payload.board) ? payload.board.slice() : null;
            revealedQuadrantOwners = cloneMap(payload.quadrantOwners);
            revealedDives = cloneMap(payload.dives);
            revealedResults = payload.roundResults || {};
            revealedBluffLinks = Array.isArray(payload.bluffLinks) ? payload.bluffLinks.slice() : [];
            syncScoresFromMap(payload.scores);
            applyRevealFeedback();
          } else if (payload.type === 'MATCH_END') {
            phase = 'ended';
            matchEndTimer = MATCH_END_DURATION;
            syncScoresFromMap(payload.scores);
            api.sfx.win();
          }
        },

        onKeyDown: function (key) {
          if (!started || destroyed) return;
          if (phase !== 'flare' && phase !== 'dive') return;

          var r = Math.floor(cursorCell / 4);
          var c = cursorCell % 4;
          if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
            c = (c + 3) % 4;
            submitLocalCellPick(r * 4 + c);
          } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
            c = (c + 1) % 4;
            submitLocalCellPick(r * 4 + c);
          } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
            r = (r + 3) % 4;
            submitLocalCellPick(r * 4 + c);
          } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
            r = (r + 1) % 4;
            submitLocalCellPick(r * 4 + c);
          } else if (key === 'Enter' || key === ' ') {
            if ((phase === 'flare' && typeof flares[localId] !== 'number') ||
                (phase === 'dive' && localDiveCell < 0)) {
              submitLocalCellPick(cursorCell);
            } else {
              submitLocalLock();
            }
          }
        },

        destroy: function () {
          destroyed = true;
          started = false;
          pings = [];
        }
      };
    }
  });
})();
