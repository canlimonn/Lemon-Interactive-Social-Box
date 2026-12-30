/* Lemon Interactive - Social Box
 * Mini Game 44: Lazer Aynaları (Strateji - Optik Oda, Tur Esaslı 5 Tur)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'lazer-aynalari';
  var GAME_NUMBER = '44';
  var GAME_TITLE = 'Lazer Aynaları';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 60;
  var TOTAL_ROUNDS = 5;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = '5x5 optik ızgarada aynaları 90° döndür, lazeri kendi alıcına sektir!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Strict layout bounds inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434;

  // 5x5 Optical Chamber Grid (48x48px touch targets >= 44x44px)
  var GRID_SIZE = 5;
  var CELL_SIZE = 48;
  var GRID_W = GRID_SIZE * CELL_SIZE; // 240
  var GRID_H = GRID_SIZE * CELL_SIZE; // 240
  var GRID_X = 60;                    // 60..300 (left margin 16..58, right margin 302..344)
  var GRID_Y = 140;                   // 140..380 (top margin 104..138, bottom margin 382..418)

  // Action buttons inside playfield (y: 446..498, height 52px >= 44px)
  var BTN_RESET = { x: 20, y: 446, w: 104, h: 52 };
  var BTN_FIRE = { x: 132, y: 446, w: 208, h: 52 };

  // Bottom 4-player live scoreboard cards (y: 514..626)
  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_START_X = 10;
  var CARD_STEP_X = 86;

  // Turn-based phase timing
  var PLAN_DURATION = 15.0;
  var FAST_ADVANCE_DELAY = 0.6;
  var FIRE_DURATION = 2.8;
  var MIRROR_SNAP_END = 0.45;
  var BEAM_TRAVEL_END = 1.65;

  // Scoring contract
  var MAX_MOVES = 2;
  var PORT_HIT_SCORE = 30;
  var CRYSTAL_BONUS = 10;
  var PORT_SPAN = 3;

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];
  var EDGE_NAMES = { top: 'ÜST', right: 'SAĞ', bottom: 'ALT', left: 'SOL' };
  var EDGE_ORDER = ['top', 'right', 'bottom', 'left'];

  // Round emitter presets (strictly Left or Top edge, leaving 3 contiguous cells for that edge's port)
  var ROUND_EMITTERS = [
    { edge: 'left', index: 0, portStart: 2 },
    { edge: 'top', index: 4, portStart: 0 },
    { edge: 'left', index: 4, portStart: 0 },
    { edge: 'top', index: 0, portStart: 2 },
    { edge: 'left', index: 1, portStart: 2 }
  ];

  // 10x10 Pixel Bonus Crystal Sprite
  var CRYSTAL_SPRITE = [
    '....KK....',
    '...KCCK...',
    '..KCWWCK..',
    '.KCWLLWCK.',
    'KCWLWWLWCK',
    'KCWLLLLWCK',
    '.KCDDDDCK.',
    '..KCDDCK..',
    '...KCCK...',
    '....KK....'
  ];

  // 8x8 Pixel Laser Emitter Core Sprite
  var EMITTER_CORE_SPRITE = [
    '..KKKK..',
    '.KRRRRK.',
    'KRWWWWK.',
    'KRWYYWRK',
    'KRWYYWRK',
    'KRWWWWRK',
    '.KRRRRK.',
    '..KKKK..'
  ];

  // Helper wrappers referencing window.LemonBox with safe fallbacks
  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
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
    var a = (seed >>> 0) || 44442026;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawPixelSprite(ctx, rows, palette, cx, cy, pixelSize) {
    var h = rows.length;
    var w = rows[0].length;
    var sx = Math.round(cx - (w * pixelSize) / 2);
    var sy = Math.round(cy - (h * pixelSize) / 2);
    for (var r = 0; r < h; r++) {
      var row = rows[r];
      for (var c = 0; c < w; c++) {
        var ch = row[c];
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(sx + c * pixelSize, sy + r * pixelSize, pixelSize, pixelSize);
      }
    }
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function cellCenter(r, c) {
    return {
      x: GRID_X + c * CELL_SIZE + CELL_SIZE * 0.5,
      y: GRID_Y + r * CELL_SIZE + CELL_SIZE * 0.5
    };
  }

  function toggleDir(dir) {
    return dir === '/' ? '\\' : '/';
  }

  function cellKey(r, c) {
    return r * GRID_SIZE + c;
  }

  function keyToRC(k) {
    return { r: Math.floor(k / GRID_SIZE), c: k % GRID_SIZE };
  }

  // Exact optical raycast engine on 5x5 grid
  // flipParityMap: optional object { cellKey: oddBool } or array of toggled keys
  function traceLaser(board, toggledKeys) {
    var parity = {};
    if (Array.isArray(toggledKeys)) {
      for (var i = 0; i < toggledKeys.length; i++) {
        var tk = toggledKeys[i];
        parity[tk] = !parity[tk];
      }
    } else if (toggledKeys && typeof toggledKeys === 'object') {
      var keys = Object.keys(toggledKeys);
      for (var j = 0; j < keys.length; j++) {
        if (toggledKeys[keys[j]]) parity[keys[j]] = true;
      }
    }

    var em = board.emitter;
    var r, c, dr, dc, startPt;
    if (em.edge === 'left') {
      r = em.index;
      c = 0;
      dr = 0;
      dc = 1;
      startPt = { x: GRID_X - 8, y: GRID_Y + em.index * CELL_SIZE + CELL_SIZE * 0.5 };
    } else {
      r = 0;
      c = em.index;
      dr = 1;
      dc = 0;
      startPt = { x: GRID_X + em.index * CELL_SIZE + CELL_SIZE * 0.5, y: GRID_Y - 8 };
    }

    var points = [startPt];
    var bounces = [];
    var crystals = [];
    var crystalSeen = {};
    var visited = {};
    var exitEdge = null;
    var exitIndex = -1;
    var looped = false;
    var blocked = false;

    for (var step = 0; step < 36; step++) {
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
        if (r < 0) {
          exitEdge = 'top';
          exitIndex = c;
          points.push({ x: GRID_X + c * CELL_SIZE + CELL_SIZE * 0.5, y: GRID_Y - 8 });
        } else if (r >= GRID_SIZE) {
          exitEdge = 'bottom';
          exitIndex = c;
          points.push({ x: GRID_X + c * CELL_SIZE + CELL_SIZE * 0.5, y: GRID_Y + GRID_H + 8 });
        } else if (c < 0) {
          exitEdge = 'left';
          exitIndex = r;
          points.push({ x: GRID_X - 8, y: GRID_Y + r * CELL_SIZE + CELL_SIZE * 0.5 });
        } else {
          exitEdge = 'right';
          exitIndex = r;
          points.push({ x: GRID_X + GRID_W + 8, y: GRID_Y + r * CELL_SIZE + CELL_SIZE * 0.5 });
        }
        break;
      }

      var stateKey = r + ',' + c + ',' + dr + ',' + dc;
      if (visited[stateKey]) {
        looped = true;
        break;
      }
      visited[stateKey] = true;

      var ctr = cellCenter(r, c);
      var k = cellKey(r, c);
      var cell = board.cells[k];

      if (cell && cell.type === 'block') {
        // Stop on the front edge of the blocker
        points.push({
          x: ctr.x - dc * (CELL_SIZE * 0.32),
          y: ctr.y - dr * (CELL_SIZE * 0.32)
        });
        blocked = true;
        break;
      }

      points.push(ctr);

      if (cell && cell.type === 'crystal') {
        if (!crystalSeen[k]) {
          crystalSeen[k] = true;
          crystals.push({ key: k, r: r, c: c, x: ctr.x, y: ctr.y, pointIdx: points.length - 1 });
        }
      } else if (cell && cell.type === 'mirror') {
        var effDir = parity[k] ? toggleDir(cell.dir) : cell.dir;
        var ndr, ndc;
        if (effDir === '/') {
          ndr = -dc;
          ndc = -dr;
        } else {
          ndr = dc;
          ndc = dr;
        }
        dr = ndr;
        dc = ndc;
        bounces.push({ key: k, r: r, c: c, x: ctr.x, y: ctr.y, pointIdx: points.length - 1 });
      }

      r += dr;
      c += dc;
    }

    // Check if exit matches any player's receiver port (and not the emitter itself)
    var hitPort = null;
    if (exitEdge && !(exitEdge === em.edge && exitIndex === em.index)) {
      for (var p = 0; p < board.ports.length; p++) {
        var port = board.ports[p];
        if (port.edge === exitEdge && exitIndex >= port.startIdx && exitIndex < port.startIdx + port.span) {
          hitPort = port;
          break;
        }
      }
    }

    // Compute cumulative segment distances for smooth animated beam tracing
    var cumDist = [0];
    var totalLen = 0;
    for (var s = 1; s < points.length; s++) {
      var dx = points[s].x - points[s - 1].x;
      var dy = points[s].y - points[s - 1].y;
      totalLen += Math.sqrt(dx * dx + dy * dy);
      cumDist.push(totalLen);
    }

    return {
      points: points,
      cumDist: cumDist,
      totalLen: Math.max(1, totalLen),
      bounces: bounces,
      crystals: crystals,
      exitEdge: exitEdge,
      exitIndex: exitIndex,
      hitPort: hitPort,
      hitPlayerId: hitPort ? hitPort.playerId : null,
      hitPlayerIndex: hitPort ? hitPort.playerIndex : -1,
      looped: looped,
      blocked: blocked
    };
  }

  function createGame(api) {
    var rng = (api && typeof api.rng === 'function') ? api.rng : createSeededRng((api && api.seed) || 442026);
    var isHost = !api || api.isHost !== false;
    var rawPlayers = (api && Array.isArray(api.players) && api.players.length) ? api.players : [];

    // Normalize 1..4 players (always ensure clean player objects)
    var players = [];
    for (var i = 0; i < rawPlayers.length && i < 4; i++) {
      var rp = rawPlayers[i];
      players.push({
        id: rp.id || ('p' + i),
        index: i,
        name: String(rp.name || ('P' + (i + 1))),
        avatarId: typeof rp.avatarId === 'number' ? rp.avatarId : (i % 8),
        color: rp.color || SEAT_FALLBACK_COLORS[i % 4],
        isHuman: Boolean(rp.isHuman),
        isLocal: Boolean(rp.isLocal) || (api && rp.id === api.localPlayerId),
        isBot: Boolean(rp.isBot),
        difficulty: rp.difficulty || (i === 1 ? 'hard' : (i === 2 ? 'normal' : 'easy')),
        score: typeof rp.score === 'number' ? rp.score : 0,
        lastDelta: 0,
        hits: 0
      });
    }

    // Fallback dummy roster if rendered in isolation before api provides players
    if (players.length === 0) {
      for (var fb = 0; fb < 4; fb++) {
        players.push({
          id: 'p' + fb,
          index: fb,
          name: fb === 0 ? 'Sen' : ('Bot' + fb),
          avatarId: fb,
          color: SEAT_FALLBACK_COLORS[fb],
          isHuman: fb === 0,
          isLocal: fb === 0,
          isBot: fb > 0,
          difficulty: fb === 1 ? 'hard' : (fb === 2 ? 'normal' : 'easy'),
          score: 0,
          lastDelta: 0,
          hits: 0
        });
      }
    }

    function getLocalPlayer() {
      for (var idx = 0; idx < players.length; idx++) {
        if (players[idx].isLocal) return players[idx];
      }
      return players[0];
    }

    function findPlayer(pid) {
      for (var idx = 0; idx < players.length; idx++) {
        if (players[idx].id === pid) return players[idx];
      }
      return null;
    }

    function playSfx(name) {
      if (api && api.sfx && typeof api.sfx[name] === 'function') {
        api.sfx[name]();
      }
    }

    function spawnBurst(x, y, color, count) {
      if (api && typeof api.burst === 'function') {
        api.burst(x, y, color, count || 12);
      }
      for (var k = 0; k < Math.min(10, count || 8); k++) {
        var ang = rng() * Math.PI * 2;
        var spd = 28 + rng() * 90;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: color,
          size: rng() < 0.5 ? 3 : 4,
          life: 0.35 + rng() * 0.35,
          maxLife: 0.7
        });
      }
    }

    function spawnPopup(x, y, text, color) {
      if (api && typeof api.popup === 'function') {
        api.popup(x, y, text, color);
      }
      floatingTexts.push({
        x: x,
        y: y,
        text: String(text),
        color: color || '#FFE600',
        life: 1.15,
        maxLife: 1.15
      });
    }

    function triggerShake(amount) {
      if (api && typeof api.shake === 'function') {
        api.shake(amount);
      }
    }

    // Visual effects pools
    var particles = [];
    var floatingTexts = [];

    // Game State
    var state = {
      started: false,
      ended: false,
      round: 0,           // 0..TOTAL_ROUNDS-1
      phase: 'plan',      // 'plan' | 'fire'
      phaseTimer: PLAN_DURATION,
      fireElapsed: 0,
      allLockedFast: false,
      animTime: 0,
      lastTickSec: -1,

      board: null,        // { emitter, ports, cells }
      plannedFlips: [],   // Local player's selected mirror keys (max 2)
      localLocked: false,
      previewTrace: null,

      // Host authoritative round maps
      submittedFlips: {}, // { playerId: [cellKey, ...] }
      lockedMap: {},      // { playerId: true }
      botSchedule: {},    // { playerId: { delay, flips, done } }

      // Phase 2 firing resolution
      fireResult: null,   // { flipOwners: {cellKey: [playerId,...]}, appliedParity: {cellKey: bool}, trace, winnerId, gained, crystalCount }
      impactTriggered: false,
      triggeredBounces: {},
      triggeredCrystals: {},

      // Interaction helpers
      hoverCell: -1,
      cursorCell: 12,
      bannerFlash: 0,
      maxMovesFlash: 0
    };

    // =========================================================================
    // OPTICAL BOARD GENERATOR (Guarantees all 4 players have <=2 move solutions)
    // =========================================================================
    function buildPortsForRound(roundIdx, emPreset) {
      var ports = [];
      for (var p = 0; p < players.length; p++) {
        // Rotate edge assignment each round so every player plays every edge
        var edge = EDGE_ORDER[(p + roundIdx) % 4];
        var startIdx = 1; // default center 3 slots: [1, 2, 3]
        if (edge === emPreset.edge) {
          startIdx = emPreset.portStart;
        }
        ports.push({
          playerIndex: p,
          playerId: players[p].id,
          color: players[p].color,
          edge: edge,
          startIdx: startIdx,
          span: PORT_SPAN
        });
      }
      return ports;
    }

    function listMirrorKeys(board) {
      var list = [];
      for (var k = 0; k < GRID_SIZE * GRID_SIZE; k++) {
        if (board.cells[k] && board.cells[k].type === 'mirror') {
          list.push(k);
        }
      }
      return list;
    }

    function evaluateBoardQuality(board) {
      var initial = traceLaser(board, []);
      var mirrors = listMirrorKeys(board);
      var reachable = {};
      var reachableCount = 0;
      var oneMoveReachable = {};

      // Check 1-move solutions
      for (var i = 0; i < mirrors.length; i++) {
        var tr1 = traceLaser(board, [mirrors[i]]);
        if (tr1.hitPlayerId) {
          if (!reachable[tr1.hitPlayerId]) {
            reachable[tr1.hitPlayerId] = true;
            reachableCount++;
          }
          oneMoveReachable[tr1.hitPlayerId] = true;
        }
      }

      // Check 2-move solutions
      for (var a = 0; a < mirrors.length; a++) {
        for (var b = a + 1; b < mirrors.length; b++) {
          var tr2 = traceLaser(board, [mirrors[a], mirrors[b]]);
          if (tr2.hitPlayerId && !reachable[tr2.hitPlayerId]) {
            reachable[tr2.hitPlayerId] = true;
            reachableCount++;
          }
        }
      }

      var oneMoveCount = Object.keys(oneMoveReachable).length;
      var score = reachableCount * 100 + oneMoveCount * 18;
      // Prefer initial beam having >= 2 bounces and not starting on a trivial 0-bounce exit
      if (initial.bounces.length >= 2) score += 25;
      if (initial.bounces.length === 0) score -= 80;
      // Slight preference for initial beam NOT already hitting a player port for free
      if (!initial.hitPlayerId) score += 20;
      return {
        score: score,
        reachableCount: reachableCount,
        oneMoveCount: oneMoveCount
      };
    }

    function generateCandidateBoard(roundIdx) {
      var emPreset = ROUND_EMITTERS[roundIdx % ROUND_EMITTERS.length];
      var emitter = { edge: emPreset.edge, index: emPreset.index };
      var ports = buildPortsForRound(roundIdx, emPreset);

      var cells = [];
      for (var k = 0; k < GRID_SIZE * GRID_SIZE; k++) {
        cells.push({ type: 'empty', dir: '/' });
      }

      // Always place a mirror in the emitter's first entry lane (col 0..2 or row 0..2) so the beam bends into the board
      var firstLaneMirrorIdx = 1 + Math.floor(rng() * 3); // 1, 2, or 3
      var entryMirrorKey;
      if (emitter.edge === 'left') {
        entryMirrorKey = cellKey(emitter.index, firstLaneMirrorIdx);
      } else {
        entryMirrorKey = cellKey(firstLaneMirrorIdx, emitter.index);
      }
      cells[entryMirrorKey] = { type: 'mirror', dir: rng() < 0.5 ? '/' : '\\' };

      // Build shuffled list of remaining 24 cell indices
      var avail = [];
      for (var idx = 0; idx < GRID_SIZE * GRID_SIZE; idx++) {
        if (idx !== entryMirrorKey) avail.push(idx);
      }
      for (var s = avail.length - 1; s > 0; s--) {
        var j = Math.floor(rng() * (s + 1));
        var tmp = avail[s];
        avail[s] = avail[j];
        avail[j] = tmp;
      }

      // Place 10..11 additional mirrors (11..12 total)
      var extraMirrors = 10 + (roundIdx >= 2 ? 1 : 0);
      var ptr = 0;
      for (var m = 0; m < extraMirrors && ptr < avail.length; m++, ptr++) {
        cells[avail[ptr]] = {
          type: 'mirror',
          dir: rng() < 0.5 ? '/' : '\\'
        };
      }

      // Place 4 bonus crystals (+10 each)
      var crystalTarget = 4;
      for (var cr = 0; cr < crystalTarget && ptr < avail.length; cr++, ptr++) {
        cells[avail[ptr]] = { type: 'crystal', dir: '/' };
      }

      // Optional 1 solid optical prism blocker in rounds 4 & 5 (never right in front of emitter)
      if (roundIdx >= 3) {
        var entryFrontKey = emitter.edge === 'left'
          ? cellKey(emitter.index, 0)
          : cellKey(0, emitter.index);
        while (ptr < avail.length) {
          var bk = avail[ptr++];
          if (bk !== entryFrontKey) {
            cells[bk] = { type: 'block', dir: '/' };
            break;
          }
        }
      }

      return {
        emitter: emitter,
        ports: ports,
        cells: cells
      };
    }

    function generateOpticalBoard(roundIdx) {
      var bestBoard = null;
      var bestQuality = -99999;

      for (var attempt = 0; attempt < 32; attempt++) {
        var cand = generateCandidateBoard(roundIdx);
        var q = evaluateBoardQuality(cand);
        if (q.score > bestQuality) {
          bestQuality = q.score;
          bestBoard = cand;
        }
        // Early exit when all players are reachable and initial beam is interesting
        if (q.reachableCount >= players.length && q.oneMoveCount >= Math.min(3, players.length) && q.score >= players.length * 100 + 80) {
          break;
        }
      }

      return bestBoard;
    }

    // =========================================================================
    // SMART BOT RAYCAST DECISION AI
    // =========================================================================
    function chooseSmartBotFlips(board, botPlayer) {
      var mirrors = listMirrorKeys(board);
      var candidates = [];

      function evalCandidate(flips) {
        var tr = traceLaser(board, flips);
        var val = 0;
        if (tr.hitPlayerId === botPlayer.id) {
          // Huge priority: beam reaches bot's own receiver port!
          val = 120 + tr.crystals.length * 32 - flips.length * 4;
        } else if (tr.hitPlayerId) {
          // Avoid helping another player (especially the score leader)
          var targetP = findPlayer(tr.hitPlayerId);
          val = -45 - (targetP ? targetP.score * 0.2 : 0) - tr.crystals.length * 8;
        } else if (tr.looped || tr.blocked) {
          val = -10;
        } else {
          // Neutral wall deflection: slightly rewards collecting crystal trajectory / blocking opponents
          val = 10 + tr.crystals.length * 6 - flips.length * 2;
        }
        return { flips: flips, val: val, hitSelf: tr.hitPlayerId === botPlayer.id, crystals: tr.crystals.length };
      }

      // 0-move option
      candidates.push(evalCandidate([]));

      // All 1-move options
      for (var i = 0; i < mirrors.length; i++) {
        candidates.push(evalCandidate([mirrors[i]]));
      }

      // All 2-move options
      for (var a = 0; a < mirrors.length; a++) {
        for (var b = a + 1; b < mirrors.length; b++) {
          candidates.push(evalCandidate([mirrors[a], mirrors[b]]));
        }
      }

      // Sort descending by strategic value
      candidates.sort(function (x, y) {
        return y.val - x.val;
      });

      var diff = botPlayer.difficulty || 'normal';
      var selfWins = [];
      for (var c = 0; c < candidates.length; c++) {
        if (candidates[c].hitSelf) selfWins.push(candidates[c]);
      }

      if (selfWins.length > 0) {
        if (diff === 'hard') {
          // Hard bot: almost always picks top self-port + max-crystal solution
          var pickHard = rng() < 0.9 ? 0 : Math.min(1, selfWins.length - 1);
          return selfWins[pickHard].flips.slice();
        }
        if (diff === 'normal') {
          // Normal bot: 80% picks top 1..2 self-port solutions, 20% top 3..4
          var idxN = rng() < 0.8 ? Math.floor(rng() * Math.min(2, selfWins.length)) : Math.floor(rng() * Math.min(5, selfWins.length));
          return selfWins[idxN].flips.slice();
        }
        // Easy bot: 58% finds a self-port solution, 42% makes a plausible 1-mirror tweak
        if (rng() < 0.58) {
          var idxE = Math.floor(rng() * Math.min(4, selfWins.length));
          return selfWins[idxE].flips.slice();
        }
        var fallbackIdx = Math.min(candidates.length - 1, 1 + Math.floor(rng() * Math.min(8, candidates.length - 1)));
        return candidates[fallbackIdx].flips.slice();
      }

      // Fallback when no self-port solution exists
      return candidates[0] ? candidates[0].flips.slice() : [];
    }

    // =========================================================================
    // MULTIPLAYER SERIALIZATION & HOST SYNC
    // =========================================================================
    function cloneBoard(board) {
      if (!board) return null;
      var cells = [];
      for (var i = 0; i < board.cells.length; i++) {
        cells.push({ type: board.cells[i].type, dir: board.cells[i].dir });
      }
      var ports = [];
      for (var j = 0; j < board.ports.length; j++) {
        var pt = board.ports[j];
        ports.push({
          playerIndex: pt.playerIndex,
          playerId: pt.playerId,
          color: pt.color,
          edge: pt.edge,
          startIdx: pt.startIdx,
          span: pt.span
        });
      }
      return {
        emitter: { edge: board.emitter.edge, index: board.emitter.index },
        ports: ports,
        cells: cells
      };
    }

    function broadcastState() {
      if (!isHost || !api || typeof api.broadcastPublic !== 'function') return;
      var payload = {
        round: state.round,
        phase: state.phase,
        phaseTimer: state.phaseTimer,
        allLockedFast: state.allLockedFast,
        board: cloneBoard(state.board),
        lockedMap: Object.assign({}, state.lockedMap),
        fireSummary: state.fireResult ? {
          flipOwners: state.fireResult.flipOwners,
          appliedParity: state.fireResult.appliedParity,
          winnerId: state.fireResult.winnerId,
          gained: state.fireResult.gained,
          crystalCount: state.fireResult.crystalCount
        } : null
      };
      api.broadcastPublic(payload);
    }

    function updatePreviewTrace() {
      if (!state.board) {
        state.previewTrace = null;
        return;
      }
      state.previewTrace = traceLaser(state.board, state.plannedFlips);
    }

    // =========================================================================
    // ROUND LIFECYCLE
    // =========================================================================
    function setupRound(roundIdx, silent) {
      state.round = roundIdx;
      state.phase = 'plan';
      state.phaseTimer = PLAN_DURATION;
      state.fireElapsed = 0;
      state.allLockedFast = false;
      state.lastTickSec = -1;
      state.plannedFlips = [];
      state.localLocked = false;
      state.submittedFlips = {};
      state.lockedMap = {};
      state.botSchedule = {};
      state.fireResult = null;
      state.impactTriggered = false;
      state.triggeredBounces = {};
      state.triggeredCrystals = {};
      state.bannerFlash = 1.0;

      for (var p = 0; p < players.length; p++) {
        players[p].lastDelta = 0;
      }

      state.board = generateOpticalBoard(roundIdx);
      updatePreviewTrace();

      // Schedule smart bot thinking times & precomputed optimal raycast flips
      if (isHost) {
        for (var b = 0; b < players.length; b++) {
          var bp = players[b];
          if (bp.isBot) {
            var delayBase = bp.difficulty === 'hard' ? 1.5 : (bp.difficulty === 'normal' ? 2.2 : 2.8);
            state.botSchedule[bp.id] = {
              delay: delayBase + rng() * 1.8,
              flips: chooseSmartBotFlips(state.board, bp),
              done: false
            };
          }
        }
      }

      if (!silent) {
        if (api && typeof api.setTurnInfo === 'function') {
          api.setTurnInfo(roundIdx + 1, TOTAL_ROUNDS);
        }
        if (api && typeof api.setTimeLeft === 'function') {
          api.setTimeLeft(Math.ceil(PLAN_DURATION));
        }
        playSfx('start');
        broadcastState();
      }
    }

    function checkAllLockedAndFastAdvance() {
      if (!isHost || state.phase !== 'plan') return;
      var lockedCount = 0;
      for (var i = 0; i < players.length; i++) {
        if (state.lockedMap[players[i].id]) lockedCount++;
      }
      if (lockedCount >= players.length && !state.allLockedFast) {
        state.allLockedFast = true;
        if (state.phaseTimer > FAST_ADVANCE_DELAY) {
          state.phaseTimer = FAST_ADVANCE_DELAY;
        }
        broadcastState();
      }
    }

    function hostRecordSubmission(playerId, flips, lockNow) {
      if (!isHost || state.phase !== 'plan') return;
      var clean = [];
      if (Array.isArray(flips)) {
        var seen = {};
        for (var i = 0; i < flips.length && clean.length < MAX_MOVES; i++) {
          var k = Number(flips[i]);
          if (k >= 0 && k < GRID_SIZE * GRID_SIZE && !seen[k] && state.board.cells[k] && state.board.cells[k].type === 'mirror') {
            seen[k] = true;
            clean.push(k);
          }
        }
      }
      state.submittedFlips[playerId] = clean;
      if (lockNow) {
        state.lockedMap[playerId] = true;
        broadcastState();
        checkAllLockedAndFastAdvance();
      }
    }

    function beginFirePhaseHost() {
      if (!isHost || state.phase !== 'plan') return;

      // Ensure local human's latest planned flips are captured even on timeout
      var lp = getLocalPlayer();
      if (lp && !state.lockedMap[lp.id]) {
        state.submittedFlips[lp.id] = state.plannedFlips.slice();
        state.lockedMap[lp.id] = true;
      }

      // Ensure all bots have submitted
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!state.lockedMap[pl.id]) {
          if (pl.isBot && state.botSchedule[pl.id]) {
            state.submittedFlips[pl.id] = state.botSchedule[pl.id].flips.slice();
          } else if (!state.submittedFlips[pl.id]) {
            state.submittedFlips[pl.id] = [];
          }
          state.lockedMap[pl.id] = true;
        }
      }

      // Aggregate all simultaneous mirror flips
      var flipOwners = {};
      var appliedParity = {};
      for (var p = 0; p < players.length; p++) {
        var pid = players[p].id;
        var fl = state.submittedFlips[pid] || [];
        for (var j = 0; j < fl.length; j++) {
          var k = fl[j];
          if (!flipOwners[k]) flipOwners[k] = [];
          flipOwners[k].push(pid);
          appliedParity[k] = !appliedParity[k];
        }
      }

      var finalTrace = traceLaser(state.board, appliedParity);
      var winnerId = finalTrace.hitPlayerId;
      var crystalCount = finalTrace.crystals.length;
      var gained = winnerId ? (PORT_HIT_SCORE + crystalCount * CRYSTAL_BONUS) : 0;

      state.phase = 'fire';
      state.phaseTimer = FIRE_DURATION;
      state.fireElapsed = 0;
      state.impactTriggered = false;
      state.triggeredBounces = {};
      state.triggeredCrystals = {};
      state.bannerFlash = 1.0;
      state.fireResult = {
        flipOwners: flipOwners,
        appliedParity: appliedParity,
        trace: finalTrace,
        winnerId: winnerId,
        gained: gained,
        crystalCount: crystalCount
      };

      playSfx('tap');
      spawnMirrorFlipSparks(flipOwners);
      broadcastState();
    }

    function spawnMirrorFlipSparks(flipOwners) {
      var keys = Object.keys(flipOwners);
      for (var i = 0; i < keys.length; i++) {
        var k = Number(keys[i]);
        var rc = keyToRC(k);
        var ctr = cellCenter(rc.r, rc.c);
        var owners = flipOwners[k];
        var col = owners.length > 1 ? '#FFE600' : (findPlayer(owners[0]) ? findPlayer(owners[0]).color : '#00FF9D');
        spawnBurst(ctr.x, ctr.y, col, owners.length > 1 ? 14 : 8);
        if (owners.length > 1) {
          spawnPopup(ctr.x, ctr.y - 16, '×' + owners.length + ' ÇAKIŞMA!', '#FFE600');
        }
      }
    }

    function triggerImpactScoring() {
      if (state.impactTriggered || !state.fireResult) return;
      state.impactTriggered = true;

      var fr = state.fireResult;
      var tr = fr.trace;
      var endPt = tr.points[tr.points.length - 1] || { x: 180, y: 260 };

      if (fr.winnerId && fr.gained > 0) {
        var winner = findPlayer(fr.winnerId);
        if (winner) {
          winner.score += fr.gained;
          winner.lastDelta = fr.gained;
          winner.hits += 1;
        }
        if (isHost && api && typeof api.addScore === 'function') {
          api.addScore(fr.winnerId, fr.gained);
        }
        var winCol = winner ? winner.color : '#00FF9D';
        spawnBurst(endPt.x, endPt.y, winCol, 22);
        spawnPopup(
          clamp(endPt.x, 76, 284),
          clamp(endPt.y, 128, 396),
          (winner ? winner.name.slice(0, 7) : 'PORT') + ' +' + fr.gained + '!',
          winCol
        );
        triggerShake(winner && winner.isLocal ? 6 : 4);
        playSfx(winner && winner.isLocal ? 'win' : 'good');
      } else {
        spawnBurst(endPt.x, endPt.y, '#FF3366', 14);
        spawnPopup(
          clamp(endPt.x, 76, 284),
          clamp(endPt.y, 128, 396),
          tr.looped ? 'DÖNGÜ!' : (tr.blocked ? 'ENGEL!' : 'DUVAR +0'),
          '#FF3366'
        );
        triggerShake(3);
        playSfx('bad');
      }
    }

    // =========================================================================
    // LOCAL INPUT HANDLING
    // =========================================================================
    function syncLocalPlanToHost() {
      var lp = getLocalPlayer();
      if (!lp) return;
      if (isHost) {
        hostRecordSubmission(lp.id, state.plannedFlips, false);
      } else if (api && typeof api.sendAction === 'function') {
        api.sendAction({ type: 'PLAN', round: state.round, flips: state.plannedFlips.slice() });
      }
    }

    function toggleMirrorPlan(k) {
      if (!state.started || state.ended || state.phase !== 'plan' || state.localLocked) return;
      if (!state.board || !state.board.cells[k] || state.board.cells[k].type !== 'mirror') return;

      var existingIdx = state.plannedFlips.indexOf(k);
      var rc = keyToRC(k);
      var ctr = cellCenter(rc.r, rc.c);

      if (existingIdx >= 0) {
        state.plannedFlips.splice(existingIdx, 1);
        updatePreviewTrace();
        syncLocalPlanToHost();
        playSfx('tap');
        spawnBurst(ctr.x, ctr.y, '#9AA6D6', 6);
        return;
      }

      if (state.plannedFlips.length >= MAX_MOVES) {
        state.maxMovesFlash = 0.85;
        playSfx('bad');
        spawnPopup(ctr.x, ctr.y - 16, 'MAKS 2 AYNA!', '#FF3366');
        triggerShake(2.5);
        return;
      }

      state.plannedFlips.push(k);
      updatePreviewTrace();
      syncLocalPlanToHost();
      playSfx('tap');
      var lp = getLocalPlayer();
      spawnBurst(ctr.x, ctr.y, lp ? lp.color : '#00FF9D', 9);
    }

    function resetLocalPlan() {
      if (!state.started || state.ended || state.phase !== 'plan' || state.localLocked) return;
      if (state.plannedFlips.length === 0) return;
      state.plannedFlips = [];
      updatePreviewTrace();
      syncLocalPlanToHost();
      playSfx('tap');
    }

    function lockLocalPlan() {
      if (!state.started || state.ended || state.phase !== 'plan' || state.localLocked) return;
      var lp = getLocalPlayer();
      if (!lp) return;

      state.localLocked = true;
      state.lockedMap[lp.id] = true;
      playSfx('good');
      spawnBurst(BTN_FIRE.x + BTN_FIRE.w * 0.5, BTN_FIRE.y + BTN_FIRE.h * 0.5, '#00FF9D', 14);

      if (isHost) {
        hostRecordSubmission(lp.id, state.plannedFlips, true);
      } else if (api && typeof api.sendAction === 'function') {
        api.sendAction({ type: 'LOCK', round: state.round, flips: state.plannedFlips.slice() });
      }
    }

    function gridCellFromPoint(x, y) {
      if (x < GRID_X || x >= GRID_X + GRID_W || y < GRID_Y || y >= GRID_Y + GRID_H) {
        return -1;
      }
      var c = Math.floor((x - GRID_X) / CELL_SIZE);
      var r = Math.floor((y - GRID_Y) / CELL_SIZE);
      return cellKey(r, c);
    }

    function onPointerDown(x, y) {
      if (!state.started || state.ended) return;
      if (state.phase !== 'plan') return;

      if (pointInRect(x, y, BTN_FIRE)) {
        lockLocalPlan();
        return;
      }
      if (pointInRect(x, y, BTN_RESET)) {
        resetLocalPlan();
        return;
      }

      var k = gridCellFromPoint(x, y);
      if (k >= 0) {
        state.cursorCell = k;
        if (state.board && state.board.cells[k] && state.board.cells[k].type === 'mirror') {
          toggleMirrorPlan(k);
        } else if (state.board && state.board.cells[k] && state.board.cells[k].type === 'crystal') {
          var rc = keyToRC(k);
          var ctr = cellCenter(rc.r, rc.c);
          spawnPopup(ctr.x, ctr.y - 14, '+10 KRİSTAL', '#00F0FF');
          playSfx('tap');
        }
      }
    }

    function onPointerMove(x, y) {
      state.hoverCell = gridCellFromPoint(x, y);
    }

    function onPointerUp() {
      // No drag state to clear
    }

    function onKeyDown(key) {
      if (!state.started || state.ended || state.phase !== 'plan') return;
      var rc = keyToRC(state.cursorCell);
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        state.cursorCell = cellKey(rc.r, (rc.c + GRID_SIZE - 1) % GRID_SIZE);
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        state.cursorCell = cellKey(rc.r, (rc.c + 1) % GRID_SIZE);
      } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        state.cursorCell = cellKey((rc.r + GRID_SIZE - 1) % GRID_SIZE, rc.c);
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        state.cursorCell = cellKey((rc.r + 1) % GRID_SIZE, rc.c);
      } else if (key === ' ') {
        toggleMirrorPlan(state.cursorCell);
      } else if (key === 'Enter') {
        lockLocalPlan();
      } else if (key === 'Backspace' || key === 'r' || key === 'R') {
        resetLocalPlan();
      }
    }

    function onKeyUp() {}

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || typeof action !== 'object') return;
      if (action.round !== state.round || state.phase !== 'plan') return;
      if (action.type === 'PLAN') {
        hostRecordSubmission(playerId, action.flips, false);
      } else if (action.type === 'LOCK') {
        hostRecordSubmission(playerId, action.flips, true);
      }
    }

    function onPrivateData() {}

    function onPublicData(payload) {
      if (!payload || typeof payload !== 'object') return;
      var prevRound = state.round;
      var prevPhase = state.phase;

      if (typeof payload.round === 'number') state.round = payload.round;
      if (typeof payload.phase === 'string') state.phase = payload.phase;
      if (typeof payload.phaseTimer === 'number') state.phaseTimer = payload.phaseTimer;
      if (typeof payload.allLockedFast === 'boolean') state.allLockedFast = payload.allLockedFast;
      if (payload.board) state.board = cloneBoard(payload.board);
      if (payload.lockedMap) state.lockedMap = Object.assign({}, payload.lockedMap);

      if (state.round !== prevRound) {
        state.plannedFlips = [];
        state.localLocked = false;
        state.fireResult = null;
        state.fireElapsed = 0;
        state.impactTriggered = false;
        state.triggeredBounces = {};
        state.triggeredCrystals = {};
        state.bannerFlash = 1.0;
        for (var i = 0; i < players.length; i++) {
          players[i].lastDelta = 0;
        }
        if (api && typeof api.setTurnInfo === 'function') {
          api.setTurnInfo(state.round + 1, TOTAL_ROUNDS);
        }
        playSfx('start');
      }

      if (state.phase === 'plan') {
        updatePreviewTrace();
      } else if (state.phase === 'fire' && prevPhase !== 'fire' && payload.fireSummary) {
        var fs = payload.fireSummary;
        var tr = traceLaser(state.board, fs.appliedParity || {});
        state.fireElapsed = 0;
        state.impactTriggered = false;
        state.triggeredBounces = {};
        state.triggeredCrystals = {};
        state.bannerFlash = 1.0;
        state.fireResult = {
          flipOwners: fs.flipOwners || {},
          appliedParity: fs.appliedParity || {},
          trace: tr,
          winnerId: fs.winnerId || null,
          gained: fs.gained || 0,
          crystalCount: fs.crystalCount || 0
        };
        playSfx('tap');
        spawnMirrorFlipSparks(state.fireResult.flipOwners);
      }
    }

    // =========================================================================
    // UPDATE LOOP
    // =========================================================================
    function update(dt) {
      var step = Math.min(0.05, Math.max(0, dt || 0));
      state.animTime += step;

      if (state.bannerFlash > 0) state.bannerFlash = Math.max(0, state.bannerFlash - step * 2.2);
      if (state.maxMovesFlash > 0) state.maxMovesFlash = Math.max(0, state.maxMovesFlash - step * 1.6);

      // Update particles
      for (var p = particles.length - 1; p >= 0; p--) {
        var pt = particles[p];
        pt.x += pt.vx * step;
        pt.y += pt.vy * step;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= step;
        if (pt.life <= 0) particles.splice(p, 1);
      }

      // Update floating texts
      for (var f = floatingTexts.length - 1; f >= 0; f--) {
        var ft = floatingTexts[f];
        ft.y -= 26 * step;
        ft.life -= step;
        if (ft.life <= 0) floatingTexts.splice(f, 1);
      }

      if (!state.started || state.ended) return;

      if (state.phase === 'plan') {
        state.phaseTimer = Math.max(0, state.phaseTimer - step);

        if (api && typeof api.setTimeLeft === 'function') {
          api.setTimeLeft(Math.ceil(state.phaseTimer));
        }

        // Countdown tick SFX on final 3 seconds
        var sec = Math.ceil(state.phaseTimer);
        if (sec <= 3 && sec >= 1 && sec !== state.lastTickSec && !state.allLockedFast) {
          state.lastTickSec = sec;
          playSfx('tick');
        }

        // Host runs smart bots
        if (isHost) {
          var elapsedPlan = PLAN_DURATION - state.phaseTimer;
          for (var i = 0; i < players.length; i++) {
            var pl = players[i];
            if (!pl.isBot) continue;
            var sched = state.botSchedule[pl.id];
            if (sched && !sched.done && elapsedPlan >= sched.delay) {
              sched.done = true;
              hostRecordSubmission(pl.id, sched.flips, true);
            }
          }

          if (state.phaseTimer <= 0) {
            beginFirePhaseHost();
          }
        }
      } else if (state.phase === 'fire') {
        state.fireElapsed += step;
        state.phaseTimer = Math.max(0, FIRE_DURATION - state.fireElapsed);

        if (api && typeof api.setTimeLeft === 'function') {
          api.setTimeLeft(0);
        }

        // Progressive bounce & crystal SFX/sparks along laser travel
        if (state.fireResult && state.fireElapsed >= MIRROR_SNAP_END) {
          var travelFrac = clamp((state.fireElapsed - MIRROR_SNAP_END) / (BEAM_TRAVEL_END - MIRROR_SNAP_END), 0, 1);
          var tr = state.fireResult.trace;
          var curDist = travelFrac * tr.totalLen;

          for (var b = 0; b < tr.bounces.length; b++) {
            var bn = tr.bounces[b];
            var bDist = tr.cumDist[bn.pointIdx] || 0;
            if (curDist >= bDist && !state.triggeredBounces[b]) {
              state.triggeredBounces[b] = true;
              spawnBurst(bn.x, bn.y, '#00FF9D', 8);
              playSfx('tap');
            }
          }

          for (var c = 0; c < tr.crystals.length; c++) {
            var cr = tr.crystals[c];
            var cDist = tr.cumDist[cr.pointIdx] || 0;
            if (curDist >= cDist && !state.triggeredCrystals[c]) {
              state.triggeredCrystals[c] = true;
              spawnBurst(cr.x, cr.y, '#00F0FF', 12);
              spawnPopup(cr.x, cr.y - 16, '+10', '#00F0FF');
              playSfx('combo');
            }
          }

          if (travelFrac >= 1 && !state.impactTriggered) {
            triggerImpactScoring();
          }
        }

        // End of Phase 2 -> next round or finish
        if (state.fireElapsed >= FIRE_DURATION) {
          if (state.round + 1 < TOTAL_ROUNDS) {
            if (isHost) {
              setupRound(state.round + 1, false);
            }
          } else {
            state.ended = true;
            playSfx('win');
            if (api && typeof api.finish === 'function') {
              api.finish();
            }
          }
        }
      }
    }

    // =========================================================================
    // 32-BIT PIXEL ART RENDERER (Strictly inside x:[10..350], y:[8..630])
    // =========================================================================
    function drawBackground(ctx) {
      ctx.fillStyle = '#090C1C';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle optical breadboard blueprint grid
      ctx.fillStyle = '#111630';
      for (var gx = 12; gx < LOGICAL_W; gx += 16) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 12; gy < LOGICAL_H; gy += 16) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }
    }

    function drawTopBanner(ctx) {
      var isFire = state.phase === 'fire';
      var borderCol = isFire ? '#FF3366' : (state.allLockedFast ? '#00FF9D' : '#00F0FF');
      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#12162E', borderCol, '#050610');

      // Row 1 (y = 26, >= 16px from top edge 10)
      drawText(ctx, 'TUR ' + (state.round + 1) + '/' + TOTAL_ROUNDS, 22, 25, 11, '#FFE600', 'left', '#090C1C');

      var phaseLabel = isFire
        ? 'LAZER ATEŞLENDİ!'
        : (state.allLockedFast ? 'TÜMÜ KİLİTLİ!' : 'AYNA AYARI');
      drawText(ctx, phaseLabel, 180, 25, 11, isFire ? '#FF3366' : '#00FF9D', 'center', '#090C1C');

      var timerStr = isFire ? 'ATEŞ!' : (Math.ceil(state.phaseTimer) + 's');
      var timerCol = isFire ? '#FF3366' : (state.phaseTimer <= 3.5 ? '#FF3366' : '#F4F6FF');
      drawText(ctx, timerStr, 338, 25, 12, timerCol, 'right', '#090C1C');

      // Phase progress bar (y = 38..45)
      var barX = 20;
      var barY = 38;
      var barW = 320;
      var barH = 7;
      ctx.fillStyle = '#090C1C';
      ctx.fillRect(barX, barY, barW, barH);
      var frac = isFire
        ? clamp(1 - state.fireElapsed / FIRE_DURATION, 0, 1)
        : clamp(state.phaseTimer / PLAN_DURATION, 0, 1);
      ctx.fillStyle = isFire ? '#FF3366' : (frac < 0.25 ? '#FF9933' : '#00FF9D');
      ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * frac), barH - 2);

      // Row 2 (y = 56, >= 12px from bottom edge 68)
      var lockedCount = 0;
      for (var i = 0; i < players.length; i++) {
        if (state.lockedMap[players[i].id]) lockedCount++;
      }
      drawText(ctx, 'KİLİTLİ: ' + lockedCount + '/' + players.length, 22, 56, 8.5, '#9AA6D6', 'left', '#090C1C');

      // Local player's receiver port reminder
      var lp = getLocalPlayer();
      var myPort = null;
      if (state.board && lp) {
        for (var j = 0; j < state.board.ports.length; j++) {
          if (state.board.ports[j].playerId === lp.id) {
            myPort = state.board.ports[j];
            break;
          }
        }
      }
      if (myPort) {
        drawText(ctx, 'ALICIN: ' + EDGE_NAMES[myPort.edge] + ' KENAR', 338, 56, 8.5, myPort.color, 'right', '#090C1C');
      }
    }

    function drawPlayfieldFrame(ctx) {
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, '#10142A', '#2A335E', '#050610');

      // Corner optical screw rivets
      var rivets = [
        [18, 82], [338, 82], [18, 498], [338, 498]
      ];
      for (var r = 0; r < rivets.length; r++) {
        ctx.fillStyle = '#3E4B85';
        ctx.fillRect(rivets[r][0], rivets[r][1], 4, 4);
      }

      // Top HUD strip inside playfield (y = 90)
      var movesLeft = MAX_MOVES - state.plannedFlips.length;
      var moveCol = state.maxMovesFlash > 0 ? '#FF3366' : (movesLeft > 0 ? '#00FF9D' : '#FFE600');
      drawText(ctx, 'HAMLE: ' + movesLeft + '/' + MAX_MOVES, 22, 90, 9.5, moveCol, 'left', '#090C1C');

      // 2 pixel move pips
      for (var m = 0; m < MAX_MOVES; m++) {
        var px = 112 + m * 14;
        var py = 85;
        ctx.fillStyle = '#090C1C';
        ctx.fillRect(px, py, 10, 10);
        ctx.fillStyle = m < movesLeft ? '#00FF9D' : '#2D3559';
        ctx.fillRect(px + 2, py + 2, 6, 6);
      }

      var hintStr = state.phase === 'fire'
        ? 'TÜM HAMLELER UYGULANDI'
        : (state.localLocked ? 'DİĞERLERİ BEKLENİYOR...' : 'AYNAYA DOKUN • 90° DÖN');
      drawText(ctx, hintStr, 338, 90, 8.2, '#9AA6D6', 'right', '#090C1C');
    }

    function drawReceiverPorts(ctx) {
      if (!state.board) return;
      var lp = getLocalPlayer();
      var pulse = 0.55 + 0.45 * Math.sin(state.animTime * 5.2);

      for (var i = 0; i < state.board.ports.length; i++) {
        var pt = state.board.ports[i];
        var isMine = lp && pt.playerId === lp.id;
        var isHitPreview = state.phase === 'plan' && state.previewTrace && state.previewTrace.hitPlayerId === pt.playerId;
        var isHitFinal = state.phase === 'fire' && state.impactTriggered && state.fireResult && state.fireResult.winnerId === pt.playerId;

        var rx, ry, rw, rh, railX, railY, railW, railH;
        if (pt.edge === 'top') {
          rx = GRID_X + pt.startIdx * CELL_SIZE + 2;
          ry = 108;
          rw = pt.span * CELL_SIZE - 4;
          rh = 26;
          railX = rx + 2;
          railY = GRID_Y - 7;
          railW = rw - 4;
          railH = 6;
        } else if (pt.edge === 'bottom') {
          rx = GRID_X + pt.startIdx * CELL_SIZE + 2;
          ry = GRID_Y + GRID_H + 6;
          rw = pt.span * CELL_SIZE - 4;
          rh = 26;
          railX = rx + 2;
          railY = GRID_Y + GRID_H + 1;
          railW = rw - 4;
          railH = 6;
        } else if (pt.edge === 'left') {
          rx = 20;
          ry = GRID_Y + pt.startIdx * CELL_SIZE + 2;
          rw = 34;
          rh = pt.span * CELL_SIZE - 4;
          railX = GRID_X - 7;
          railY = ry + 2;
          railW = 6;
          railH = rh - 4;
        } else {
          // right
          rx = GRID_X + GRID_W + 6;
          ry = GRID_Y + pt.startIdx * CELL_SIZE + 2;
          rw = 34;
          rh = pt.span * CELL_SIZE - 4;
          railX = GRID_X + GRID_W + 1;
          railY = ry + 2;
          railW = 6;
          railH = rh - 4;
        }

        // Glow backing when hit or mine
        if (isHitFinal || isHitPreview || isMine) {
          ctx.save();
          ctx.globalAlpha = isHitFinal ? 0.55 : (isHitPreview ? 0.35 : 0.16 * pulse);
          ctx.fillStyle = pt.color;
          ctx.fillRect(rx - 3, ry - 3, rw + 6, rh + 6);
          ctx.restore();
        }

        // Port housing
        var borderCol = (isHitFinal || isMine) ? '#FFFFFF' : pt.color;
        drawBox(ctx, rx, ry, rw, rh, '#161B38', borderCol, null);

        // Glowing optical collector lens rail touching the grid edge
        ctx.fillStyle = '#090C1C';
        ctx.fillRect(railX - 1, railY - 1, railW + 2, railH + 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(railX, railY, railW, railH);
        if (isHitFinal || isHitPreview) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(railX + 1, railY + 1, Math.max(1, railW - 2), Math.max(1, railH - 2));
        }

        // Port label / player tag
        var pl = findPlayer(pt.playerId);
        var shortTag = isMine ? '★SEN' : (pl ? pl.name.slice(0, 4) : ('P' + (pt.playerIndex + 1)));
        var cx = rx + rw * 0.5;
        var cy = ry + rh * 0.5;

        if (pt.edge === 'top' || pt.edge === 'bottom') {
          drawText(ctx, shortTag, cx, cy, 9, isMine ? '#FFE600' : pt.color, 'center', '#090C1C');
        } else {
          // Vertical port: compact stacked badge + color crystal dot
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(cx - 8), Math.round(cy - 18), 16, 4);
          drawText(ctx, isMine ? 'SEN' : ('P' + (pt.playerIndex + 1)), cx, cy, 9, isMine ? '#FFE600' : pt.color, 'center', '#090C1C');
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(cx - 8), Math.round(cy + 14), 16, 4);
        }
      }
    }

    function drawEmitter(ctx) {
      if (!state.board) return;
      var em = state.board.emitter;
      var pulse = 0.5 + 0.5 * Math.sin(state.animTime * 8.0);
      var ex, ey, ew, eh, nozzleX, nozzleY, nozzleW, nozzleH;

      if (em.edge === 'left') {
        ex = 18;
        ey = GRID_Y + em.index * CELL_SIZE + 8;
        ew = 36;
        eh = 32;
        nozzleX = GRID_X - 8;
        nozzleY = GRID_Y + em.index * CELL_SIZE + 17;
        nozzleW = 8;
        nozzleH = 14;
      } else {
        ex = GRID_X + em.index * CELL_SIZE + 8;
        ey = 104;
        ew = 32;
        eh = 30;
        nozzleX = GRID_X + em.index * CELL_SIZE + 17;
        nozzleY = GRID_Y - 8;
        nozzleW = 14;
        nozzleH = 8;
      }

      // Metallic Laser Cannon Chassis
      drawBox(ctx, ex, ey, ew, eh, '#262C4F', '#FF3366', '#070814');

      // Warning hazard stripes
      ctx.fillStyle = '#FFE600';
      if (em.edge === 'left') {
        ctx.fillRect(ex + 4, ey + 4, 4, 6);
        ctx.fillRect(ex + 4, ey + eh - 10, 4, 6);
      } else {
        ctx.fillRect(ex + 4, ey + 4, 6, 4);
        ctx.fillRect(ex + ew - 10, ey + 4, 6, 4);
      }

      // Pulsing Pixel Laser Core
      var corePal = {
        K: '#090C1C',
        R: '#FF3366',
        W: '#FFFFFF',
        Y: pulse > 0.5 ? '#FFE600' : '#00FF9D'
      };
      drawPixelSprite(ctx, EMITTER_CORE_SPRITE, corePal, ex + ew * 0.5, ey + eh * 0.5, 2);

      // Barrel Nozzle
      ctx.fillStyle = '#090C1C';
      ctx.fillRect(nozzleX, nozzleY, nozzleW, nozzleH);
      ctx.fillStyle = state.phase === 'fire' ? '#FFFFFF' : '#FF3366';
      ctx.fillRect(nozzleX + 2, nozzleY + 2, Math.max(2, nozzleW - 4), Math.max(2, nozzleH - 4));
    }

    function drawOpticalGrid(ctx) {
      if (!state.board) return;

      // Outer chamber bezel
      drawBox(ctx, GRID_X - 4, GRID_Y - 4, GRID_W + 8, GRID_H + 8, '#0B0F22', '#3F4C8A', '#050610');

      var lp = getLocalPlayer();
      var fireResult = state.fireResult;
      var snapProgress = state.phase === 'fire' ? clamp(state.fireElapsed / MIRROR_SNAP_END, 0, 1) : 0;

      for (var r = 0; r < GRID_SIZE; r++) {
        for (var c = 0; c < GRID_SIZE; c++) {
          var k = cellKey(r, c);
          var cell = state.board.cells[k];
          var cx = GRID_X + c * CELL_SIZE;
          var cy = GRID_Y + r * CELL_SIZE;
          var centerX = cx + CELL_SIZE * 0.5;
          var centerY = cy + CELL_SIZE * 0.5;

          // Checkerboard dark optical tiles
          var isAlt = (r + c) % 2 === 0;
          ctx.fillStyle = isAlt ? '#121733' : '#0F132B';
          ctx.fillRect(cx, cy, CELL_SIZE, CELL_SIZE);

          // Crisp pixel tile grid lines
          ctx.strokeStyle = '#1E254C';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);

          // Center optical calibration crosshair dot
          ctx.fillStyle = '#252E5C';
          ctx.fillRect(Math.round(centerX - 1), Math.round(centerY - 1), 2, 2);

          if (!cell) continue;

          if (cell.type === 'block') {
            // Solid obsidian optical blocker
            drawBox(ctx, cx + 6, cy + 6, CELL_SIZE - 12, CELL_SIZE - 12, '#222845', '#5C69A8', '#070914');
            ctx.fillStyle = '#3B4575';
            ctx.fillRect(cx + 12, cy + 12, CELL_SIZE - 24, 4);
            ctx.fillStyle = '#FF3366';
            ctx.fillRect(Math.round(centerX - 3), Math.round(centerY - 3), 6, 6);
          } else if (cell.type === 'crystal') {
            // Bonus Prism Crystal (+10)
            var bob = Math.round(Math.sin(state.animTime * 4.5 + k) * 1.5);
            var litCrystal = false;
            if (state.phase === 'plan' && state.previewTrace) {
              for (var pc = 0; pc < state.previewTrace.crystals.length; pc++) {
                if (state.previewTrace.crystals[pc].key === k) { litCrystal = true; break; }
              }
            } else if (state.phase === 'fire' && fireResult) {
              for (var fc = 0; fc < fireResult.trace.crystals.length; fc++) {
                if (fireResult.trace.crystals[fc].key === k && state.triggeredCrystals[fc]) { litCrystal = true; break; }
              }
            }

            if (litCrystal) {
              ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
              ctx.fillRect(cx + 6, cy + 6, CELL_SIZE - 12, CELL_SIZE - 12);
            }

            var crysPal = {
              K: '#090C1C',
              C: litCrystal ? '#00FF9D' : '#00F0FF',
              W: '#FFFFFF',
              L: litCrystal ? '#FFE600' : '#8CF8FF',
              D: '#0E6B8A'
            };
            drawPixelSprite(ctx, CRYSTAL_SPRITE, crysPal, centerX, centerY + bob - 2, 2);
            drawText(ctx, '+10', centerX, cy + CELL_SIZE - 9, 7.5, litCrystal ? '#FFE600' : '#8CF8FF', 'center', '#090C1C');
          } else if (cell.type === 'mirror') {
            var isPlanned = state.phase === 'plan' && state.plannedFlips.indexOf(k) >= 0;
            var isHover = state.phase === 'plan' && !state.localLocked && state.hoverCell === k;
            var owners = (state.phase === 'fire' && fireResult && fireResult.flipOwners[k]) ? fireResult.flipOwners[k] : null;
            var appliedFlip = (state.phase === 'fire' && fireResult && fireResult.appliedParity[k]) ? true : false;

            // Cell interactive highlight frame
            if (isPlanned) {
              ctx.fillStyle = 'rgba(0, 255, 157, 0.16)';
              ctx.fillRect(cx + 2, cy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
              ctx.strokeStyle = lp ? lp.color : '#00FF9D';
              ctx.lineWidth = 2;
              ctx.strokeRect(cx + 2, cy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            } else if (isHover) {
              ctx.fillStyle = 'rgba(0, 240, 255, 0.10)';
              ctx.fillRect(cx + 2, cy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
              ctx.strokeStyle = '#00F0FF';
              ctx.lineWidth = 1;
              ctx.strokeRect(cx + 2.5, cy + 2.5, CELL_SIZE - 5, CELL_SIZE - 5);
            } else if (owners && owners.length > 0) {
              ctx.fillStyle = owners.length > 1 ? 'rgba(255, 230, 0, 0.18)' : 'rgba(0, 255, 157, 0.14)';
              ctx.fillRect(cx + 2, cy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            }

            // Compute displayed mirror angle
            var baseAngle = cell.dir === '/' ? (-Math.PI * 0.25) : (Math.PI * 0.25);
            var angle = baseAngle;
            if (state.phase === 'plan' && isPlanned) {
              angle = baseAngle + Math.PI * 0.5;
            } else if (state.phase === 'fire' && owners && owners.length > 0) {
              // Animate smooth snap rotation during first 0.45s
              var spins = owners.length; // 1 spin = 90 deg, 2 spins = 180 deg (cancels!)
              angle = baseAngle + (Math.PI * 0.5 * spins) * snapProgress;
              if (snapProgress >= 1) {
                angle = appliedFlip ? (baseAngle + Math.PI * 0.5) : baseAngle;
              }
            }

            drawMirrorUnit(ctx, centerX, centerY, angle, isPlanned, owners);

            // Planned move order badge (1 or 2)
            if (isPlanned) {
              var idxBadge = state.plannedFlips.indexOf(k) + 1;
              ctx.fillStyle = '#090C1C';
              ctx.fillRect(cx + CELL_SIZE - 14, cy + 3, 11, 11);
              ctx.fillStyle = lp ? lp.color : '#00FF9D';
              ctx.fillRect(cx + CELL_SIZE - 13, cy + 4, 9, 9);
              drawText(ctx, String(idxBadge), cx + CELL_SIZE - 8.5, cy + 8.5, 7.5, '#090C1C', 'center', null);
            }

            // Phase 2: show colored dots for players who flipped this mirror
            if (owners && owners.length > 0) {
              for (var oi = 0; oi < owners.length; oi++) {
                var op = findPlayer(owners[oi]);
                ctx.fillStyle = '#090C1C';
                ctx.fillRect(cx + 3 + oi * 9, cy + 3, 8, 8);
                ctx.fillStyle = op ? op.color : '#FFE600';
                ctx.fillRect(cx + 4 + oi * 9, cy + 4, 6, 6);
              }
            }
          }
        }
      }
    }

    function drawMirrorUnit(ctx, cx, cy, angle, highlighted, owners) {
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.rotate(angle);

      // Pivot pedestal ring
      ctx.fillStyle = '#090C1C';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = highlighted ? '#FFE600' : '#4C5A9E';
      ctx.fillRect(-3, -3, 6, 6);

      // Heavy pixel dark outline of mirror bar
      ctx.fillStyle = '#070914';
      ctx.fillRect(-19, -5, 38, 10);

      // Metallic backing plate
      ctx.fillStyle = highlighted ? '#00C478' : (owners ? '#D9A700' : '#3E4B85');
      ctx.fillRect(-17, -3, 34, 6);

      // Reflective neon glass surface
      ctx.fillStyle = highlighted ? '#00FF9D' : '#8CF8FF';
      ctx.fillRect(-16, -2, 32, 3);

      // Crisp specular white gleam
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-12, -1, 10, 2);
      ctx.fillRect(4, -1, 6, 2);

      // End-cap screws
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(-18, -2, 3, 4);
      ctx.fillRect(15, -2, 3, 4);

      ctx.restore();
    }

    function drawLaserBeam(ctx, trace, progressFrac, isPreview) {
      if (!trace || !trace.points || trace.points.length < 2) return;

      var targetDist = clamp(progressFrac, 0, 1) * trace.totalLen;
      var pts = trace.points;
      var cum = trace.cumDist;

      // Build clipped polyline up to targetDist
      var drawPts = [pts[0]];
      for (var i = 1; i < pts.length; i++) {
        if (cum[i] <= targetDist) {
          drawPts.push(pts[i]);
        } else {
          var segLen = Math.max(0.001, cum[i] - cum[i - 1]);
          var localT = clamp((targetDist - cum[i - 1]) / segLen, 0, 1);
          drawPts.push({
            x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * localT,
            y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * localT
          });
          break;
        }
      }

      if (drawPts.length < 2) return;

      ctx.save();
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';

      if (isPreview) {
        // Preview beam: dashed, color-coded (emerald if hits YOUR port, amber if hits another, cyan otherwise)
        var lp = getLocalPlayer();
        var beamCol = '#00F0FF';
        if (trace.hitPlayerId && lp && trace.hitPlayerId === lp.id) {
          beamCol = '#00FF9D';
        } else if (trace.hitPlayerId) {
          beamCol = '#FF9933';
        }

        // Soft outer glow
        ctx.strokeStyle = beamCol;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(Math.round(drawPts[0].x), Math.round(drawPts[0].y));
        for (var a = 1; a < drawPts.length; a++) {
          ctx.lineTo(Math.round(drawPts[a].x), Math.round(drawPts[a].y));
        }
        ctx.stroke();

        // Animated pixel-dashed inner beam
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -(state.animTime * 42);
        ctx.stroke();
        ctx.setLineDash([]);

        // End impact reticle
        var tip = drawPts[drawPts.length - 1];
        ctx.fillStyle = beamCol;
        ctx.fillRect(Math.round(tip.x - 4), Math.round(tip.y - 4), 8, 8);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(tip.x - 2), Math.round(tip.y - 2), 4, 4);
      } else {
        // Real fired laser beam: blazing outer bloom + hot neon beam + pure white core
        var winner = trace.hitPlayerId ? findPlayer(trace.hitPlayerId) : null;
        var mainCol = (state.impactTriggered && winner) ? winner.color : '#00FF9D';

        ctx.beginPath();
        ctx.moveTo(Math.round(drawPts[0].x), Math.round(drawPts[0].y));
        for (var b = 1; b < drawPts.length; b++) {
          ctx.lineTo(Math.round(drawPts[b].x), Math.round(drawPts[b].y));
        }

        // Outer neon halo
        ctx.strokeStyle = mainCol;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 12;
        ctx.stroke();

        // Bright mid beam
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 6;
        ctx.stroke();

        // Pure white laser core
        ctx.strokeStyle = '#FFFFFF';
        ctx.globalAlpha = 1.0;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Leading laser spark head while traveling
        var head = drawPts[drawPts.length - 1];
        ctx.fillStyle = mainCol;
        ctx.fillRect(Math.round(head.x - 6), Math.round(head.y - 6), 12, 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(head.x - 3), Math.round(head.y - 3), 6, 6);
      }

      ctx.restore();
    }

    function drawTelemetryAndButtons(ctx) {
      var lp = getLocalPlayer();
      var msg = '';
      var msgCol = '#9AA6D6';

      if (state.phase === 'plan') {
        var tr = state.previewTrace;
        if (tr && tr.hitPlayerId && lp && tr.hitPlayerId === lp.id) {
          var potPts = PORT_HIT_SCORE + tr.crystals.length * CRYSTAL_BONUS;
          msg = '★ ALICINA ULAŞIYOR! (+' + potPts + ' PUAN)';
          msgCol = '#00FF9D';
        } else if (tr && tr.hitPlayerId) {
          var other = findPlayer(tr.hitPlayerId);
          msg = '⚠ ' + (other ? other.name.slice(0, 7) : 'RAKİP') + ' ALICISINA GİDİYOR!';
          msgCol = '#FF9933';
        } else if (tr && tr.looped) {
          msg = '∞ SONSUZ DÖNGÜ • AYNA DÖNDÜR';
          msgCol = '#FF3366';
        } else {
          msg = 'LAZER DUVARA GİDİYOR • AYNA DÖNDÜR';
          msgCol = '#9AA6D6';
        }
      } else if (state.fireResult) {
        if (!state.impactTriggered) {
          msg = 'IŞIN SEKTİRİLİYOR...';
          msgCol = '#00FF9D';
        } else if (state.fireResult.winnerId) {
          var wp = findPlayer(state.fireResult.winnerId);
          msg = '★ ' + (wp ? wp.name.slice(0, 7) : 'OYUNCU') + ' +' + state.fireResult.gained + ' PUAN!';
          msgCol = wp ? wp.color : '#00FF9D';
        } else {
          msg = 'ALICIYA ULAŞMADI! (+0)';
          msgCol = '#FF3366';
        }
      }

      // Live Telemetry Bar (y = 423..442)
      ctx.fillStyle = '#090C1C';
      ctx.fillRect(20, 422, 320, 20);
      drawText(ctx, msg, 180, 432, 8.8, msgCol, 'center', '#090C1C');

      // Left Reset Button (BTN_RESET: x:20, y:446, w:104, h:52)
      var canReset = state.phase === 'plan' && !state.localLocked && state.plannedFlips.length > 0;
      drawBox(
        ctx,
        BTN_RESET.x,
        BTN_RESET.y,
        BTN_RESET.w,
        BTN_RESET.h,
        canReset ? '#261838' : '#14172C',
        canReset ? '#FF3366' : '#2C3459',
        '#050610'
      );
      drawText(
        ctx,
        'SIFIRLA',
        BTN_RESET.x + BTN_RESET.w * 0.5,
        BTN_RESET.y + BTN_RESET.h * 0.5,
        10.5,
        canReset ? '#FF8AA8' : '#4E598F',
        'center',
        '#090C1C'
      );

      // Right Fire / Lock Button (BTN_FIRE: x:132, y:446, w:208, h:52)
      var fireFill, fireBorder, fireLabel, fireTextCol;
      if (state.phase === 'fire') {
        fireFill = '#2E1426';
        fireBorder = '#FF3366';
        fireLabel = 'LAZER ATEŞLENDİ!';
        fireTextCol = '#FFE600';
      } else if (state.localLocked) {
        fireFill = '#11302A';
        fireBorder = '#00FF9D';
        fireLabel = 'KİLİTLENDİ ✓';
        fireTextCol = '#00FF9D';
      } else {
        fireFill = '#0F3D2E';
        fireBorder = '#00FF9D';
        fireLabel = 'ATEŞLE ✓';
        fireTextCol = '#FFFFFF';
      }

      drawBox(ctx, BTN_FIRE.x, BTN_FIRE.y, BTN_FIRE.w, BTN_FIRE.h, fireFill, fireBorder, '#050610');
      drawText(
        ctx,
        fireLabel,
        BTN_FIRE.x + BTN_FIRE.w * 0.5,
        BTN_FIRE.y + BTN_FIRE.h * 0.5,
        13,
        fireTextCol,
        'center',
        '#090C1C'
      );
    }

    function drawEffects(ctx) {
      for (var i = 0; i < particles.length; i++) {
        var pt = particles[i];
        ctx.save();
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size * 0.5), Math.round(pt.y - pt.size * 0.5), pt.size, pt.size);
        ctx.restore();
      }

      for (var j = 0; j < floatingTexts.length; j++) {
        var ft = floatingTexts[j];
        ctx.save();
        ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
        drawText(ctx, ft.text, clamp(ft.x, 56, 304), clamp(ft.y, 92, 488), 10.5, ft.color, 'center', '#090C1C');
        ctx.restore();
      }
    }

    function drawPlayerCards(ctx) {
      for (var i = 0; i < 4; i++) {
        var cx = CARD_START_X + i * CARD_STEP_X;
        var p = i < players.length ? players[i] : null;
        if (!p) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#111428', '#252B4D', '#050610');
          drawText(ctx, '---', cx + CARD_W * 0.5, CARD_Y + CARD_H * 0.5, 10, '#46508A', 'center', '#090C1C');
          continue;
        }

        var isWinnerNow = state.phase === 'fire' && state.impactTriggered && state.fireResult && state.fireResult.winnerId === p.id;
        var isLocked = Boolean(state.lockedMap[p.id]);
        var borderCol = isWinnerNow ? '#FFFFFF' : (p.isLocal ? '#FFE600' : p.color);
        var fillCol = isWinnerNow ? '#193632' : (p.isLocal ? '#1B2040' : '#13172E');

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, fillCol, borderCol, '#050610');

        // Top seat color accent bar
        ctx.fillStyle = p.color;
        ctx.fillRect(cx + 4, CARD_Y + 4, CARD_W - 8, 4);

        // Assigned port edge tag (>= 14px from top border 514)
        var edgeLabel = 'PORT';
        if (state.board) {
          for (var ptIdx = 0; ptIdx < state.board.ports.length; ptIdx++) {
            if (state.board.ports[ptIdx].playerId === p.id) {
              edgeLabel = EDGE_NAMES[state.board.ports[ptIdx].edge] + ' PORT';
              break;
            }
          }
        }
        drawText(ctx, edgeLabel, cx + CARD_W * 0.5, CARD_Y + 18, 7.8, p.color, 'center', '#090C1C');

        // Pixel Avatar via api.drawAvatar using p.avatarId
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, Math.round(cx + (CARD_W - 26) * 0.5), CARD_Y + 26, 26);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(cx + (CARD_W - 24) * 0.5), CARD_Y + 27, 24, 24);
        }

        // Truncated player name (<= 7 chars)
        drawText(ctx, p.name.slice(0, 7), cx + CARD_W * 0.5, CARD_Y + 63, 8.8, p.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#090C1C');

        // Live Score
        drawText(ctx, String(p.score), cx + CARD_W * 0.5, CARD_Y + 82, 13.5, p.color, 'center', '#090C1C');

        // Bottom status line (>= 14px from bottom border 626)
        var statusStr, statusCol;
        if (state.phase === 'fire' && state.impactTriggered && p.lastDelta > 0) {
          statusStr = '+' + p.lastDelta + '!';
          statusCol = '#00FF9D';
        } else if (state.phase === 'fire') {
          statusStr = 'ATEŞTE';
          statusCol = '#9AA6D6';
        } else if (isLocked) {
          statusStr = 'HAZIR ✓';
          statusCol = '#00FF9D';
        } else {
          statusStr = 'AYARDA';
          statusCol = '#9AA6D6';
        }
        drawText(ctx, statusStr, cx + CARD_W * 0.5, CARD_Y + 100, 8, statusCol, 'center', '#090C1C');
      }
    }

    function render(ctx) {
      if (!ctx) return;
      ctx.save();

      drawBackground(ctx);
      drawTopBanner(ctx);
      drawPlayfieldFrame(ctx);
      drawReceiverPorts(ctx);
      drawEmitter(ctx);
      drawOpticalGrid(ctx);

      // Draw live preview beam (Phase 1) or real animated raycast beam (Phase 2)
      if (state.phase === 'plan' && state.previewTrace) {
        drawLaserBeam(ctx, state.previewTrace, 1.0, true);
      } else if (state.phase === 'fire' && state.fireResult && state.fireElapsed >= MIRROR_SNAP_END) {
        var beamProg = clamp((state.fireElapsed - MIRROR_SNAP_END) / (BEAM_TRAVEL_END - MIRROR_SNAP_END), 0, 1);
        drawLaserBeam(ctx, state.fireResult.trace, beamProg, false);
      }

      drawTelemetryAndButtons(ctx);
      drawEffects(ctx);
      drawPlayerCards(ctx);

      ctx.restore();
    }

    // Prepare initial board immediately so render(ctx) works cleanly even BEFORE start()
    setupRound(0, true);

    return {
      start: function () {
        state.started = true;
        state.ended = false;
        setupRound(0, false);
      },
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
      destroy: function () {
        state.ended = true;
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
      turnBased: true,
      totalRounds: TOTAL_ROUNDS,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
