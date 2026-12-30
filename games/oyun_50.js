/* Lemon Interactive - Social Box
 * Mini Game 50: Karanlık Labirent (Sonar Mağara - Refleks & Echolocation Labirent)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'karanlik-labirent';
  var GAME_NUMBER = '50';
  var GAME_TITLE = 'Karanl\u0131k Labirent';
  var GAME_GENRE = 'Refleks';
  var GAME_CATEGORY = 'Refleks';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = 'Sonar dalgas\u0131yla 1.2sn parlayan karanl\u0131k labirenti oku, ger\u00e7ek kristali kap!';

  // Logical Canvas & Layout (strictly inside x:[10..350], y:[8..630])
  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var SUBHUD_X = 14;
  var SUBHUD_Y = 74;
  var SUBHUD_W = 332;
  var SUBHUD_H = 28;

  // 7x7 Sonar Cave Maze Geometry
  var GRID_COLS = 7;
  var GRID_ROWS = 7;
  var CELL_SIZE = 44; // 7 * 44 = 308px (>= 44x44 mobile touch cells)
  var MAZE_W = GRID_COLS * CELL_SIZE; // 308
  var MAZE_H = GRID_ROWS * CELL_SIZE; // 308
  var MAZE_X = Math.floor((LOGICAL_W - MAZE_W) / 2); // 26
  var MAZE_Y = 114; // 114..422
  var FRAME_PAD = 8;
  var FRAME_X = MAZE_X - FRAME_PAD; // 18
  var FRAME_Y = MAZE_Y - FRAME_PAD; // 106
  var FRAME_W = MAZE_W + FRAME_PAD * 2; // 324
  var FRAME_H = MAZE_H + FRAME_PAD * 2; // 324

  // Big Mobile-Friendly Sonar Ping Button inside y:[74..508]
  var PING_BTN_X = 18;
  var PING_BTN_Y = 436;
  var PING_BTN_W = 324;
  var PING_BTN_H = 66;

  // Bottom 4-player live scoreboard cards (y: 514..626)
  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_START_X = 10;
  var CARD_STEP_X = 86;

  // Gameplay Constants
  var WALL_HALF = 3.5;
  var PLAYER_R = 11;
  var COLLIDE_DIST = WALL_HALF + PLAYER_R; // 14.5px
  var PLAYER_SPEED = 118;
  var CRYSTAL_PICKUP_R = 18;
  var TRAP_HIT_R = 15;

  var ILLUM_DURATION = 1.35;      // Own sonar lights walls/crystals/traps for 1.35s
  var RIVAL_ILLUM_DURATION = 0.52; // Rival ping gives shorter faint echo
  var BUMP_ILLUM_DURATION = 0.34;  // Touching a dark wall glints briefly
  var SONAR_COOLDOWN = 1.48;
  var SONAR_SPEED = 320;
  var SONAR_MAX_R = 450;

  var SCORE_CRYSTAL = 28;
  var STREAK_BONUS_STEP = 6;
  var STREAK_BONUS_MAX = 18;
  var SCORE_TRAP = -12;
  var TRAP_STUN_TIME = 0.40;
  var TRAP_INVULN_TIME = 0.72;
  var TRAP_RESPAWN_DELAY = 0.55;

  var SEAT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  var BOT_CFG = {
    easy: {
      speedMul: 0.78,
      pingMin: 2.35,
      pingMax: 3.35,
      reactMin: 0.42,
      reactMax: 0.72,
      fakeChance: 0.30,
      avoidTrapRate: 0.25,
      wanderChance: 0.16
    },
    normal: {
      speedMul: 0.90,
      pingMin: 1.85,
      pingMax: 2.55,
      reactMin: 0.22,
      reactMax: 0.42,
      fakeChance: 0.08,
      avoidTrapRate: 0.86,
      wanderChance: 0.04
    },
    hard: {
      speedMul: 1.00,
      pingMin: 1.56,
      pingMax: 2.02,
      reactMin: 0.08,
      reactMax: 0.18,
      fakeChance: 0.0,
      avoidTrapRate: 1.0,
      wanderChance: 0.0
    }
  };

  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
  }

  function getPA() {
    return (typeof window !== 'undefined' && window.PixelArt) ? window.PixelArt : null;
  }

  function setCrisp(ctx) {
    var PA = getPA();
    if (PA && typeof PA.enforceCrisp === 'function') {
      PA.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function strokePixelCircle(ctx, cx, cy, r, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, cx, cy, r, col, thicknessPx);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var thickCells = Math.max(1, Math.round((thicknessPx || s) / s));
    var outerR = gr + (thickCells - 1) * 0.5;
    var innerR = Math.max(0, gr - (thickCells + 1) * 0.5);
    var outer2 = (outerR + 0.35) * (outerR + 0.35);
    var inner2 = Math.max(0, innerR - 0.15) * Math.max(0, innerR - 0.15);
    var bound = Math.ceil(outerR);
    ctx.fillStyle = col || '#00F0FF';
    for (var dy = -bound; dy <= bound; dy++) {
      var dy2 = dy * dy;
      for (var dx = -bound; dx <= bound; dx++) {
        var d2 = dx * dx + dy2;
        if (d2 <= outer2 && d2 >= inner2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function drawPixelArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx);
      return;
    }
    var s = 2;
    var steps = Math.max(8, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var thick = Math.max(s, Math.round((thicknessPx || s) / s) * s);
    var half = Math.floor(thick / 2);
    ctx.fillStyle = col || '#B366FF';
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((cx + Math.cos(a) * r) / s) * s;
      var pxY = Math.round((cy + Math.sin(a) * r) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, thick, thick);
    }
  }

  function drawPixelLine(ctx, x0, y0, x1, y1, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, x0, y0, x1, y1, col, thicknessPx);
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
    var thick = Math.max(s, Math.round((thicknessPx || s) / s) * s);
    ctx.fillStyle = col || '#00F0FF';
    var guard = 0;
    while (guard++ < 1000) {
      ctx.fillRect(gx0 * s, gy0 * s, thick, thick);
      if (gx0 === gx1 && gy0 === gy1) break;
      var e2 = err * 2;
      if (e2 > -dy) { err -= dy; gx0 += sx; }
      if (e2 < dx) { err += dx; gy0 += sy; }
    }
  }

  function fillDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, cx, cy, r, col, density);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    var dens = density === undefined ? 0.5 : density;
    ctx.fillStyle = col || '#00F0FF';
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        var dist = Math.sqrt(dx * dx + dy * dy) / gr;
        if (dist < 1 && (((gx + dx + gy + dy) & 1) === 0) && (1 - dist) * dens > 0.12) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function drawContactShadow(ctx, cx, cy, rx, ry) {
    var PA = getPA();
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, cx, cy, rx, ry);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(2, Math.round((rx || 10) / s));
    var gry = Math.max(1, Math.round((ry || 4) / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function fillTileTexture(ctx, x, y, w, h, tileName) {
    var PA = getPA();
    if (PA && typeof PA.fillTileTexture === 'function') {
      PA.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = '#1B1936';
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
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw - 2, rh - 2);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx + 2, ry, rw - 4, rh);
    ctx.fillRect(rx, ry + 2, rw, rh - 4);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 2, ry + 2, Math.max(0, rw - 4), Math.max(0, rh - 4));
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 12);
    ctx.save();
    ctx.font = '900 ' + px + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hypot(dx, dy) {
    return Math.sqrt(dx * dx + dy * dy);
  }

  function cellCenterX(c) {
    return MAZE_X + c * CELL_SIZE + CELL_SIZE * 0.5;
  }

  function cellCenterY(r) {
    return MAZE_Y + r * CELL_SIZE + CELL_SIZE * 0.5;
  }

  function posToCell(x, y) {
    var c = clamp(Math.floor((x - MAZE_X) / CELL_SIZE), 0, GRID_COLS - 1);
    var r = clamp(Math.floor((y - MAZE_Y) / CELL_SIZE), 0, GRID_ROWS - 1);
    return { c: c, r: r };
  }

  function distPointToSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var lenSq = dx * dx + dy * dy;
    var t = 0;
    if (lenSq > 0.0001) {
      t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    }
    var qx = x1 + t * dx;
    var qy = y1 + t * dy;
    var ex = px - qx;
    var ey = py - qy;
    return {
      dist: Math.sqrt(ex * ex + ey * ey),
      qx: qx,
      qy: qy
    };
  }

  function createGrid2D(rows, cols, val) {
    var arr = [];
    for (var r = 0; r < rows; r++) {
      var row = [];
      for (var c = 0; c < cols; c++) {
        row.push(val);
      }
      arr.push(row);
    }
    return arr;
  }

  function createInstance(api) {
    var rng = (api && typeof api.rng === 'function') ? api.rng : Math.random;
    var rawPlayers = (api && Array.isArray(api.players)) ? api.players : [];
    var localId = api ? api.localPlayerId : null;
    var isHost = api ? Boolean(api.isHost) : true;
    var duration = (api && Number(api.duration)) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var animTime = 0;
    var currentTimeLeft = duration;
    var lastTickSecond = 6;
    var waveNumber = 1;
    var nextRingId = 1;

    // Maze walls:
    // hWalls[r][c] for r in 0..7, c in 0..6 (top edge of cell c,r)
    // vWalls[r][c] for r in 0..6, c in 0..7 (left edge of cell c,r)
    var hWalls = createGrid2D(GRID_ROWS + 1, GRID_COLS, true);
    var vWalls = createGrid2D(GRID_ROWS, GRID_COLS + 1, true);

    // Illumination timers per wall & corner post
    var hGlow = createGrid2D(GRID_ROWS + 1, GRID_COLS, 0);
    var hGlowPeak = createGrid2D(GRID_ROWS + 1, GRID_COLS, 1);
    var hGlowType = createGrid2D(GRID_ROWS + 1, GRID_COLS, 0); // 1=own, 2=rival, 3=bump
    var vGlow = createGrid2D(GRID_ROWS, GRID_COLS + 1, 0);
    var vGlowPeak = createGrid2D(GRID_ROWS, GRID_COLS + 1, 1);
    var vGlowType = createGrid2D(GRID_ROWS, GRID_COLS + 1, 0);
    var cornerGlow = createGrid2D(GRID_ROWS + 1, GRID_COLS + 1, 0);

    // Decorative cave floor speckles & ambient dust motes
    var floorSpecks = [];
    var caveMotes = [];
    var stalactites = [];
    var particles = [];
    var footRipples = [];
    var sonarRings = [];
    var captureFlashes = [];

    // Collectibles & Traps
    var crystal = {
      c: 3,
      r: 3,
      x: cellCenterX(3),
      y: cellCenterY(3),
      glow: 0,
      glowPeak: ILLUM_DURATION,
      glowType: 1,
      pulse: 0
    };

    var traps = []; // { id, c, r, x, y, active, respawnTimer, glow, glowPeak, glowType }

    // Players state
    var actors = [];
    var actorById = {};

    // Local Input state
    var keys = { up: false, down: false, left: false, right: false };
    var pointerDown = false;
    var pointerDragDist = 0;
    var pointerStartX = 0;
    var pointerStartY = 0;
    var pointerCurX = 0;
    var pointerCurY = 0;
    var pingBtnFlash = 0;
    var pingBtnPressed = false;
    var statusFlashText = '';
    var statusFlashColor = '#00F0FF';
    var statusFlashTimer = 0;

    // Network sync timers
    var netSyncAccum = 0;
    var clientSendAccum = 0;
    var lastSentDirX = 0;
    var lastSentDirY = 0;
    var seenRingIds = {};
    var pendingNetRings = [];

    // Pre-generate static cave aesthetics
    function initCaveDecor() {
      floorSpecks = [];
      for (var i = 0; i < 64; i++) {
        floorSpecks.push({
          x: MAZE_X + 6 + Math.floor(rng() * (MAZE_W - 12)),
          y: MAZE_Y + 6 + Math.floor(rng() * (MAZE_H - 12)),
          w: rng() < 0.7 ? 2 : 3,
          h: 2,
          tone: rng() < 0.5 ? '#10142A' : '#161B38'
        });
      }
      caveMotes = [];
      for (var m = 0; m < 26; m++) {
        caveMotes.push({
          x: MAZE_X + 10 + rng() * (MAZE_W - 20),
          y: MAZE_Y + 10 + rng() * (MAZE_H - 20),
          vx: (rng() - 0.5) * 6,
          vy: (rng() - 0.5) * 6,
          phase: rng() * Math.PI * 2,
          lit: 0
        });
      }
      stalactites = [];
      for (var s = 0; s < 15; s++) {
        stalactites.push({
          x: FRAME_X + 10 + s * 21 + Math.floor(rng() * 5),
          w: 6 + Math.floor(rng() * 6),
          h: 4 + Math.floor(rng() * 5)
        });
      }
    }

    // Generate connected 7x7 braided maze
    function generateMaze() {
      hWalls = createGrid2D(GRID_ROWS + 1, GRID_COLS, true);
      vWalls = createGrid2D(GRID_ROWS, GRID_COLS + 1, true);
      hGlow = createGrid2D(GRID_ROWS + 1, GRID_COLS, 0);
      vGlow = createGrid2D(GRID_ROWS, GRID_COLS + 1, 0);
      cornerGlow = createGrid2D(GRID_ROWS + 1, GRID_COLS + 1, 0);

      var visited = createGrid2D(GRID_ROWS, GRID_COLS, false);
      var stack = [{ c: 3, r: 3 }];
      visited[3][3] = true;

      var dirs = [
        { dc: 0, dr: -1 },
        { dc: 1, dr: 0 },
        { dc: 0, dr: 1 },
        { dc: -1, dr: 0 }
      ];

      while (stack.length > 0) {
        var cur = stack[stack.length - 1];
        var unvisited = [];
        for (var i = 0; i < 4; i++) {
          var nc = cur.c + dirs[i].dc;
          var nr = cur.r + dirs[i].dr;
          if (nc >= 0 && nc < GRID_COLS && nr >= 0 && nr < GRID_ROWS && !visited[nr][nc]) {
            unvisited.push({ c: nc, r: nr, dc: dirs[i].dc, dr: dirs[i].dr });
          }
        }
        if (unvisited.length === 0) {
          stack.pop();
        } else {
          var pick = unvisited[Math.floor(rng() * unvisited.length)];
          removeWallBetween(cur.c, cur.r, pick.c, pick.r);
          visited[pick.r][pick.c] = true;
          stack.push({ c: pick.c, r: pick.r });
        }
      }

      // Braid pass 1: open most dead-ends so navigation flows smoothly in 45s
      for (var r = 0; r < GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
          var closed = getClosedInteriorNeighbors(c, r);
          var openCount = getOpenNeighbors(c, r).length;
          if (openCount === 1 && closed.length > 0 && rng() < 0.72) {
            var n = closed[Math.floor(rng() * closed.length)];
            removeWallBetween(c, r, n.c, n.r);
          }
        }
      }

      // Braid pass 2: remove a few extra interior walls for flanking routes
      var extraTarget = 6;
      var attempts = 0;
      while (extraTarget > 0 && attempts < 60) {
        attempts++;
        var rc = Math.floor(rng() * GRID_COLS);
        var rr = Math.floor(rng() * GRID_ROWS);
        var closedN = getClosedInteriorNeighbors(rc, rr);
        if (closedN.length > 0) {
          var pickN = closedN[Math.floor(rng() * closedN.length)];
          removeWallBetween(rc, rr, pickN.c, pickN.r);
          extraTarget--;
        }
      }
    }

    function removeWallBetween(c1, r1, c2, r2) {
      if (c2 === c1 + 1 && r2 === r1) {
        vWalls[r1][c1 + 1] = false;
      } else if (c2 === c1 - 1 && r2 === r1) {
        vWalls[r1][c1] = false;
      } else if (r2 === r1 + 1 && c2 === c1) {
        hWalls[r1 + 1][c1] = false;
      } else if (r2 === r1 - 1 && c2 === c1) {
        hWalls[r1][c1] = false;
      }
    }

    function canStep(c, r, nc, nr) {
      if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) return false;
      if (nc === c + 1 && nr === r) return !vWalls[r][c + 1];
      if (nc === c - 1 && nr === r) return !vWalls[r][c];
      if (nr === r + 1 && nc === c) return !hWalls[r + 1][c];
      if (nr === r - 1 && nc === c) return !hWalls[r][c];
      return false;
    }

    function getOpenNeighbors(c, r) {
      var out = [];
      if (canStep(c, r, c, r - 1)) out.push({ c: c, r: r - 1 });
      if (canStep(c, r, c + 1, r)) out.push({ c: c + 1, r: r });
      if (canStep(c, r, c, r + 1)) out.push({ c: c, r: r + 1 });
      if (canStep(c, r, c - 1, r)) out.push({ c: c - 1, r: r });
      return out;
    }

    function getClosedInteriorNeighbors(c, r) {
      var out = [];
      if (r > 0 && hWalls[r][c]) out.push({ c: c, r: r - 1 });
      if (c < GRID_COLS - 1 && vWalls[r][c + 1]) out.push({ c: c + 1, r: r });
      if (r < GRID_ROWS - 1 && hWalls[r + 1][c]) out.push({ c: c, r: r + 1 });
      if (c > 0 && vWalls[r][c]) out.push({ c: c - 1, r: r });
      return out;
    }

    // BFS shortest path from (sc,sr) to (tc,tr), optionally avoiding trap cells
    function computeBfsPath(sc, sr, tc, tr, avoidTraps) {
      if (sc === tc && sr === tr) return [];
      var blocked = {};
      if (avoidTraps) {
        for (var i = 0; i < traps.length; i++) {
          if (traps[i].active) {
            blocked[traps[i].c + ',' + traps[i].r] = true;
          }
        }
        delete blocked[sc + ',' + sr];
        delete blocked[tc + ',' + tr];
      }

      var visited = createGrid2D(GRID_ROWS, GRID_COLS, false);
      var parent = createGrid2D(GRID_ROWS, GRID_COLS, null);
      var queue = [{ c: sc, r: sr }];
      visited[sr][sc] = true;
      var found = false;

      while (queue.length > 0) {
        var cur = queue.shift();
        if (cur.c === tc && cur.r === tr) {
          found = true;
          break;
        }
        var neighbors = getOpenNeighbors(cur.c, cur.r);
        for (var n = 0; n < neighbors.length; n++) {
          var nb = neighbors[n];
          if (visited[nb.r][nb.c]) continue;
          if (avoidTraps && blocked[nb.c + ',' + nb.r]) continue;
          visited[nb.r][nb.c] = true;
          parent[nb.r][nb.c] = cur;
          queue.push(nb);
        }
      }

      if (!found) {
        if (avoidTraps) return computeBfsPath(sc, sr, tc, tr, false);
        return [];
      }

      var path = [];
      var step = { c: tc, r: tr };
      while (step && !(step.c === sc && step.r === sr)) {
        path.push(step);
        step = parent[step.r][step.c];
      }
      path.reverse();
      return path;
    }

    function encodeWalls() {
      var hStr = '';
      for (var r = 0; r <= GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
          hStr += hWalls[r][c] ? '1' : '0';
        }
      }
      var vStr = '';
      for (var vr = 0; vr < GRID_ROWS; vr++) {
        for (var vc = 0; vc <= GRID_COLS; vc++) {
          vStr += vWalls[vr][vc] ? '1' : '0';
        }
      }
      return { h: hStr, v: vStr };
    }

    function decodeWalls(wObj) {
      if (!wObj || !wObj.h || !wObj.v) return;
      var idx = 0;
      for (var r = 0; r <= GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
          hWalls[r][c] = wObj.h.charAt(idx++) === '1';
        }
      }
      idx = 0;
      for (var vr = 0; vr < GRID_ROWS; vr++) {
        for (var vc = 0; vc <= GRID_COLS; vc++) {
          vWalls[vr][vc] = wObj.v.charAt(idx++) === '1';
        }
      }
    }

    // Initialize players in 4 corners of the 7x7 cavern
    function initActors() {
      actors = [];
      actorById = {};
      var spawns = [
        { c: 0, r: 0 },
        { c: GRID_COLS - 1, r: 0 },
        { c: 0, r: GRID_ROWS - 1 },
        { c: GRID_COLS - 1, r: GRID_ROWS - 1 }
      ];

      for (var i = 0; i < rawPlayers.length; i++) {
        var p = rawPlayers[i];
        var sp = spawns[i % spawns.length];
        var diff = (p.difficulty && BOT_CFG[p.difficulty]) ? p.difficulty : 'normal';
        var bCfg = BOT_CFG[diff];
        var act = {
          id: p.id,
          index: i,
          name: p.name || ('P' + (i + 1)),
          avatarId: (typeof p.avatarId === 'number') ? p.avatarId : (i % 8),
          color: p.color || SEAT_COLORS[i % SEAT_COLORS.length],
          isBot: Boolean(p.isBot),
          difficulty: diff,
          score: Number(p.score) || 0,
          x: cellCenterX(sp.c),
          y: cellCenterY(sp.r),
          targetX: cellCenterX(sp.c),
          targetY: cellCenterY(sp.r),
          vx: 0,
          vy: 0,
          facingX: sp.c === 0 ? 1 : -1,
          facingY: 0,
          // Movement intent
          moveTarget: null,
          moveTargetStuck: 0,
          remoteDirX: 0,
          remoteDirY: 0,
          remoteMode: 'idle',
          // Mechanics
          sonarCd: 0,
          stunTimer: 0,
          trapInvuln: 0,
          streak: 0,
          crystalsGot: 0,
          revealGlow: 0,
          pingFlash: 0,
          stepAccum: 0,
          // Bot AI state
          botPingTimer: 0.45 + i * 0.35 + rng() * 0.5,
          botReactTimer: bCfg.reactMin + rng() * (bCfg.reactMax - bCfg.reactMin),
          botPath: [],
          botGoalCell: null,
          botTargetWave: 0,
          botKnowsWave: false
        };
        actors.push(act);
        actorById[act.id] = act;
      }
    }

    function cellDistanceToNearestActor(c, r) {
      var best = 99;
      for (var i = 0; i < actors.length; i++) {
        var ac = posToCell(actors[i].x, actors[i].y);
        var d = Math.abs(ac.c - c) + Math.abs(ac.r - r);
        if (d < best) best = d;
      }
      return best;
    }

    function spawnWaveObjects(prevC, prevR, collectorActor) {
      // Pick Real Gold Crystal cell
      var candidates = [];
      for (var r = 0; r < GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
          if (c === prevC && r === prevR) continue;
          var minActorDist = cellDistanceToNearestActor(c, r);
          var collectorDist = 5;
          if (collectorActor) {
            var cc = posToCell(collectorActor.x, collectorActor.y);
            collectorDist = Math.abs(cc.c - c) + Math.abs(cc.r - r);
          }
          if (minActorDist >= 2 && collectorDist >= 3) {
            candidates.push({ c: c, r: r, weight: minActorDist + (c >= 1 && c <= 5 && r >= 1 && r <= 5 ? 1 : 0) });
          }
        }
      }
      if (candidates.length === 0) {
        for (var r2 = 0; r2 < GRID_ROWS; r2++) {
          for (var c2 = 0; c2 < GRID_COLS; c2++) {
            if (c2 === prevC && r2 === prevR) continue;
            if (cellDistanceToNearestActor(c2, r2) >= 1) {
              candidates.push({ c: c2, r: r2, weight: 1 });
            }
          }
        }
      }
      var chosen = candidates.length > 0
        ? candidates[Math.floor(rng() * candidates.length)]
        : { c: 3, r: 3 };

      crystal.c = chosen.c;
      crystal.r = chosen.r;
      crystal.x = cellCenterX(chosen.c);
      crystal.y = cellCenterY(chosen.r);
      crystal.glow = 0;
      crystal.glowPeak = ILLUM_DURATION;
      crystal.glowType = 1;

      // Spawn 2 to 3 Red Fake Echo Traps
      var desiredTraps = waveNumber >= 3 ? 3 : 2;
      traps = [];
      for (var t = 0; t < desiredTraps; t++) {
        var trCell = pickTrapCell(crystal.c, crystal.r, traps);
        traps.push({
          id: t,
          c: trCell.c,
          r: trCell.r,
          x: cellCenterX(trCell.c),
          y: cellCenterY(trCell.r),
          active: true,
          respawnTimer: 0,
          glow: 0,
          glowPeak: ILLUM_DURATION,
          glowType: 1
        });
      }

      // Reset bots' knowledge of the new wave so they react / ping naturally
      for (var i = 0; i < actors.length; i++) {
        var a = actors[i];
        if (a.isBot) {
          var cfg = BOT_CFG[a.difficulty] || BOT_CFG.normal;
          a.botKnowsWave = false;
          a.botPath = [];
          a.botGoalCell = null;
          a.botReactTimer = cfg.reactMin + rng() * (cfg.reactMax - cfg.reactMin);
          // Encourage bots to ping soon when crystal respawns
          a.botPingTimer = Math.min(a.botPingTimer, 0.35 + rng() * 0.75);
        }
      }
    }

    function pickTrapCell(crysC, crysR, existingTraps) {
      var list = [];
      var fallback = [];
      for (var r = 0; r < GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
          if (c === crysC && r === crysR) continue;
          var clash = false;
          for (var i = 0; i < existingTraps.length; i++) {
            if (existingTraps[i].active && existingTraps[i].c === c && existingTraps[i].r === r) {
              clash = true;
              break;
            }
          }
          if (clash) continue;
          var dActor = cellDistanceToNearestActor(c, r);
          var dCrystal = Math.abs(c - crysC) + Math.abs(r - crysR);
          if (dActor >= 2 && dCrystal >= 2 && dCrystal <= 5) {
            list.push({ c: c, r: r });
          } else if (dActor >= 1) {
            fallback.push({ c: c, r: r });
          }
        }
      }
      var pool = list.length > 0 ? list : fallback;
      if (pool.length === 0) return { c: (crysC + 3) % GRID_COLS, r: (crysR + 3) % GRID_ROWS };
      return pool[Math.floor(rng() * pool.length)];
    }

    function spawnSpark(x, y, color, count) {
      var n = count || 6;
      for (var i = 0; i < n; i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 24 + rng() * 78;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.25 + rng() * 0.30,
          maxLife: 0.55,
          size: rng() < 0.5 ? 2 : 3,
          color: color
        });
      }
    }

    function showStatusFlash(text, color, dur) {
      statusFlashText = text;
      statusFlashColor = color || '#00F0FF';
      statusFlashTimer = dur || 1.2;
    }

    function triggerSonarPing(actor, remoteRingId) {
      if (!actor) return false;
      if (actor.sonarCd > 0.02 && !remoteRingId) return false;
      actor.sonarCd = SONAR_COOLDOWN;
      actor.pingFlash = 0.42;
      actor.revealGlow = Math.max(actor.revealGlow, 1.0);

      var isLocal = (actor.id === localId);
      var ringId = remoteRingId || (nextRingId++);
      seenRingIds[ringId] = true;

      sonarRings.push({
        id: ringId,
        ownerId: actor.id,
        isLocal: isLocal,
        x: actor.x,
        y: actor.y,
        r: 2,
        prevR: 0,
        maxR: isLocal ? SONAR_MAX_R : 280,
        color: isLocal ? '#00F0FF' : '#B366FF',
        color2: isLocal ? '#B366FF' : actor.color
      });

      if (isHost && !remoteRingId) {
        pendingNetRings.push({
          id: ringId,
          ownerId: actor.id,
          x: Math.round(actor.x),
          y: Math.round(actor.y)
        });
      }

      if (isLocal) {
        pingBtnFlash = 0.35;
        if (api && api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
        spawnSpark(actor.x, actor.y, '#00F0FF', 8);
      }

      // If a bot pings, it learns the current crystal & traps and updates BFS
      if (isHost && actor.isBot) {
        planBotRoute(actor);
      }

      return true;
    }

    function planBotRoute(bot) {
      var cfg = BOT_CFG[bot.difficulty] || BOT_CFG.normal;
      var startCell = posToCell(bot.x, bot.y);
      var targetC = crystal.c;
      var targetR = crystal.r;

      // Easy (and rarely normal) bots can be fooled by a Red Fake Echo Trap
      var activeTraps = [];
      for (var i = 0; i < traps.length; i++) {
        if (traps[i].active) activeTraps.push(traps[i]);
      }

      if (activeTraps.length > 0 && rng() < cfg.fakeChance) {
        // Pick closest fake echo trap to get fooled by
        var nearestTrap = activeTraps[0];
        var bestD = 99;
        for (var t = 0; t < activeTraps.length; t++) {
          var d = Math.abs(activeTraps[t].c - startCell.c) + Math.abs(activeTraps[t].r - startCell.r);
          if (d < bestD) {
            bestD = d;
            nearestTrap = activeTraps[t];
          }
        }
        targetC = nearestTrap.c;
        targetR = nearestTrap.r;
        bot.botPath = computeBfsPath(startCell.c, startCell.r, targetC, targetR, false);
      } else if (rng() < cfg.wanderChance) {
        var rc = Math.floor(rng() * GRID_COLS);
        var rr = Math.floor(rng() * GRID_ROWS);
        bot.botPath = computeBfsPath(startCell.c, startCell.r, rc, rr, false);
      } else {
        var avoidTraps = rng() < cfg.avoidTrapRate;
        bot.botPath = computeBfsPath(startCell.c, startCell.r, targetC, targetR, avoidTraps);
      }
      bot.botGoalCell = { c: targetC, r: targetR };
      bot.botTargetWave = waveNumber;
      bot.botKnowsWave = true;
    }

    function lightWallH(r, c, dur, type) {
      if (r < 0 || r > GRID_ROWS || c < 0 || c >= GRID_COLS) return;
      if (!hWalls[r][c]) return;
      if (dur > hGlow[r][c] || (type === 1 && hGlowType[r][c] !== 1)) {
        hGlow[r][c] = Math.max(hGlow[r][c], dur);
        hGlowPeak[r][c] = Math.max(dur, 0.2);
        hGlowType[r][c] = type;
      }
      cornerGlow[r][c] = Math.max(cornerGlow[r][c], dur);
      cornerGlow[r][c + 1] = Math.max(cornerGlow[r][c + 1], dur);
    }

    function lightWallV(r, c, dur, type) {
      if (r < 0 || r >= GRID_ROWS || c < 0 || c > GRID_COLS) return;
      if (!vWalls[r][c]) return;
      if (dur > vGlow[r][c] || (type === 1 && vGlowType[r][c] !== 1)) {
        vGlow[r][c] = Math.max(vGlow[r][c], dur);
        vGlowPeak[r][c] = Math.max(dur, 0.2);
        vGlowType[r][c] = type;
      }
      cornerGlow[r][c] = Math.max(cornerGlow[r][c], dur);
      cornerGlow[r + 1][c] = Math.max(cornerGlow[r + 1][c], dur);
    }

    function updateSonarRings(dt) {
      for (var i = sonarRings.length - 1; i >= 0; i--) {
        var ring = sonarRings[i];
        ring.prevR = ring.r;
        ring.r += SONAR_SPEED * dt;

        var dur = ring.isLocal ? ILLUM_DURATION : RIVAL_ILLUM_DURATION;
        var gType = ring.isLocal ? 1 : 2;
        var loR = Math.max(0, ring.prevR - 14);
        var hiR = ring.r + 6;

        // Illuminate horizontal walls touched by wavefront
        for (var r = 0; r <= GRID_ROWS; r++) {
          var wy = MAZE_Y + r * CELL_SIZE;
          for (var c = 0; c < GRID_COLS; c++) {
            if (!hWalls[r][c]) continue;
            var wxMid = MAZE_X + (c + 0.5) * CELL_SIZE;
            var dH = hypot(wxMid - ring.x, wy - ring.y);
            if (dH >= loR && dH <= hiR) {
              lightWallH(r, c, dur, gType);
            }
          }
        }

        // Illuminate vertical walls touched by wavefront
        for (var vr = 0; vr < GRID_ROWS; vr++) {
          var vwyMid = MAZE_Y + (vr + 0.5) * CELL_SIZE;
          for (var vc = 0; vc <= GRID_COLS; vc++) {
            if (!vWalls[vr][vc]) continue;
            var vwx = MAZE_X + vc * CELL_SIZE;
            var dV = hypot(vwx - ring.x, vwyMid - ring.y);
            if (dV >= loR && dV <= hiR) {
              lightWallV(vr, vc, dur, gType);
            }
          }
        }

        // Illuminate Gold Real Crystal
        var dCrys = hypot(crystal.x - ring.x, crystal.y - ring.y);
        if (dCrys >= loR && dCrys <= hiR) {
          var prevG = crystal.glow;
          if (dur > crystal.glow || (gType === 1 && crystal.glowType !== 1)) {
            crystal.glow = Math.max(crystal.glow, dur);
            crystal.glowPeak = dur;
            crystal.glowType = gType;
          }
          if (ring.isLocal && prevG < 0.25) {
            spawnSpark(crystal.x, crystal.y, '#FFE600', 7);
          }
        }

        // Illuminate Red Fake Echo Traps
        for (var t = 0; t < traps.length; t++) {
          var tr = traps[t];
          if (!tr.active) continue;
          var dTr = hypot(tr.x - ring.x, tr.y - ring.y);
          if (dTr >= loR && dTr <= hiR) {
            var prevTG = tr.glow;
            if (dur > tr.glow || (gType === 1 && tr.glowType !== 1)) {
              tr.glow = Math.max(tr.glow, dur);
              tr.glowPeak = dur;
              tr.glowType = gType;
            }
            if (ring.isLocal && prevTG < 0.25) {
              spawnSpark(tr.x, tr.y, '#FF3366', 5);
            }
          }
        }

        // Illuminate other players swept by sonar
        for (var p = 0; p < actors.length; p++) {
          var act = actors[p];
          if (act.id === ring.ownerId) continue;
          var dP = hypot(act.x - ring.x, act.y - ring.y);
          if (dP >= loR && dP <= hiR) {
            act.revealGlow = Math.max(act.revealGlow, ring.isLocal ? 1.15 : 0.45);
          }
        }

        // Sparkle cave motes
        for (var m = 0; m < caveMotes.length; m++) {
          var mt = caveMotes[m];
          var dM = hypot(mt.x - ring.x, mt.y - ring.y);
          if (dM >= loR && dM <= hiR) {
            mt.lit = Math.max(mt.lit, ring.isLocal ? 0.9 : 0.4);
          }
        }

        if (ring.r >= ring.maxR) {
          sonarRings.splice(i, 1);
        }
      }
    }

    function decayIllumination(dt) {
      for (var r = 0; r <= GRID_ROWS; r++) {
        for (var c = 0; c < GRID_COLS; c++) {
          if (hGlow[r][c] > 0) hGlow[r][c] = Math.max(0, hGlow[r][c] - dt);
        }
      }
      for (var vr = 0; vr < GRID_ROWS; vr++) {
        for (var vc = 0; vc <= GRID_COLS; vc++) {
          if (vGlow[vr][vc] > 0) vGlow[vr][vc] = Math.max(0, vGlow[vr][vc] - dt);
        }
      }
      for (var cr = 0; cr <= GRID_ROWS; cr++) {
        for (var cc = 0; cc <= GRID_COLS; cc++) {
          if (cornerGlow[cr][cc] > 0) cornerGlow[cr][cc] = Math.max(0, cornerGlow[cr][cc] - dt);
        }
      }
      if (crystal.glow > 0) crystal.glow = Math.max(0, crystal.glow - dt);
      crystal.pulse += dt * 4.5;

      for (var t = 0; t < traps.length; t++) {
        if (traps[t].glow > 0) traps[t].glow = Math.max(0, traps[t].glow - dt);
      }
    }

    // Move actor with smooth sliding wall collision
    function moveActorWithCollision(actor, dx, dy, dt) {
      var prevX = actor.x;
      var prevY = actor.y;
      actor.x += dx;
      actor.y += dy;

      var bumped = false;

      // 2 passes of circle-vs-segment resolution for rock-solid wall & corner sliding
      for (var iter = 0; iter < 2; iter++) {
        var cell = posToCell(actor.x, actor.y);
        var rMin = Math.max(0, cell.r - 1);
        var rMax = Math.min(GRID_ROWS, cell.r + 2);
        var cMin = Math.max(0, cell.c - 1);
        var cMax = Math.min(GRID_COLS, cell.c + 2);

        // Horizontal walls
        for (var r = rMin; r <= rMax; r++) {
          var wy = MAZE_Y + r * CELL_SIZE;
          for (var c = cMin; c < Math.min(GRID_COLS, cMax); c++) {
            if (!hWalls[r][c]) continue;
            var x1 = MAZE_X + c * CELL_SIZE;
            var x2 = x1 + CELL_SIZE;
            var res = distPointToSeg(actor.x, actor.y, x1, wy, x2, wy);
            if (res.dist < COLLIDE_DIST) {
              var nx = actor.x - res.qx;
              var ny = actor.y - res.qy;
              var d = res.dist;
              if (d < 0.0001) {
                ny = (actor.y < wy) ? -1 : 1;
                nx = 0;
                d = 1;
              }
              var push = COLLIDE_DIST - d;
              actor.x += (nx / d) * push;
              actor.y += (ny / d) * push;
              bumped = true;
              if (actor.id === localId) {
                lightWallH(r, c, BUMP_ILLUM_DURATION, 3);
              }
            }
          }
        }

        // Vertical walls
        for (var vr = rMin; vr < Math.min(GRID_ROWS, rMax); vr++) {
          var y1 = MAZE_Y + vr * CELL_SIZE;
          var y2 = y1 + CELL_SIZE;
          for (var vc = cMin; vc <= cMax; vc++) {
            if (!vWalls[vr][vc]) continue;
            var wx = MAZE_X + vc * CELL_SIZE;
            var resV = distPointToSeg(actor.x, actor.y, wx, y1, wx, y2);
            if (resV.dist < COLLIDE_DIST) {
              var vnx = actor.x - resV.qx;
              var vny = actor.y - resV.qy;
              var vd = resV.dist;
              if (vd < 0.0001) {
                vnx = (actor.x < wx) ? -1 : 1;
                vny = 0;
                vd = 1;
              }
              var vpush = COLLIDE_DIST - vd;
              actor.x += (vnx / vd) * vpush;
              actor.y += (vny / vd) * vpush;
              bumped = true;
              if (actor.id === localId) {
                lightWallV(vr, vc, BUMP_ILLUM_DURATION, 3);
              }
            }
          }
        }

        // Strict outer maze bounds
        actor.x = clamp(actor.x, MAZE_X + COLLIDE_DIST, MAZE_X + MAZE_W - COLLIDE_DIST);
        actor.y = clamp(actor.y, MAZE_Y + COLLIDE_DIST, MAZE_Y + MAZE_H - COLLIDE_DIST);
      }

      var movedDist = hypot(actor.x - prevX, actor.y - prevY);
      if (movedDist > 0.25 && dt > 0) {
        actor.vx = (actor.x - prevX) / dt;
        actor.vy = (actor.y - prevY) / dt;
        actor.facingX = (actor.x - prevX) / movedDist;
        actor.facingY = (actor.y - prevY) / movedDist;
        actor.stepAccum += movedDist;
        if (actor.stepAccum >= 22) {
          actor.stepAccum = 0;
          footRipples.push({
            x: actor.x,
            y: actor.y,
            r: 4,
            maxR: actor.id === localId ? 17 : 13,
            life: 0.34,
            maxLife: 0.34,
            color: actor.id === localId ? '#00F0FF' : actor.color
          });
        }
      } else {
        actor.vx = 0;
        actor.vy = 0;
      }

      return { bumped: bumped, movedDist: movedDist };
    }

    function getLocalDesiredDir(actor) {
      var kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      var ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (kx !== 0 || ky !== 0) {
        actor.moveTarget = null;
        var kl = hypot(kx, ky);
        return { dx: kx / kl, dy: ky / kl, active: true };
      }

      if (pointerDown) {
        var pdx = pointerCurX - actor.x;
        var pdy = pointerCurY - actor.y;
        var pd = hypot(pdx, pdy);
        if (pd > 5) {
          return { dx: pdx / pd, dy: pdy / pd, active: true };
        }
        return { dx: 0, dy: 0, active: false };
      }

      if (actor.moveTarget) {
        var tdx = actor.moveTarget.x - actor.x;
        var tdy = actor.moveTarget.y - actor.y;
        var td = hypot(tdx, tdy);
        if (td <= 5) {
          actor.moveTarget = null;
          return { dx: 0, dy: 0, active: false };
        }
        return { dx: tdx / td, dy: tdy / td, active: true };
      }

      return { dx: 0, dy: 0, active: false };
    }

    function updateBotActor(bot, dt) {
      var cfg = BOT_CFG[bot.difficulty] || BOT_CFG.normal;

      // Periodic sonar ping
      bot.botPingTimer -= dt;
      if (bot.botPingTimer <= 0 && bot.sonarCd <= 0) {
        triggerSonarPing(bot, 0);
        bot.botPingTimer = cfg.pingMin + rng() * (cfg.pingMax - cfg.pingMin);
      }

      // Reaction delay before heading toward a new wave crystal
      if (!bot.botKnowsWave) {
        bot.botReactTimer -= dt;
        if (bot.botReactTimer <= 0) {
          if (bot.sonarCd <= 0) {
            triggerSonarPing(bot, 0);
            bot.botPingTimer = cfg.pingMin + rng() * (cfg.pingMax - cfg.pingMin);
          } else {
            planBotRoute(bot);
          }
        }
      }

      if (bot.stunTimer > 0) return;

      // Ensure bot has a valid BFS path
      if (!bot.botPath || bot.botPath.length === 0) {
        if (bot.botKnowsWave) {
          planBotRoute(bot);
        } else {
          // Gentle patrol to adjacent open cell while waiting to ping
          var curC = posToCell(bot.x, bot.y);
          var nbs = getOpenNeighbors(curC.c, curC.r);
          if (nbs.length > 0) {
            var pick = nbs[Math.floor(rng() * nbs.length)];
            bot.botPath = [pick];
          }
        }
      }

      if (!bot.botPath || bot.botPath.length === 0) return;

      var nextCell = bot.botPath[0];
      var wx = cellCenterX(nextCell.c);
      var wy = cellCenterY(nextCell.r);
      var dx = wx - bot.x;
      var dy = wy - bot.y;
      var dist = hypot(dx, dy);

      if (dist <= 6) {
        bot.botPath.shift();
        if (bot.botPath.length === 0) return;
        nextCell = bot.botPath[0];
        wx = cellCenterX(nextCell.c);
        wy = cellCenterY(nextCell.r);
        dx = wx - bot.x;
        dy = wy - bot.y;
        dist = hypot(dx, dy);
      }

      if (dist > 0.1) {
        var spd = PLAYER_SPEED * cfg.speedMul;
        var step = Math.min(dist, spd * dt);
        var moveRes = moveActorWithCollision(bot, (dx / dist) * step, (dy / dist) * step, dt);
        if (moveRes.bumped && moveRes.movedDist < 0.2) {
          // Recompute clean BFS if snagged
          planBotRoute(bot);
        }
      }
    }

    function handleCrystalAndTrapChecks(dt) {
      // Respawn shattered traps
      for (var ti = 0; ti < traps.length; ti++) {
        var tr = traps[ti];
        if (!tr.active) {
          tr.respawnTimer -= dt;
          if (tr.respawnTimer <= 0) {
            var nc = pickTrapCell(crystal.c, crystal.r, traps);
            tr.c = nc.c;
            tr.r = nc.r;
            tr.x = cellCenterX(nc.c);
            tr.y = cellCenterY(nc.r);
            tr.active = true;
            tr.glow = 0;
          }
        }
      }

      // Check each actor against Gold Real Crystal & Red Fake Echo Traps
      for (var i = 0; i < actors.length; i++) {
        var a = actors[i];

        // 1) Real Gold Crystal capture
        if (hypot(a.x - crystal.x, a.y - crystal.y) <= CRYSTAL_PICKUP_R) {
          a.streak += 1;
          a.crystalsGot += 1;
          var bonus = Math.min(a.streak - 1, 3) * STREAK_BONUS_STEP;
          var pts = SCORE_CRYSTAL + bonus;
          a.score += pts;
          if (api && typeof api.addScore === 'function') {
            api.addScore(a.id, pts);
          }

          var oldX = crystal.x;
          var oldY = crystal.y;
          var oldC = crystal.c;
          var oldR = crystal.r;

          captureFlashes.push({
            x: oldX,
            y: oldY,
            r: 8,
            maxR: 54,
            life: 0.55,
            maxLife: 0.55,
            color: '#FFE600',
            text: a.streak >= 2 ? ('+' + pts + ' x' + a.streak) : ('+' + pts)
          });
          spawnSpark(oldX, oldY, '#FFE600', 16);

          if (api && typeof api.burst === 'function') {
            api.burst(oldX, oldY, '#FFE600', 14);
          }
          if (api && typeof api.popup === 'function') {
            var popLabel = a.streak >= 2 ? ('+' + pts + ' SER\u0130 x' + a.streak) : ('+' + pts);
            api.popup(oldX, oldY - 12, popLabel, '#FFE600');
          }
          if (api && api.sfx) {
            if (a.streak >= 2 && typeof api.sfx.combo === 'function') {
              api.sfx.combo();
            } else if (typeof api.sfx.good === 'function') {
              api.sfx.good();
            }
          }

          if (a.id === localId) {
            showStatusFlash('KR\u0130STAL KAPILDI! +' + pts, '#FFE600', 1.4);
          } else {
            showStatusFlash(a.name.slice(0, 7) + ' KR\u0130STAL KAPTI!', a.color, 1.2);
          }

          waveNumber += 1;
          spawnWaveObjects(oldC, oldR, a);
          broadcastHostState(true);
          break; // One capture per tick
        }

        // 2) Red Fake Echo Trap collision
        if (a.trapInvuln <= 0) {
          for (var j = 0; j < traps.length; j++) {
            var trap = traps[j];
            if (!trap.active) continue;
            if (hypot(a.x - trap.x, a.y - trap.y) <= TRAP_HIT_R) {
              a.score += SCORE_TRAP;
              a.streak = 0;
              a.stunTimer = TRAP_STUN_TIME;
              a.trapInvuln = TRAP_INVULN_TIME;
              a.revealGlow = 1.0;

              if (api && typeof api.addScore === 'function') {
                api.addScore(a.id, SCORE_TRAP);
              }

              captureFlashes.push({
                x: trap.x,
                y: trap.y,
                r: 6,
                maxR: 42,
                life: 0.45,
                maxLife: 0.45,
                color: '#FF3366',
                text: '-12'
              });
              spawnSpark(trap.x, trap.y, '#FF3366', 14);

              if (api && typeof api.burst === 'function') {
                api.burst(trap.x, trap.y, '#FF3366', 10);
              }
              if (api && typeof api.popup === 'function') {
                api.popup(trap.x, trap.y - 10, '-12 SAHTE YANKI!', '#FF3366');
              }
              if (a.id === localId) {
                if (api && typeof api.shake === 'function') api.shake(9);
                if (api && api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
                showStatusFlash('SAHTE YANKI! -12 & SARSINTI', '#FF3366', 1.3);
              } else if (api && api.sfx && typeof api.sfx.bad === 'function' && !a.isBot) {
                api.sfx.bad();
              }

              trap.active = false;
              trap.glow = 0;
              trap.respawnTimer = TRAP_RESPAWN_DELAY;
              broadcastHostState(true);
              break;
            }
          }
        }
      }
    }

    function broadcastHostState(includeWalls) {
      if (!isHost || !api || typeof api.broadcastPublic !== 'function') return;
      var payload = {
        w: waveNumber,
        c: { c: crystal.c, r: crystal.r },
        t: traps.map(function (tr) {
          return { id: tr.id, c: tr.c, r: tr.r, a: tr.active ? 1 : 0 };
        }),
        p: actors.map(function (a) {
          return {
            id: a.id,
            x: Math.round(a.x * 10) / 10,
            y: Math.round(a.y * 10) / 10,
            fx: Math.round(a.facingX * 100) / 100,
            fy: Math.round(a.facingY * 100) / 100,
            sc: Math.round(a.score),
            st: a.streak,
            cg: a.crystalsGot,
            sn: Math.round(a.stunTimer * 100) / 100,
            cd: Math.round(a.sonarCd * 100) / 100
          };
        }),
        rings: pendingNetRings.slice()
      };
      if (includeWalls) {
        payload.maze = encodeWalls();
      }
      pendingNetRings = [];
      api.broadcastPublic(payload);
    }

    // =========================================================================
    // RENDERING (32-bit Modern Pixel Art - Sonar Mağara)
    // =========================================================================

    function render(ctx) {
      if (!ctx) return;
      ctx.save();
      setCrisp(ctx);

      // Deep abyssal cavern background
      ctx.fillStyle = '#121024';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle dark stone pixel grid backdrop
      ctx.fillStyle = '#1B1936';
      for (var by = 0; by < LOGICAL_H; by += 16) {
        ctx.fillRect(0, by, LOGICAL_W, 2);
      }

      renderTopBanner(ctx);
      renderSubHud(ctx);
      renderCaveMaze(ctx);
      renderSonarButton(ctx);
      renderScoreCards(ctx);

      ctx.restore();
    }

    function renderTopBanner(ctx) {
      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#14162C', '#B366FF', '#121024');

      // Left animated sonar pulse emblem
      var icx = Math.round(BANNER_X + 26);
      var icy = Math.round(BANNER_Y + 29);
      ctx.fillStyle = '#121024';
      ctx.fillRect(icx - 14, icy - 14, 28, 28);
      ctx.strokeStyle = '#3E4782';
      ctx.lineWidth = 2;
      ctx.strokeRect(icx - 14, icy - 14, 28, 28);

      var pulseR = 3 + ((animTime * 16) % 11);
      ctx.save();
      ctx.globalAlpha = clamp(1 - pulseR / 15, 0.15, 1);
      strokePixelCircle(ctx, icx, icy, pulseR, '#00F0FF', 2);
      ctx.restore();

      ctx.fillStyle = '#B366FF';
      ctx.fillRect(icx - 2, icy - 2, 4, 4);

      // Title & subtitle
      drawText(ctx, 'SONAR MA\u011eARA', BANNER_X + 48, BANNER_Y + 22, 13, '#F4F6FF', 'left', '#121024');
      drawText(ctx, 'DALGA #' + waveNumber + ' \u2022 7x7 LAB\u0130RENT', BANNER_X + 48, BANNER_Y + 42, 9.5, '#00F0FF', 'left', '#121024');

      // Right timer pill
      var tLeft = Math.max(0, Math.ceil(currentTimeLeft));
      var urgent = tLeft <= 10;
      var timerCol = urgent ? '#FF3366' : '#FFE600';
      drawBox(ctx, BANNER_X + BANNER_W - 76, BANNER_Y + 10, 66, 38, '#121024', urgent ? '#FF3366' : '#4B3A80', '#121024');
      drawText(ctx, tLeft + 's', BANNER_X + BANNER_W - 43, BANNER_Y + 29, 17, timerCol, 'center', '#121024');
    }

    function renderSubHud(ctx) {
      drawBox(ctx, SUBHUD_X, SUBHUD_Y, SUBHUD_W, SUBHUD_H, '#101327', '#2E3666', '#06070F');

      if (statusFlashTimer > 0 && statusFlashText) {
        drawText(ctx, statusFlashText, LOGICAL_W * 0.5, SUBHUD_Y + 14, 10.5, statusFlashColor, 'center', '#080914');
        return;
      }

      // Legend: Gold Crystal +28 | Red Fake Echo -12
      var midY = SUBHUD_Y + 14;
      // Gold mini diamond icon
      drawMiniCrystalIcon(ctx, SUBHUD_X + 20, midY, '#FFE600', '#FFF9A6');
      drawText(ctx, 'KR\u0130STAL +28', SUBHUD_X + 32, midY, 9.5, '#FFE600', 'left', '#080914');

      // Red mini trap icon
      drawMiniTrapIcon(ctx, SUBHUD_X + 162, midY);
      drawText(ctx, 'SAHTE -12', SUBHUD_X + 174, midY, 9.5, '#FF4D79', 'left', '#080914');

      // Local streak badge
      var loc = actorById[localId];
      var st = loc ? loc.streak : 0;
      var stText = st > 0 ? ('SER\u0130 x' + st) : 'SONAR A\u00c7';
      var stCol = st >= 2 ? '#00FF9D' : '#B366FF';
      drawText(ctx, stText, SUBHUD_X + SUBHUD_W - 10, midY, 9.5, stCol, 'right', '#080914');
    }

    function drawMiniCrystalIcon(ctx, cx, cy, col, hi) {
      var x = Math.round(cx);
      var y = Math.round(cy);
      ctx.fillStyle = col;
      ctx.fillRect(x - 2, y - 6, 4, 12);
      ctx.fillRect(x - 4, y - 3, 8, 6);
      ctx.fillRect(x - 6, y - 1, 12, 2);
      ctx.fillStyle = hi;
      ctx.fillRect(x - 1, y - 4, 2, 4);
    }

    function drawMiniTrapIcon(ctx, cx, cy) {
      var x = Math.round(cx);
      var y = Math.round(cy);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(x - 5, y - 5, 3, 3);
      ctx.fillRect(x + 2, y - 5, 3, 3);
      ctx.fillRect(x - 2, y - 2, 4, 4);
      ctx.fillRect(x - 5, y + 2, 3, 3);
      ctx.fillRect(x + 2, y + 2, 3, 3);
    }

    function renderCaveMaze(ctx) {
      // Outer cavern stone bezel
      drawBox(ctx, FRAME_X, FRAME_Y, FRAME_W, FRAME_H, '#16142C', '#382B66', '#121024');
      fillTileTexture(ctx, FRAME_X + 2, FRAME_Y + 2, FRAME_W - 4, FRAME_H - 4, 'stone');

      // Clip interior cave
      ctx.save();
      ctx.beginPath();
      ctx.rect(MAZE_X - 4, MAZE_Y - 4, MAZE_W + 8, MAZE_H + 8);
      ctx.clip();

      // Pitch-dark cavern floor
      ctx.fillStyle = '#0D0C1C';
      ctx.fillRect(MAZE_X - 4, MAZE_Y - 4, MAZE_W + 8, MAZE_H + 8);

      // Very faint 7x7 sonar floor grid ticks (gives spatial scale without revealing walls)
      ctx.fillStyle = '#181A36';
      for (var gy = 1; gy < GRID_ROWS; gy++) {
        for (var gx = 1; gx < GRID_COLS; gx++) {
          ctx.fillRect(MAZE_X + gx * CELL_SIZE - 1, MAZE_Y + gy * CELL_SIZE - 1, 2, 2);
        }
      }

      // Dark stone floor specks
      for (var si = 0; si < floorSpecks.length; si++) {
        var sp = floorSpecks[si];
        ctx.fillStyle = sp.tone;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.w, sp.h);
      }

      // Subtle dark personal aura around local player (4x4 Bayer radial dither)
      var localAct = actorById[localId];
      if (localAct) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        fillDitherRadial(ctx, localAct.x, localAct.y, 32, '#B366FF', 0.35);
        ctx.globalAlpha = 0.28;
        fillDitherRadial(ctx, localAct.x, localAct.y, 18, '#00F0FF', 0.45);
        ctx.restore();
      }

      // Footstep echo ripples (crisp stepped pixel circles)
      for (var fi = 0; fi < footRipples.length; fi++) {
        var fr = footRipples[fi];
        var fAlpha = clamp(fr.life / fr.maxLife, 0, 1) * 0.42;
        ctx.save();
        ctx.globalAlpha = fAlpha;
        strokePixelCircle(ctx, fr.x, fr.y, fr.r, fr.color, 2);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Ambient floating cavern motes (glow when swept by sonar)
      for (var mi = 0; mi < caveMotes.length; mi++) {
        var mt = caveMotes[mi];
        var baseA = 0.08 + 0.06 * Math.sin(animTime * 2 + mt.phase);
        var litA = clamp(mt.lit, 0, 1) * 0.75;
        ctx.fillStyle = litA > 0.1 ? '#66F7FF' : '#3A2E6E';
        ctx.globalAlpha = clamp(baseA + litA, 0, 0.9);
        ctx.fillRect(Math.round(mt.x), Math.round(mt.y), litA > 0.25 ? 3 : 2, litA > 0.25 ? 3 : 2);
      }
      ctx.globalAlpha = 1;

      // Draw tap-to-move / drag indicator for local player (pixelated dashed guide)
      if (localAct && (pointerDown || localAct.moveTarget)) {
        var tx = pointerDown ? pointerCurX : localAct.moveTarget.x;
        var ty = pointerDown ? pointerCurY : localAct.moveTarget.y;
        ctx.save();
        ctx.globalAlpha = 0.42;
        var ldx = tx - localAct.x;
        var ldy = ty - localAct.y;
        var ldist = hypot(ldx, ldy);
        if (ldist > 6) {
          var segStep = 10;
          for (var sd = 0; sd < ldist; sd += segStep) {
            var s0 = sd / ldist;
            var s1 = Math.min(1, (sd + 5) / ldist);
            drawPixelLine(
              ctx,
              localAct.x + ldx * s0,
              localAct.y + ldy * s0,
              localAct.x + ldx * s1,
              localAct.y + ldy * s1,
              '#00F0FF',
              2
            );
          }
        }
        ctx.globalAlpha = 1;

        var wPulse = Math.round(6 + Math.sin(animTime * 10) * 2);
        var rtx = Math.round(tx);
        var rty = Math.round(ty);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(rtx - wPulse, rty - wPulse, wPulse * 2, 2);
        ctx.fillRect(rtx - wPulse, rty + wPulse - 2, wPulse * 2, 2);
        ctx.fillRect(rtx - wPulse, rty - wPulse, 2, wPulse * 2);
        ctx.fillRect(rtx + wPulse - 2, rty - wPulse, 2, wPulse * 2);
        ctx.restore();
      }

      // Draw illuminated maze walls (only visible when lit by sonar or bump!)
      renderMazeWalls(ctx);

      // Draw Gold Real Crystal (visible when lit by sonar!)
      renderCrystal(ctx);

      // Draw Red Fake Echo Traps (visible when lit by sonar!)
      renderTraps(ctx);

      // Draw expanding sonar wave rings
      renderSonarRings(ctx);

      // Draw capture / trap flashes (stepped pixel circle)
      for (var ci = 0; ci < captureFlashes.length; ci++) {
        var cf = captureFlashes[ci];
        var ca = clamp(cf.life / cf.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = ca;
        strokePixelCircle(ctx, cf.x, cf.y, cf.r, cf.color, 4);
        ctx.restore();
      }

      // Draw all 4 players
      renderActors(ctx);

      // Draw pixel spark particles
      for (var pi = 0; pi < particles.length; pi++) {
        var pt = particles[pi];
        var pa = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.globalAlpha = pa;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Top decorative cave stalactites along inner roof edge
      ctx.fillStyle = '#181430';
      for (var st = 0; st < stalactites.length; st++) {
        var stl = stalactites[st];
        ctx.fillRect(stl.x, MAZE_Y - 4, stl.w, stl.h);
        ctx.fillRect(stl.x + 2, MAZE_Y - 4 + stl.h, Math.max(2, stl.w - 4), 2);
      }

      ctx.restore();

      // Subtle glowing inner border trim when a local sonar is active
      if (pingBtnFlash > 0) {
        ctx.strokeStyle = 'rgba(0, 240, 255, ' + (pingBtnFlash * 1.6).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.strokeRect(FRAME_X + 2, FRAME_Y + 2, FRAME_W - 4, FRAME_H - 4);
      }
    }

    function renderMazeWalls(ctx) {
      var thick = 6;
      var halfT = 3;

      // Horizontal walls
      for (var r = 0; r <= GRID_ROWS; r++) {
        var wy = MAZE_Y + r * CELL_SIZE;
        var isOuterH = (r === 0 || r === GRID_ROWS);
        for (var c = 0; c < GRID_COLS; c++) {
          if (!hWalls[r][c]) continue;
          var g = hGlow[r][c];
          if (g <= 0.01 && !isOuterH) continue;

          var wx = MAZE_X + c * CELL_SIZE;
          if (g <= 0.01 && isOuterH) {
            // Very faint outer cavern boundary rock
            ctx.fillStyle = '#191633';
            ctx.fillRect(wx, wy - halfT, CELL_SIZE, thick);
            continue;
          }

          var peak = Math.max(0.2, hGlowPeak[r][c]);
          var ratio = clamp(g / peak, 0, 1);
          var gType = hGlowType[r][c];
          drawLitWallSegment(ctx, wx, wy - halfT, CELL_SIZE, thick, ratio, gType, true);
        }
      }

      // Vertical walls
      for (var vr = 0; vr < GRID_ROWS; vr++) {
        var vwy = MAZE_Y + vr * CELL_SIZE;
        for (var vc = 0; vc <= GRID_COLS; vc++) {
          if (!vWalls[vr][vc]) continue;
          var vg = vGlow[vr][vc];
          var isOuterV = (vc === 0 || vc === GRID_COLS);
          if (vg <= 0.01 && !isOuterV) continue;

          var vwx = MAZE_X + vc * CELL_SIZE;
          if (vg <= 0.01 && isOuterV) {
            ctx.fillStyle = '#191633';
            ctx.fillRect(vwx - halfT, vwy, thick, CELL_SIZE);
            continue;
          }

          var vPeak = Math.max(0.2, vGlowPeak[vr][vc]);
          var vRatio = clamp(vg / vPeak, 0, 1);
          var vgType = vGlowType[vr][vc];
          drawLitWallSegment(ctx, vwx - halfT, vwy, thick, CELL_SIZE, vRatio, vgType, false);
        }
      }

      // Corner joints where walls intersect
      for (var cr = 0; cr <= GRID_ROWS; cr++) {
        for (var cc = 0; cc <= GRID_COLS; cc++) {
          var cg = cornerGlow[cr][cc];
          if (cg <= 0.02) continue;
          var ca = clamp(cg / ILLUM_DURATION, 0, 1);
          var cx = MAZE_X + cc * CELL_SIZE - halfT;
          var cy = MAZE_Y + cr * CELL_SIZE - halfT;
          ctx.globalAlpha = ca * 0.95;
          ctx.fillStyle = ca > 0.72 ? '#B8FFFF' : '#B366FF';
          ctx.fillRect(cx, cy, thick, thick);
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = ca * 0.6;
          ctx.fillRect(cx + 2, cy + 2, 2, 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawLitWallSegment(ctx, x, y, w, h, ratio, gType, isHoriz) {
      var alpha = gType === 1
        ? clamp(ratio * 1.15, 0, 1)
        : (gType === 2 ? ratio * 0.55 : ratio * 0.68);

      // Soft outer glow halo
      ctx.globalAlpha = alpha * 0.28;
      ctx.fillStyle = gType === 3 ? '#B366FF' : (ratio > 0.65 ? '#00F0FF' : '#9D4DFF');
      ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

      // Main 32-bit pixel stone/sonar wall block
      ctx.globalAlpha = alpha;
      ctx.fillStyle = gType === 3 ? '#6E35B8' : (gType === 2 ? '#5E38A8' : '#2E1E5C');
      ctx.fillRect(x, y, w, h);

      // Glowing neon core stripe
      ctx.fillStyle = gType === 3
        ? '#D599FF'
        : (ratio > 0.78 ? '#D6FFFF' : (ratio > 0.35 ? '#00F0FF' : '#B366FF'));
      if (isHoriz) {
        ctx.fillRect(x + 2, y + 1, w - 4, h - 2);
        // Pixel highlight dash
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillRect(x + 8, y + 2, 10, 1);
        ctx.fillRect(x + 26, y + 2, 8, 1);
      } else {
        ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillRect(x + 2, y + 8, 1, 10);
        ctx.fillRect(x + 2, y + 26, 1, 8);
      }
      ctx.globalAlpha = 1;
    }

    function renderCrystal(ctx) {
      if (crystal.glow <= 0.01) return;
      var ratio = clamp(crystal.glow / Math.max(0.2, crystal.glowPeak), 0, 1);
      var alpha = crystal.glowType === 1 ? clamp(ratio * 1.25, 0, 1) : ratio * 0.58;
      var cx = Math.round(crystal.x);
      var cy = Math.round(crystal.y + Math.sin(crystal.pulse) * 2.2);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Grounded stepped contact shadow
      drawContactShadow(ctx, cx, Math.round(crystal.y) + 12, 8, 3);

      // Golden sonar bloom (4x4 Bayer radial dither)
      var haloR = 14 + Math.sin(crystal.pulse * 1.5) * 3;
      ctx.save();
      ctx.globalAlpha = alpha * 0.42;
      fillDitherRadial(ctx, cx, cy, haloR + 8, '#FFAE00', 0.45);
      ctx.globalAlpha = alpha * 0.58;
      fillDitherRadial(ctx, cx, cy, haloR, '#FFE600', 0.55);
      ctx.restore();

      // 32-bit faceted pixel gold crystal
      ctx.fillStyle = '#6B3D00';
      ctx.fillRect(cx - 4, cy - 11, 8, 22);
      ctx.fillRect(cx - 8, cy - 7, 16, 14);
      ctx.fillRect(cx - 10, cy - 3, 20, 6);

      ctx.fillStyle = '#FFAE00';
      ctx.fillRect(cx - 3, cy - 9, 6, 18);
      ctx.fillRect(cx - 6, cy - 5, 12, 10);
      ctx.fillRect(cx - 8, cy - 2, 16, 4);

      ctx.fillStyle = '#FFE600';
      ctx.fillRect(cx - 2, cy - 8, 4, 14);
      ctx.fillRect(cx - 5, cy - 4, 9, 7);

      ctx.fillStyle = '#FFFDE0';
      ctx.fillRect(cx - 2, cy - 6, 3, 5);
      ctx.fillRect(cx - 4, cy - 3, 2, 3);

      // Twinkle cross star
      if (ratio > 0.3) {
        ctx.fillStyle = '#FFFBE6';
        ctx.fillRect(cx - 1, cy - 15, 2, 3);
        ctx.fillRect(cx - 1, cy + 12, 2, 3);
        ctx.fillRect(cx - 14, cy - 1, 3, 2);
        ctx.fillRect(cx + 11, cy - 1, 3, 2);
      }

      // Micro +28 badge when brightly lit
      if (crystal.glowType === 1 && ratio > 0.35) {
        drawText(ctx, '+28', cx, cy - 17, 8.5, '#FFE600', 'center', '#121024');
      }

      ctx.restore();
    }

    function renderTraps(ctx) {
      for (var i = 0; i < traps.length; i++) {
        var tr = traps[i];
        if (!tr.active || tr.glow <= 0.01) continue;
        var ratio = clamp(tr.glow / Math.max(0.2, tr.glowPeak), 0, 1);
        var alpha = tr.glowType === 1 ? clamp(ratio * 1.2, 0, 1) : ratio * 0.55;
        var tx = Math.round(tr.x + (Math.sin(animTime * 22 + i) * 0.9));
        var ty = Math.round(tr.y);

        ctx.save();
        ctx.globalAlpha = alpha;

        // Grounded stepped contact shadow
        drawContactShadow(ctx, tx, ty + 10, 8, 3);

        // Crimson warning bloom (4x4 Bayer radial dither)
        ctx.save();
        ctx.globalAlpha = alpha * 0.52;
        fillDitherRadial(ctx, tx, ty, 20, '#FF3366', 0.48);
        ctx.restore();

        // Jagged pixel fake-echo mimic shard
        ctx.fillStyle = '#5C0822';
        ctx.fillRect(tx - 8, ty - 8, 16, 16);
        ctx.fillStyle = '#FF3366';
        ctx.fillRect(tx - 6, ty - 6, 12, 12);
        // Spiky corners
        ctx.fillRect(tx - 9, ty - 2, 18, 4);
        ctx.fillRect(tx - 2, ty - 9, 4, 18);

        // Dark cracked X interior
        ctx.fillStyle = '#1E0612';
        ctx.fillRect(tx - 4, ty - 4, 2, 2);
        ctx.fillRect(tx + 2, ty - 4, 2, 2);
        ctx.fillRect(tx - 1, ty - 1, 2, 2);
        ctx.fillRect(tx - 4, ty + 2, 2, 2);
        ctx.fillRect(tx + 2, ty + 2, 2, 2);

        // Bright warning pixel glints
        ctx.fillStyle = '#FFB3C6';
        ctx.fillRect(tx - 2, ty - 6, 2, 2);
        ctx.fillRect(tx + 4, ty - 1, 2, 2);

        if (tr.glowType === 1 && ratio > 0.35) {
          drawText(ctx, '-12', tx, ty - 15, 8, '#FF5C8A', 'center', '#121024');
        }

        ctx.restore();
      }
    }

    function renderSonarRings(ctx) {
      for (var i = 0; i < sonarRings.length; i++) {
        var ring = sonarRings[i];
        var prog = clamp(ring.r / ring.maxR, 0, 1);
        var alpha = (1 - prog) * (ring.isLocal ? 0.92 : 0.48);
        if (alpha <= 0.02) continue;

        ctx.save();
        // Outer crisp cyan/purple pixel sonar wave
        ctx.globalAlpha = alpha;
        strokePixelCircle(ctx, ring.x, ring.y, ring.r, ring.color, ring.isLocal ? 4 : 2);

        // Trailing harmonic purple dashed pixel echo ring
        if (ring.r > 12) {
          ctx.globalAlpha = alpha * 0.55;
          var innerR = ring.r - 9;
          var dashCount = 12;
          var stepAng = (Math.PI * 2) / dashCount;
          for (var d = 0; d < dashCount; d++) {
            var a0 = d * stepAng;
            drawPixelArc(ctx, ring.x, ring.y, innerR, a0, a0 + stepAng * 0.52, ring.color2, 2);
          }
        }
        ctx.restore();
      }
    }

    function renderActors(ctx) {
      // Render rivals first, local player on top
      var ordered = actors.slice().sort(function (a, b) {
        if (a.id === localId) return 1;
        if (b.id === localId) return -1;
        return a.index - b.index;
      });

      for (var i = 0; i < ordered.length; i++) {
        var a = ordered[i];
        var isLocal = (a.id === localId);
        var visAlpha = isLocal ? 1.0 : clamp(0.34 + a.revealGlow * 0.66, 0.34, 1.0);
        var jitterX = a.stunTimer > 0 ? Math.sin(animTime * 55) * 3 : 0;
        var jitterY = a.stunTimer > 0 ? Math.cos(animTime * 48) * 2 : 0;
        var px = Math.round(a.x + jitterX);
        var py = Math.round(a.y + jitterY);

        ctx.save();
        ctx.globalAlpha = visAlpha;

        // Grounded stepped contact shadow beneath explorer
        drawContactShadow(ctx, px, py + 11, 10, 4);

        // Ping activation flash pixel ring
        if (a.pingFlash > 0) {
          strokePixelCircle(ctx, px, py, 14 + (0.42 - a.pingFlash) * 22, '#00F0FF', 2);
        }

        // Colored explorer base ring
        ctx.fillStyle = '#121024';
        ctx.fillRect(px - 11, py - 11, 22, 22);
        ctx.strokeStyle = a.stunTimer > 0 ? '#FF3366' : a.color;
        ctx.lineWidth = isLocal ? 2 : 2;
        ctx.strokeRect(px - 11, py - 11, 22, 22);

        // Draw avatar using api.drawAvatar(ctx, p.avatarId, ...)
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, a.avatarId, px - 9, py - 9, 18);
        } else {
          ctx.fillStyle = a.color;
          ctx.fillRect(px - 7, py - 7, 14, 14);
        }

        // Local player directional chevron & bright indicator
        if (isLocal) {
          var tipX = Math.round(px + a.facingX * 15);
          var tipY = Math.round(py + a.facingY * 15);
          ctx.fillStyle = '#00F0FF';
          ctx.fillRect(tipX - 2, tipY - 2, 4, 4);
        }

        // Stun electric sparks
        if (a.stunTimer > 0) {
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(px - 13, py - 13, 3, 3);
          ctx.fillRect(px + 10, py - 13, 3, 3);
          drawText(ctx, '!', px, py - 18, 10, '#FF3366', 'center', '#121024');
        }

        ctx.restore();
      }
    }

    function renderSonarButton(ctx) {
      var loc = actorById[localId];
      var cd = loc ? loc.sonarCd : 0;
      var ready = cd <= 0.02;
      var pressOffset = pingBtnPressed ? 2 : 0;

      var bgCol = ready ? '#24154A' : '#131426';
      var borderCol = pingBtnFlash > 0 ? '#00F0FF' : (ready ? '#B366FF' : '#3A3E66');
      drawBox(ctx, PING_BTN_X, PING_BTN_Y + pressOffset, PING_BTN_W, PING_BTN_H - pressOffset, bgCol, borderCol, '#04050B');

      // Subtle animated sonar wave bars on left & right of button when ready
      if (ready) {
        var glowPulse = 0.28 + 0.22 * Math.sin(animTime * 6);
        ctx.fillStyle = 'rgba(0, 240, 255, ' + glowPulse.toFixed(2) + ')';
        ctx.fillRect(PING_BTN_X + 6, PING_BTN_Y + 6 + pressOffset, PING_BTN_W - 12, 4);
      }

      // Draw pixel speaker/sonar wave icon on left
      var ix = PING_BTN_X + 34;
      var iy = PING_BTN_Y + 28 + pressOffset;
      ctx.fillStyle = ready ? '#00F0FF' : '#58608A';
      ctx.fillRect(ix - 8, iy - 4, 4, 8);
      ctx.fillRect(ix - 4, iy - 7, 4, 14);
      // Sonar arcs
      ctx.fillStyle = ready ? '#B366FF' : '#40466B';
      ctx.fillRect(ix + 3, iy - 5, 2, 10);
      ctx.fillRect(ix + 7, iy - 8, 2, 16);
      if (ready) {
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(ix + 11, iy - 10, 2, 20);
      }

      // Main button label
      var mainLabel = ready ? 'SONAR P\u0130NG' : ('DOLUYOR ' + cd.toFixed(1) + 's');
      var mainCol = ready ? '#FFFFFF' : '#7E86B2';
      drawText(ctx, mainLabel, LOGICAL_W * 0.5 + 8, PING_BTN_Y + 24 + pressOffset, 16, mainCol, 'center', '#080914');

      // Helper subtext
      var subLabel = ready ? 'DOKUN veya SPACE \u2022 1.35sn PARLATIR' : 'S\u00dcR\u00dcKLE / DOKUN \u0130LE HAREKET ET';
      drawText(ctx, subLabel, LOGICAL_W * 0.5 + 8, PING_BTN_Y + 44 + pressOffset, 8.5, ready ? '#00F0FF' : '#6A739E', 'center', '#080914');

      // Cooldown / Ready progress strip inside bottom of button
      var barX = PING_BTN_X + 12;
      var barY = PING_BTN_Y + PING_BTN_H - 10 + pressOffset;
      var barW = PING_BTN_W - 24;
      var barH = 5;
      ctx.fillStyle = '#0B0C1A';
      ctx.fillRect(barX, barY, barW, barH);
      var charge = clamp(1 - cd / SONAR_COOLDOWN, 0, 1);
      ctx.fillStyle = ready ? '#00FF9D' : '#B366FF';
      ctx.fillRect(barX, barY, Math.round(barW * charge), barH);
    }

    function renderScoreCards(ctx) {
      // Determine leader score
      var topScore = -999999;
      for (var k = 0; k < actors.length; k++) {
        if (actors[k].score > topScore) topScore = actors[k].score;
      }

      for (var i = 0; i < 4; i++) {
        var cx = CARD_START_X + i * CARD_STEP_X;
        var a = actors[i];
        if (!a) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#101222', '#262B4D', '#05060C');
          continue;
        }

        var isLocal = (a.id === localId);
        var isLeader = (a.score === topScore && topScore > 0);
        var border = a.stunTimer > 0
          ? '#FF3366'
          : (isLocal ? '#00F0FF' : (isLeader ? '#FFE600' : '#353C6E'));
        var fill = isLocal ? '#1A1C3A' : '#13152B';

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, fill, border, '#05060C');

        var midX = cx + CARD_W * 0.5;

        // Top badge (SEN / BOT / LİDER)
        var tagText = isLeader ? '\u2605 L\u0130DER' : (isLocal ? 'SEN' : 'BOT');
        var tagCol = isLeader ? '#FFE600' : (isLocal ? '#00F0FF' : '#8D95C4');
        drawText(ctx, tagText, midX, CARD_Y + 13, 8.5, tagCol, 'center', '#080914');

        // Avatar frame + avatar (strictly p.avatarId)
        ctx.fillStyle = '#0A0C1A';
        ctx.fillRect(Math.round(midX - 15), CARD_Y + 23, 30, 30);
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(midX - 15), CARD_Y + 23, 30, 30);
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, a.avatarId, Math.round(midX - 13), CARD_Y + 25, 26);
        }

        // Truncated name (strictly p.name.slice(0, 7))
        drawText(ctx, String(a.name || '').slice(0, 7), midX, CARD_Y + 64, 9.5, '#F4F6FF', 'center', '#080914');

        // Score
        drawText(ctx, String(Math.round(a.score)), midX, CARD_Y + 83, 15, a.score < 0 ? '#FF5C8A' : '#FFE600', 'center', '#080914');

        // Bottom live status (streak / stunned / crystals)
        var footText = a.stunTimer > 0
          ? 'SARSILDI!'
          : (a.streak >= 2 ? ('SER\u0130 x' + a.streak) : ('\u25c6 ' + a.crystalsGot));
        var footCol = a.stunTimer > 0
          ? '#FF3366'
          : (a.streak >= 2 ? '#00FF9D' : '#B366FF');
        drawText(ctx, footText, midX, CARD_Y + 100, 8.5, footCol, 'center', '#080914');
      }
    }

    // =========================================================================
    // LIFECYCLE & INPUT HOOKS
    // =========================================================================

    function update(dt, timeLeft) {
      if (destroyed) return;
      var stepDt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
      animTime += stepDt;

      if (typeof timeLeft === 'number' && !isNaN(timeLeft)) {
        currentTimeLeft = Math.max(0, timeLeft);
      }

      if (pingBtnFlash > 0) pingBtnFlash = Math.max(0, pingBtnFlash - stepDt);
      if (statusFlashTimer > 0) statusFlashTimer = Math.max(0, statusFlashTimer - stepDt);

      // Update cave motes & particles even before start
      for (var m = 0; m < caveMotes.length; m++) {
        var mt = caveMotes[m];
        mt.x += mt.vx * stepDt;
        mt.y += mt.vy * stepDt;
        if (mt.x < MAZE_X + 6 || mt.x > MAZE_X + MAZE_W - 6) mt.vx *= -1;
        if (mt.y < MAZE_Y + 6 || mt.y > MAZE_Y + MAZE_H - 6) mt.vy *= -1;
        if (mt.lit > 0) mt.lit = Math.max(0, mt.lit - stepDt * 1.1);
      }

      for (var pi = particles.length - 1; pi >= 0; pi--) {
        var pt = particles[pi];
        pt.x += pt.vx * stepDt;
        pt.y += pt.vy * stepDt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= stepDt;
        if (pt.life <= 0) particles.splice(pi, 1);
      }

      for (var fi = footRipples.length - 1; fi >= 0; fi--) {
        var fr = footRipples[fi];
        fr.life -= stepDt;
        fr.r += 32 * stepDt;
        if (fr.life <= 0) footRipples.splice(fi, 1);
      }

      for (var ci = captureFlashes.length - 1; ci >= 0; ci--) {
        var cf = captureFlashes[ci];
        cf.life -= stepDt;
        cf.r += (cf.maxR - cf.r) * Math.min(1, stepDt * 9);
        if (cf.life <= 0) captureFlashes.splice(ci, 1);
      }

      updateSonarRings(stepDt);
      decayIllumination(stepDt);

      if (!started) return;

      // Final 5s urgency tick SFX
      var secCeil = Math.ceil(currentTimeLeft);
      if (secCeil <= 5 && secCeil > 0 && secCeil < lastTickSecond) {
        lastTickSecond = secCeil;
        if (api && api.sfx && typeof api.sfx.tick === 'function') {
          api.sfx.tick();
        }
      }

      // Cooldowns & timers on all actors
      for (var i = 0; i < actors.length; i++) {
        var a = actors[i];
        if (a.sonarCd > 0) a.sonarCd = Math.max(0, a.sonarCd - stepDt);
        if (a.stunTimer > 0) a.stunTimer = Math.max(0, a.stunTimer - stepDt);
        if (a.trapInvuln > 0) a.trapInvuln = Math.max(0, a.trapInvuln - stepDt);
        if (a.revealGlow > 0) a.revealGlow = Math.max(0, a.revealGlow - stepDt);
        if (a.pingFlash > 0) a.pingFlash = Math.max(0, a.pingFlash - stepDt);
      }

      if (isHost) {
        // Host simulates local player, remote players, and bots
        for (var j = 0; j < actors.length; j++) {
          var act = actors[j];
          if (act.isBot) {
            updateBotActor(act, stepDt);
          } else if (act.id === localId) {
            if (act.stunTimer <= 0) {
              var dir = getLocalDesiredDir(act);
              if (dir.active) {
                var mv = moveActorWithCollision(act, dir.dx * PLAYER_SPEED * stepDt, dir.dy * PLAYER_SPEED * stepDt, stepDt);
                if (act.moveTarget && mv.bumped && mv.movedDist < 0.25) {
                  act.moveTargetStuck += stepDt;
                  if (act.moveTargetStuck > 0.24) {
                    act.moveTarget = null;
                    act.moveTargetStuck = 0;
                  }
                } else {
                  act.moveTargetStuck = 0;
                }
              }
            }
          } else {
            // Remote human player controlled by their last sent input
            if (act.stunTimer <= 0 && (act.remoteDirX !== 0 || act.remoteDirY !== 0)) {
              moveActorWithCollision(act, act.remoteDirX * PLAYER_SPEED * stepDt, act.remoteDirY * PLAYER_SPEED * stepDt, stepDt);
            }
          }
        }

        handleCrystalAndTrapChecks(stepDt);

        netSyncAccum += stepDt;
        if (netSyncAccum >= 0.075) {
          netSyncAccum = 0;
          broadcastHostState(false);
        }
      } else {
        // Non-host client: send local steering to host + smooth interpolation
        var loc = actorById[localId];
        if (loc) {
          var cdir = getLocalDesiredDir(loc);
          var sdx = cdir.active ? Math.round(cdir.dx * 100) / 100 : 0;
          var sdy = cdir.active ? Math.round(cdir.dy * 100) / 100 : 0;
          clientSendAccum += stepDt;
          if (clientSendAccum >= 0.065 || Math.abs(sdx - lastSentDirX) > 0.15 || Math.abs(sdy - lastSentDirY) > 0.15) {
            clientSendAccum = 0;
            lastSentDirX = sdx;
            lastSentDirY = sdy;
            if (api && typeof api.sendAction === 'function') {
              api.sendAction({ type: 'dir', dx: sdx, dy: sdy });
            }
          }
          // Light local prediction
          if (loc.stunTimer <= 0 && cdir.active) {
            moveActorWithCollision(loc, cdir.dx * PLAYER_SPEED * stepDt, cdir.dy * PLAYER_SPEED * stepDt, stepDt);
          }
        }

        // Smoothly pull actors toward authoritative host coordinates
        for (var k = 0; k < actors.length; k++) {
          var ra = actors[k];
          var pull = (ra.id === localId) ? Math.min(1, stepDt * 10) : Math.min(1, stepDt * 14);
          ra.x += (ra.targetX - ra.x) * pull;
          ra.y += (ra.targetY - ra.y) * pull;
        }
      }
    }

    function start() {
      started = true;
      currentTimeLeft = duration;
      lastTickSecond = 6;
      if (api && api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }
      // Give local player an automatic opening sonar pulse so they immediately understand the cave!
      var loc = actorById[localId];
      if (loc) {
        triggerSonarPing(loc, 0);
        // Reset cooldown right after intro pulse so player can immediately ping whenever they want
        loc.sonarCd = 0.55;
      }
      if (isHost) {
        broadcastHostState(true);
      }
    }

    function isInsidePingButton(x, y) {
      return x >= PING_BTN_X - 6 && x <= PING_BTN_X + PING_BTN_W + 6 &&
             y >= PING_BTN_Y - 4 && y <= PING_BTN_Y + PING_BTN_H + 6;
    }

    function isInsideMazeArea(x, y) {
      return x >= FRAME_X - 8 && x <= FRAME_X + FRAME_W + 8 &&
             y >= FRAME_Y - 8 && y <= FRAME_Y + FRAME_H + 8;
    }

    function requestLocalPing() {
      if (!started || destroyed) return;
      var loc = actorById[localId];
      if (!loc || loc.sonarCd > 0.02) return;
      if (isHost) {
        triggerSonarPing(loc, 0);
        broadcastHostState(false);
      } else {
        triggerSonarPing(loc, 0);
        if (api && typeof api.sendAction === 'function') {
          api.sendAction({ type: 'ping' });
        }
      }
    }

    function onPointerDown(x, y) {
      if (destroyed) return;
      if (isInsidePingButton(x, y)) {
        pingBtnPressed = true;
        requestLocalPing();
        return;
      }
      if (!started) return;
      if (isInsideMazeArea(x, y)) {
        pointerDown = true;
        pointerDragDist = 0;
        pointerStartX = clamp(x, MAZE_X + 8, MAZE_X + MAZE_W - 8);
        pointerStartY = clamp(y, MAZE_Y + 8, MAZE_Y + MAZE_H - 8);
        pointerCurX = pointerStartX;
        pointerCurY = pointerStartY;
        var loc = actorById[localId];
        if (loc) {
          loc.moveTarget = { x: pointerCurX, y: pointerCurY };
          loc.moveTargetStuck = 0;
        }
      }
    }

    function onPointerMove(x, y) {
      if (destroyed || !pointerDown) return;
      var nx = clamp(x, MAZE_X + 8, MAZE_X + MAZE_W - 8);
      var ny = clamp(y, MAZE_Y + 8, MAZE_Y + MAZE_H - 8);
      pointerDragDist += hypot(nx - pointerCurX, ny - pointerCurY);
      pointerCurX = nx;
      pointerCurY = ny;
      var loc = actorById[localId];
      if (loc) {
        loc.moveTarget = { x: pointerCurX, y: pointerCurY };
        loc.moveTargetStuck = 0;
      }
    }

    function onPointerUp() {
      pingBtnPressed = false;
      if (!pointerDown) return;
      pointerDown = false;
      var loc = actorById[localId];
      if (loc && pointerDragDist > 18) {
        // After an active drag, stop cleanly where finger lifted instead of drifting back
        loc.moveTarget = null;
      }
    }

    function onKeyDown(key) {
      if (destroyed) return;
      var k = String(key || '').toLowerCase();
      if (k === 'arrowup' || k === 'w') keys.up = true;
      else if (k === 'arrowdown' || k === 's') keys.down = true;
      else if (k === 'arrowleft' || k === 'a') keys.left = true;
      else if (k === 'arrowright' || k === 'd') keys.right = true;
      else if (k === ' ' || k === 'spacebar' || k === 'space' || k === 'enter' || k === 'e') {
        pingBtnPressed = true;
        requestLocalPing();
      }
    }

    function onKeyUp(key) {
      var k = String(key || '').toLowerCase();
      if (k === 'arrowup' || k === 'w') keys.up = false;
      else if (k === 'arrowdown' || k === 's') keys.down = false;
      else if (k === 'arrowleft' || k === 'a') keys.left = false;
      else if (k === 'arrowright' || k === 'd') keys.right = false;
      else if (k === ' ' || k === 'spacebar' || k === 'space' || k === 'enter' || k === 'e') {
        pingBtnPressed = false;
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !started || !action) return;
      var act = actorById[playerId];
      if (!act || act.isBot) return;
      if (action.type === 'ping') {
        triggerSonarPing(act, 0);
        broadcastHostState(false);
      } else if (action.type === 'dir') {
        var dx = Number(action.dx) || 0;
        var dy = Number(action.dy) || 0;
        var len = hypot(dx, dy);
        if (len > 1.05) {
          dx /= len;
          dy /= len;
        }
        act.remoteDirX = dx;
        act.remoteDirY = dy;
      }
    }

    function onPrivateData() {
      // No private hidden roles needed for this reflex echolocation game
    }

    function onPublicData(payload) {
      if (isHost || !payload) return;

      if (payload.maze) {
        decodeWalls(payload.maze);
      }

      if (typeof payload.w === 'number' && payload.w !== waveNumber) {
        waveNumber = payload.w;
        crystal.glow = 0;
      }

      if (payload.c) {
        if (crystal.c !== payload.c.c || crystal.r !== payload.c.r) {
          crystal.c = payload.c.c;
          crystal.r = payload.c.r;
          crystal.x = cellCenterX(crystal.c);
          crystal.y = cellCenterY(crystal.r);
          crystal.glow = 0;
        }
      }

      if (Array.isArray(payload.t)) {
        for (var ti = 0; ti < payload.t.length; ti++) {
          var st = payload.t[ti];
          var existing = traps[ti];
          if (!existing) {
            traps.push({
              id: st.id,
              c: st.c,
              r: st.r,
              x: cellCenterX(st.c),
              y: cellCenterY(st.r),
              active: Boolean(st.a),
              respawnTimer: 0,
              glow: 0,
              glowPeak: ILLUM_DURATION,
              glowType: 1
            });
          } else {
            if (existing.c !== st.c || existing.r !== st.r) {
              existing.c = st.c;
              existing.r = st.r;
              existing.x = cellCenterX(st.c);
              existing.y = cellCenterY(st.r);
              existing.glow = 0;
            }
            existing.active = Boolean(st.a);
          }
        }
        traps.length = payload.t.length;
      }

      if (Array.isArray(payload.p)) {
        for (var i = 0; i < payload.p.length; i++) {
          var sp = payload.p[i];
          var act = actorById[sp.id];
          if (!act) continue;
          act.targetX = sp.x;
          act.targetY = sp.y;
          if (hypot(act.x - sp.x, act.y - sp.y) > 55) {
            act.x = sp.x;
            act.y = sp.y;
          }
          act.facingX = sp.fx || act.facingX;
          act.facingY = sp.fy || act.facingY;
          act.score = sp.sc;
          act.streak = sp.st || 0;
          act.crystalsGot = sp.cg || 0;
          act.stunTimer = sp.sn || 0;
          if (act.id !== localId) {
            act.sonarCd = sp.cd || 0;
          }
          if (api && typeof api.setScore === 'function') {
            api.setScore(act.id, sp.sc);
          }
        }
      }

      if (Array.isArray(payload.rings)) {
        for (var ri = 0; ri < payload.rings.length; ri++) {
          var nr = payload.rings[ri];
          if (!nr || seenRingIds[nr.id]) continue;
          seenRingIds[nr.id] = true;
          var owner = actorById[nr.ownerId];
          if (owner && owner.id !== localId) {
            triggerSonarPing(owner, nr.id);
          }
        }
      }
    }

    function destroy() {
      destroyed = true;
      started = false;
      pointerDown = false;
      pingBtnPressed = false;
      keys.up = false;
      keys.down = false;
      keys.left = false;
      keys.right = false;
      sonarRings = [];
      particles = [];
      footRipples = [];
      captureFlashes = [];
    }

    // Immediate initialization so render(ctx) works cleanly even BEFORE start()
    initCaveDecor();
    generateMaze();
    initActors();
    spawnWaveObjects(-1, -1, null);

    // Pre-glow a subtle preview ring around center so briefing backdrop looks rich
    sonarRings.push({
      id: 0,
      ownerId: localId,
      isLocal: true,
      x: cellCenterX(3),
      y: cellCenterY(3),
      r: 36,
      prevR: 34,
      maxR: 160,
      color: '#00F0FF',
      color2: '#B366FF'
    });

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
      onKeyUp: onKeyUp,
      destroy: destroy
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
      create: createInstance
    });
  }
})();
