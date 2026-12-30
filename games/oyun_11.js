/* Lemon Interactive - Social Box
 * Mini Game 11: Bolge Savasi (Strateji)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'bolge-savasi';
  var GAME_NUMBER = '11';
  var GAME_TITLE = 'B\u00f6lge Sava\u015f\u0131';
  var GAME_GENRE = 'Strateji';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = 'Kom\u015fu kareye dokunup b\u00f6lgeni b\u00fcy\u00fct, en geni\u015f alan\u0131 kur!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Grid & Board constants (strictly inside x:[10..350], y:[8..630])
  var GRID_SIZE = 5;
  var CELL_COUNT = 25;
  var GRID_X = 15;
  var GRID_Y = 88;
  var CELL_W = 62;
  var CELL_H = 66;
  var CELL_GAP = 5;
  var CELL_STEP_X = CELL_W + CELL_GAP; // 67 -> right edge 15 + 4*67 + 62 = 345
  var CELL_STEP_Y = CELL_H + CELL_GAP; // 71 -> bottom edge 88 + 4*71 + 66 = 438

  // Top band geometry: y:10..74, x:12..348
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  // Bottom action band geometry: y:452..502, x:15..345
  var ACTION_Y = 452;
  var ACTION_H = 50;
  var STATUS_X = 15;
  var STATUS_W = 168;
  var QUICK_X = 189;
  var QUICK_W = 156;

  // Player score cards geometry: y:512..626, x:10..350
  var CARDS_Y = 512;
  var CARD_START_X = 10;
  var CARD_W = 81;
  var CARD_H = 114;
  var CARD_GAP = 5; // 10 + 3*86 + 81 = 349

  // Gameplay balance constants
  var TURN_DURATION = 3.2;
  var EARLY_REVEAL_DELAY = 0.22;
  var RESOLVE_DURATION = 0.80;
  var WAVE_BONUS_DURATION = 1.45;
  var WAVE_RESET_THRESHOLD = 23;

  var PTS_NORMAL = 10;
  var PTS_CONQUER = 12;
  var PTS_CRYSTAL = 15;
  var PTS_ENERGY = 20;
  var PTS_DOMINANCE_1 = 25;
  var PTS_DOMINANCE_2 = 12;

  var BONUS_NONE = 0;
  var BONUS_CRYSTAL = 1;
  var BONUS_ENERGY = 2;

  var PHASE_PICK = 0;
  var PHASE_RESOLVE = 1;
  var PHASE_WAVE_BONUS = 2;

  // Corner HQ cell indices for 4 players: (0,0), (4,0), (0,4), (4,4)
  var CORNER_CELLS = [0, 4, 20, 24];

  // Fallback neon player palette
  var SLOT_COLORS = ['#00FF9D', '#00F0FF', '#FF3366', '#FFE600'];
  var SLOT_DARK_FILLS = ['#0F3328', '#0D2D3D', '#3D1123', '#38300E'];
  var SLOT_MID_FILLS = ['#164F3D', '#13465E', '#5E1A36', '#574A14'];

  // Bot decision timing ranges (seconds)
  var BOT_TIMING = {
    easy: { min: 1.00, max: 1.70 },
    normal: { min: 0.75, max: 1.35 },
    hard: { min: 0.55, max: 1.05 }
  };

  // ==================== 32-BIT PIXEL ART SPRITES ====================

  // 11x9 Pixel Crown for Corner HQ
  var SPRITE_HQ_CROWN = {
    palette: {
      K: '#090A14',
      Y: '#FFE600',
      H: '#FFF9C4',
      O: '#FF9933',
      C: '#00F0FF'
    },
    rows: [
      '.K...K...K.',
      'KYK.KHK.KYK',
      'KYYKKYKKYYK',
      'KYYHYYYHYYK',
      'KYYYCYYCYYK',
      'KYYYYYYYYYK',
      'KOOOOOOOOOK',
      '.KKKKKKKKK.'
    ]
  };

  // 10x12 Pixel Lightning Energy Core (+20)
  var SPRITE_ENERGY = {
    palette: {
      K: '#090A14',
      Y: '#FFE600',
      H: '#FFFFFF',
      O: '#FF9933',
      C: '#00F0FF'
    },
    rows: [
      '....KKKK..',
      '...KHHYK..',
      '..KHHYYK..',
      '.KHHYYYK..',
      'KHHYYYYKK.',
      'KYYYYYYOOK',
      '.KKKKYYOK.',
      '...KYYOK..',
      '..KYYOK...',
      '..KYOK....',
      '..KOK.....',
      '..KK......'
    ]
  };

  // 11x11 Pixel Neon Crystal (+15)
  var SPRITE_CRYSTAL = {
    palette: {
      K: '#090A14',
      C: '#00F0FF',
      H: '#E0FFFF',
      P: '#B366FF',
      D: '#5B2B99'
    },
    rows: [
      '....KKK....',
      '...KHHCK...',
      '..KHHCCPK..',
      '.KHHCCPPDK.',
      'KHHCCPPPDDK',
      'KCCCCPPPDDK',
      '.KCCPPPPDK.',
      '..KCPPPDK..',
      '...KPPDK...',
      '....KDK....',
      '.....K.....'
    ]
  };

  // 9x10 Pixel Padlock for Locked Status
  var SPRITE_LOCK = {
    palette: {
      K: '#090A14',
      G: '#00FF9D',
      H: '#C4FFE8',
      D: '#0B7A50',
      Y: '#FFE600'
    },
    rows: [
      '..KKKKK..',
      '.KHHHHHK.',
      '.KHKKKHK.',
      'KKHKKKHKK',
      'KGGGGGGGK',
      'KGGGYGGGK',
      'KGGGYGGGK',
      'KGDDDDDGK',
      'KDDDDDDDK',
      '.KKKKKKK.'
    ]
  };

  // 9x9 Pixel Crossed Swords / Conquest Badge (+12)
  var SPRITE_CONQUER = {
    palette: {
      K: '#090A14',
      R: '#FF3366',
      O: '#FF9933',
      H: '#FFF2CC'
    },
    rows: [
      'KK.....KK',
      'KHK...KHK',
      '.KHK.KHK.',
      '..KHKHK..',
      '...KRK...',
      '..KOROK..',
      '.KOK.KOK.',
      'KOK...KOK',
      'KK.....KK'
    ]
  };

  // 11x11 Pixel Clash X Spark
  var SPRITE_CLASH = {
    palette: {
      K: '#090A14',
      R: '#FF3366',
      Y: '#FFE600',
      W: '#FFFFFF'
    },
    rows: [
      'KK.......KK',
      'KRK.....KRK',
      '.KRYK.KYRK.',
      '..KRYWYRK..',
      '...KRWRK...',
      '..KRYWYRK..',
      '.KRYK.KYRK.',
      'KRK.....KRK',
      'KK.......KK'
    ]
  };

  // ==================== SAFE RENDERING WRAPPERS ====================

  var FALLBACK_BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

  function getBoxHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      return window.LemonBox.drawPixelBox;
    }
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      return function (ctx, x, y, w, h, fill, border, shadow) {
        window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow);
      };
    }
    return function (ctx, x, y, w, h, fill, border, shadow) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      if (shadow) {
        ctx.fillStyle = shadow;
        ctx.fillRect(rx + 2, ry + 3, rw, rh);
      }
      ctx.fillStyle = border || '#3A4478';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = fill || '#1B1936';
      ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
    };
  }

  function pxDitherBand(ctx, x, y, w, h, topCol, botCol) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherBand === 'function') {
      window.PixelArt.fillDitherBand(ctx, x, y, w, h, topCol, botCol);
      return;
    }
    var s = 2;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, rh);
    var cols = Math.ceil(rw / s);
    var rows = Math.ceil(rh / s);
    ctx.fillStyle = botCol;
    for (var r = 0; r < rows; r++) {
      var thr = Math.floor((rows <= 1 ? 0.5 : r / (rows - 1)) * 16);
      if (thr <= 0) continue;
      if (thr >= 16) {
        ctx.fillRect(rx, ry + r * s, rw, s);
        continue;
      }
      var bRow = FALLBACK_BAYER4[r & 3];
      for (var c = 0; c < cols; c++) {
        if (bRow[c & 3] < thr) {
          ctx.fillRect(rx + c * s, ry + r * s, s, s);
        }
      }
    }
  }

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, cx, cy, r, col, density);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    var dens = density === undefined ? 0.3 : density;
    ctx.fillStyle = col;
    for (var dy = -gr; dy <= gr; dy++) {
      var bRow = FALLBACK_BAYER4[(gy + dy) & 3];
      for (var dx = -gr; dx <= gr; dx++) {
        var dist = Math.sqrt(dx * dx + dy * dy) / gr;
        if (dist >= 1) continue;
        if (bRow[(gx + dx) & 3] < Math.floor((1 - dist) * dens * 16)) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, cx, cy, rx, ry);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(1, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thicknessPx) {
    if (window.PixelArt && typeof window.PixelArt.strokePixelCircle === 'function') {
      window.PixelArt.strokePixelCircle(ctx, cx, cy, r, col, thicknessPx);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var t = Math.max(1, Math.round((thicknessPx || s) / s));
    var outer2 = (gr + t * 0.5) * (gr + t * 0.5);
    var innerR = Math.max(0, gr - t * 0.5);
    var inner2 = innerR * innerR;
    var bound = Math.ceil(gr + t * 0.5);
    ctx.fillStyle = col;
    for (var dy = -bound; dy <= bound; dy++) {
      for (var dx = -bound; dx <= bound; dx++) {
        var d2 = dx * dx + dy * dy;
        if (d2 <= outer2 && d2 >= inner2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxTileTexture(ctx, x, y, w, h, tileName, fallbackCol) {
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = fallbackCol || '#121024';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function getTextHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      return window.LemonBox.drawPixelText;
    }
    return function (ctx, text, x, y, size, color, align, outlineColor) {
      var px = Math.round(size || 12);
      ctx.save();
      ctx.font = '900 ' + px + 'px monospace';
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      if (outlineColor) {
        ctx.fillStyle = outlineColor;
        ctx.fillText(String(text), x + 1, y + 1);
      }
      ctx.fillStyle = color || '#FFFFFF';
      ctx.fillText(String(text), x, y);
      ctx.restore();
    };
  }

  function drawSpriteGrid(ctx, sprite, x, y, pixelScale, overridePalette) {
    var rows = sprite.rows;
    var pal = overridePalette || sprite.palette;
    var bx = Math.round(x);
    var by = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var py0 = by + Math.round(r * pixelScale);
      var ph = Math.max(1, Math.round((r + 1) * pixelScale) - Math.round(r * pixelScale));
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !ch) continue;
        var col = pal[ch];
        if (!col) continue;
        var px0 = bx + Math.round(c * pixelScale);
        var pw = Math.max(1, Math.round((c + 1) * pixelScale) - Math.round(c * pixelScale));
        ctx.fillStyle = col;
        ctx.fillRect(px0, py0, pw, ph);
      }
    }
  }

  function clamp(v, minV, maxV) {
    return v < minV ? minV : v > maxV ? maxV : v;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'OYUNCU');
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen);
  }

  function hexToRgba(hex, alpha) {
    if (!hex || typeof hex !== 'string' || hex.charAt(0) !== '#') {
      return 'rgba(0, 255, 157, ' + alpha + ')';
    }
    var clean = hex.slice(1);
    if (clean.length === 3) {
      clean = clean.charAt(0) + clean.charAt(0) +
        clean.charAt(1) + clean.charAt(1) +
        clean.charAt(2) + clean.charAt(2);
    }
    var num = parseInt(clean, 16);
    if (isNaN(num)) return 'rgba(0, 255, 157, ' + alpha + ')';
    var r = (num >> 16) & 255;
    var g = (num >> 8) & 255;
    var b = num & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function cellRect(idx) {
    var col = idx % GRID_SIZE;
    var row = Math.floor(idx / GRID_SIZE);
    var x = GRID_X + col * CELL_STEP_X;
    var y = GRID_Y + row * CELL_STEP_Y;
    return {
      x: x,
      y: y,
      w: CELL_W,
      h: CELL_H,
      cx: x + CELL_W / 2,
      cy: y + CELL_H / 2,
      row: row,
      col: col
    };
  }

  // ==================== GAME INSTANCE ====================

  function createInstance(api) {
    var drawBox = getBoxHelper();
    var drawText = getTextHelper();
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var players = Array.isArray(api.players) ? api.players : [];
    var activeCount = Math.min(4, players.length);
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Locate local player's slot index
    var localSlot = 0;
    for (var li = 0; li < activeCount; li++) {
      if (players[li].id === localId || players[li].isLocal) {
        localSlot = li;
        break;
      }
    }

    // Phase & Turn tracking
    var phase = PHASE_PICK;
    var waveNumber = 1;
    var turnNumber = 1;
    var turnTimer = TURN_DURATION;
    var phaseTimer = 0;
    var tickSoundPlayed = false;

    // Grid state (25 cells)
    var cells = [];
    // Per-slot picks for current turn (-1 means not yet picked)
    var picks = [-1, -1, -1, -1];
    // Lock visibility for guests (so cards show lock before resolve reveals cell)
    var lockedSlots = [false, false, false, false];
    // Resolution summary for visuals
    var lastClashCells = [];
    var lastClaimedCells = [];
    var waveBonusBanner = null;
    var statusHeadline = 'SIRAN SENDE!';
    var statusSubtext = 'KOM\u015eU KARE SE\u00c7!';
    var statusColor = '#00FF9D';

    // Cursor & UI tactile feedback
    var cursorCell = -1;
    var cursorActive = false;
    var quickBtnPress = 0;
    var invalidFlashCell = -1;
    var invalidFlashTimer = 0;
    var bannerFlash = 0;

    // Visual effects pools
    var rings = [];
    var sparks = [];
    var bgStars = [];

    // Per-slot player state
    var slotStates = [];

    function getPlayerColor(pl, slotIdx) {
      if (pl && typeof pl.color === 'string' && pl.color.charAt(0) === '#') {
        return pl.color;
      }
      return SLOT_COLORS[slotIdx % SLOT_COLORS.length];
    }

    function getSlotDarkFill(slotIdx) {
      return SLOT_DARK_FILLS[slotIdx % SLOT_DARK_FILLS.length];
    }

    function getSlotMidFill(slotIdx) {
      return SLOT_MID_FILLS[slotIdx % SLOT_MID_FILLS.length];
    }

    function initStars() {
      bgStars = [];
      for (var i = 0; i < 28; i++) {
        bgStars.push({
          x: Math.floor(rng() * LOGICAL_W),
          y: Math.floor(rng() * LOGICAL_H),
          size: rng() > 0.72 ? 3 : 2,
          speed: 5 + rng() * 11,
          phase: rng() * Math.PI * 2,
          color: rng() > 0.65 ? '#00FF9D' : (rng() > 0.38 ? '#00F0FF' : '#B366FF')
        });
      }
    }

    function initSlotStates() {
      slotStates = [];
      for (var i = 0; i < activeCount; i++) {
        var pl = players[i];
        var diffKey = pl && (pl.difficulty === 'easy' || pl.difficulty === 'hard')
          ? pl.difficulty
          : 'normal';
        slotStates.push({
          id: pl.id,
          slot: i,
          score: Number(pl.score) || 0,
          lastSeenApiScore: Number(pl.score) || 0,
          streak: 0,
          scoreFlash: 0,
          scoreFlashColor: '#00FF9D',
          cardShake: 0,
          lockPop: 0,
          difficulty: diffKey,
          botThinkTimer: 0
        });
      }
    }

    function findSlotByPlayerId(playerId) {
      for (var i = 0; i < activeCount; i++) {
        if (players[i] && players[i].id === playerId) return i;
      }
      return -1;
    }

    // ==================== VISUAL FX HELPERS ====================

    function spawnRing(x, y, maxR, color, thickness) {
      rings.push({
        x: x,
        y: y,
        r: 10,
        maxR: maxR || 40,
        life: 0.34,
        maxLife: 0.34,
        color: color || '#00FF9D',
        thickness: thickness || 3
      });
      if (rings.length > 24) rings.shift();
    }

    function spawnSparks(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 45 + rng() * 145;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 24,
          size: rng() > 0.5 ? 4 : 3,
          color: color,
          life: 0.25 + rng() * 0.25,
          maxLife: 0.5
        });
      }
      if (sparks.length > 96) {
        sparks.splice(0, sparks.length - 96);
      }
    }

    // ==================== GRID & RULES LOGIC ====================

    function getBonusPoints(bonusType) {
      if (bonusType === BONUS_ENERGY) return PTS_ENERGY;
      if (bonusType === BONUS_CRYSTAL) return PTS_CRYSTAL;
      return PTS_NORMAL;
    }

    function countSlotCells(slotIdx) {
      var cnt = 0;
      for (var i = 0; i < CELL_COUNT; i++) {
        if (cells[i] && cells[i].owner === slotIdx) cnt++;
      }
      return cnt;
    }

    function countOccupiedCells() {
      var cnt = 0;
      for (var i = 0; i < CELL_COUNT; i++) {
        if (cells[i] && cells[i].owner !== -1) cnt++;
      }
      return cnt;
    }

    function getOrthNeighbors(idx) {
      var r = Math.floor(idx / GRID_SIZE);
      var c = idx % GRID_SIZE;
      var out = [];
      if (r > 0) out.push((r - 1) * GRID_SIZE + c);
      if (r < GRID_SIZE - 1) out.push((r + 1) * GRID_SIZE + c);
      if (c > 0) out.push(r * GRID_SIZE + (c - 1));
      if (c < GRID_SIZE - 1) out.push(r * GRID_SIZE + (c + 1));
      return out;
    }

    function getDiagNeighbors(idx) {
      var r = Math.floor(idx / GRID_SIZE);
      var c = idx % GRID_SIZE;
      var out = [];
      if (r > 0 && c > 0) out.push((r - 1) * GRID_SIZE + (c - 1));
      if (r > 0 && c < GRID_SIZE - 1) out.push((r - 1) * GRID_SIZE + (c + 1));
      if (r < GRID_SIZE - 1 && c > 0) out.push((r + 1) * GRID_SIZE + (c - 1));
      if (r < GRID_SIZE - 1 && c < GRID_SIZE - 1) out.push((r + 1) * GRID_SIZE + (c + 1));
      return out;
    }

    // Core Anti-Stuck Target Finder: player is NEVER without a legal move
    function getValidTargets(slotIdx) {
      if (!cells || cells.length < CELL_COUNT) return { targets: [], mode: 'normal' };
      var owned = [];
      for (var i = 0; i < CELL_COUNT; i++) {
        if (cells[i] && cells[i].owner === slotIdx) owned.push(i);
      }

      var seen = {};
      var orthEmpty = [];

      // Tier 1: Orthogonally adjacent empty cells
      for (var oi = 0; oi < owned.length; oi++) {
        var nbrs = getOrthNeighbors(owned[oi]);
        for (var ni = 0; ni < nbrs.length; ni++) {
          var nIdx = nbrs[ni];
          if (!seen[nIdx] && cells[nIdx].owner === -1) {
            seen[nIdx] = true;
            orthEmpty.push({
              cell: nIdx,
              type: 'expand',
              points: getBonusPoints(cells[nIdx].bonus)
            });
          }
        }
      }

      if (orthEmpty.length > 0) {
        return { targets: orthEmpty, mode: 'expand' };
      }

      // Tier 2 (Anti-stuck): Diagonal empty cells OR orthogonal enemy non-HQ border cells
      var fallback = [];
      seen = {};

      for (var di = 0; di < owned.length; di++) {
        var dNbrs = getDiagNeighbors(owned[di]);
        for (var dni = 0; dni < dNbrs.length; dni++) {
          var dnIdx = dNbrs[dni];
          if (!seen[dnIdx] && cells[dnIdx].owner === -1) {
            seen[dnIdx] = true;
            fallback.push({
              cell: dnIdx,
              type: 'diag',
              points: getBonusPoints(cells[dnIdx].bonus)
            });
          }
        }

        var oNbrs = getOrthNeighbors(owned[di]);
        for (var oni = 0; oni < oNbrs.length; oni++) {
          var onIdx = oNbrs[oni];
          var cObj = cells[onIdx];
          if (!seen[onIdx] && cObj.owner !== -1 && cObj.owner !== slotIdx && !cObj.isHQ) {
            seen[onIdx] = true;
            fallback.push({
              cell: onIdx,
              type: 'conquer',
              points: PTS_CONQUER
            });
          }
        }
      }

      if (fallback.length > 0) {
        return { targets: fallback, mode: 'fallback' };
      }

      // Tier 3 (Ultimate safety net): Any empty cell or any enemy non-HQ cell
      for (var ei = 0; ei < CELL_COUNT; ei++) {
        if (cells[ei].owner === -1) {
          fallback.push({
            cell: ei,
            type: 'diag',
            points: getBonusPoints(cells[ei].bonus)
          });
        }
      }
      if (fallback.length > 0) {
        return { targets: fallback, mode: 'fallback' };
      }

      for (var ci = 0; ci < CELL_COUNT; ci++) {
        if (cells[ci].owner !== slotIdx && !cells[ci].isHQ) {
          fallback.push({
            cell: ci,
            type: 'conquer',
            points: PTS_CONQUER
          });
        }
      }
      return { targets: fallback, mode: 'fallback' };
    }

    function findTargetInfo(validInfo, cellIdx) {
      if (!validInfo || !validInfo.targets) return null;
      for (var i = 0; i < validInfo.targets.length; i++) {
        if (validInfo.targets[i].cell === cellIdx) return validInfo.targets[i];
      }
      return null;
    }

    function initWaveGrid() {
      cells = [];
      for (var i = 0; i < CELL_COUNT; i++) {
        cells.push({
          index: i,
          row: Math.floor(i / GRID_SIZE),
          col: i % GRID_SIZE,
          owner: -1,
          isHQ: false,
          bonus: BONUS_NONE,
          captureAnim: 0,
          clashAnim: 0,
          pulsePhase: rng() * Math.PI * 2
        });
      }

      // Place 4 Corner HQs
      for (var s = 0; s < activeCount; s++) {
        var hqIdx = CORNER_CELLS[s];
        cells[hqIdx].owner = s;
        cells[hqIdx].isHQ = true;
        cells[hqIdx].captureAnim = 0.8;
      }

      // Center cell (2,2) = index 12 is always a high-value Energy Core (+20)
      cells[12].bonus = BONUS_ENERGY;

      // Add 2 symmetric Energy Cores (+20)
      var energyPairs = [
        [6, 18],   // (1,1) & (3,3)
        [8, 16],   // (3,1) & (1,3)
        [2, 22],   // (2,0) & (2,4)
        [10, 14]   // (0,2) & (4,2)
      ];
      var epChoice = energyPairs[Math.floor(rng() * energyPairs.length)];
      cells[epChoice[0]].bonus = BONUS_ENERGY;
      cells[epChoice[1]].bonus = BONUS_ENERGY;

      // Add 4 symmetric Crystals (+15) on remaining empty non-bonus cells
      var crystalSets = [
        [7, 17, 11, 13],  // Inner diamond around center
        [1, 3, 21, 23],   // Top & bottom edge near HQs
        [5, 9, 15, 19],   // Left & right edge near HQs
        [6, 8, 16, 18]    // Four inner diagonal hubs
      ];
      var cStart = Math.floor(rng() * crystalSets.length);
      var placedCrystals = 0;
      for (var attempt = 0; attempt < crystalSets.length && placedCrystals < 4; attempt++) {
        var set = crystalSets[(cStart + attempt) % crystalSets.length];
        for (var k = 0; k < set.length && placedCrystals < 4; k++) {
          var cIdx = set[k];
          if (cells[cIdx].owner === -1 && cells[cIdx].bonus === BONUS_NONE) {
            cells[cIdx].bonus = BONUS_CRYSTAL;
            placedCrystals++;
          }
        }
      }
    }

    function serializeOwners() {
      var arr = [];
      for (var i = 0; i < CELL_COUNT; i++) {
        arr.push(cells[i].owner);
      }
      return arr;
    }

    function serializeBonuses() {
      var arr = [];
      for (var i = 0; i < CELL_COUNT; i++) {
        arr.push(cells[i].bonus);
      }
      return arr;
    }

    function applyBoardSnapshot(ownersArr, bonusesArr) {
      if (Array.isArray(ownersArr) && ownersArr.length === CELL_COUNT) {
        for (var i = 0; i < CELL_COUNT; i++) {
          cells[i].owner = ownersArr[i];
        }
      }
      if (Array.isArray(bonusesArr) && bonusesArr.length === CELL_COUNT) {
        for (var j = 0; j < CELL_COUNT; j++) {
          cells[j].bonus = bonusesArr[j];
        }
      }
    }

    // ==================== BOT AI & SMART QUICK PICK ====================

    function evaluateTargetUtility(slotIdx, targetObj, rivalReachMap) {
      var idx = targetObj.cell;
      var util = targetObj.points * 2.2;

      // Expansion freedom: count empty orthogonal neighbors of this candidate cell
      var orth = getOrthNeighbors(idx);
      var emptyNbrs = 0;
      var adjBonus = 0;
      var ownNbrs = 0;
      for (var i = 0; i < orth.length; i++) {
        var nCell = cells[orth[i]];
        if (nCell.owner === -1) {
          emptyNbrs++;
          if (nCell.bonus === BONUS_ENERGY) adjBonus += 7;
          else if (nCell.bonus === BONUS_CRYSTAL) adjBonus += 4;
        } else if (nCell.owner === slotIdx) {
          ownNbrs++;
        }
      }

      util += emptyNbrs * 4.5;
      util += adjBonus;
      // Slight preference for compact border reinforcement if equal
      util += ownNbrs * 1.2;

      // Clash risk evaluation: how many other players can also pick this cell right now
      var rivalsCanReach = rivalReachMap[idx] || 0;
      if (rivalsCanReach === 0) {
        util += 9.5; // Safe uncontested claim
      } else if (rivalsCanReach === 1) {
        util -= (targetObj.points >= PTS_ENERGY ? 6.5 : 10.5);
      } else {
        util -= 18.0; // High 3+ way clash danger
      }

      // Bonus for claiming center early if uncontested
      if (idx === 12 && rivalsCanReach === 0) {
        util += 6;
      }

      return util;
    }

    function buildRivalReachMap(excludeSlot) {
      var map = {};
      for (var s = 0; s < activeCount; s++) {
        if (s === excludeSlot) continue;
        var v = getValidTargets(s);
        for (var i = 0; i < v.targets.length; i++) {
          var c = v.targets[i].cell;
          map[c] = (map[c] || 0) + 1;
        }
      }
      return map;
    }

    function chooseSmartCellForSlot(slotIdx, difficulty) {
      var validInfo = getValidTargets(slotIdx);
      var targets = validInfo.targets;
      if (!targets || targets.length === 0) return -1;

      if (difficulty === 'easy') {
        // Easy bot: purely random valid neighbor
        return targets[Math.floor(rng() * targets.length)].cell;
      }

      if (difficulty === 'normal') {
        // Normal bot: prioritizes bonus Energy Core / Crystal, else highest value
        var bestPts = -1;
        var bestList = [];
        for (var ni = 0; ni < targets.length; ni++) {
          var t = targets[ni];
          if (t.points > bestPts) {
            bestPts = t.points;
            bestList = [t];
          } else if (t.points === bestPts) {
            bestList.push(t);
          }
        }
        return bestList[Math.floor(rng() * bestList.length)].cell;
      }

      // Hard bot & Quick-Pick helper: high expansion freedom, bonus value, low clash risk
      var rivalReach = buildRivalReachMap(slotIdx);
      var bestScore = -99999;
      var bestCell = targets[0].cell;
      for (var hi = 0; hi < targets.length; hi++) {
        var score = evaluateTargetUtility(slotIdx, targets[hi], rivalReach) + rng() * 1.6;
        if (score > bestScore) {
          bestScore = score;
          bestCell = targets[hi].cell;
        }
      }
      return bestCell;
    }

    function scheduleBotTimers() {
      for (var s = 0; s < activeCount; s++) {
        var pl = players[s];
        var st = slotStates[s];
        if (!pl || !st) continue;
        if (pl.isBot) {
          var cfg = BOT_TIMING[st.difficulty] || BOT_TIMING.normal;
          st.botThinkTimer = cfg.min + rng() * (cfg.max - cfg.min);
        } else {
          st.botThinkTimer = 0;
        }
      }
    }

    // ==================== TURN LIFECYCLE ====================

    function updateLocalIdleStatus() {
      var vInfo = getValidTargets(localSlot);
      var cnt = vInfo.targets.length;
      if (picks[localSlot] !== -1) {
        statusHeadline = 'HAMLE K\u0130L\u0130TL\u0130';
        statusSubtext = 'RAK\u0130PLER BEKLEN\u0130YOR';
        statusColor = '#00FF9D';
      } else if (vInfo.mode === 'fallback') {
        statusHeadline = 'FET\u0130H MODU!';
        statusSubtext = cnt + ' HEDEF (\u00c7APRAZ/+12)';
        statusColor = '#FF9933';
      } else {
        statusHeadline = 'SIRAN SENDE!';
        statusSubtext = cnt + ' KOM\u015eU KARE A\u00c7IK';
        statusColor = '#FFE600';
      }
    }

    function beginPickTurn() {
      phase = PHASE_PICK;
      turnTimer = TURN_DURATION;
      phaseTimer = 0;
      tickSoundPlayed = false;
      lastClashCells = [];
      lastClaimedCells = [];
      waveBonusBanner = null;

      for (var i = 0; i < 4; i++) {
        picks[i] = -1;
        lockedSlots[i] = false;
      }

      // Initialize keyboard cursor to smart default valid target
      var smartStart = chooseSmartCellForSlot(localSlot, 'hard');
      if (smartStart !== -1) {
        cursorCell = smartStart;
      }

      if (isHost) {
        scheduleBotTimers();
      }
      updateLocalIdleStatus();
    }

    function countLockedPlayers() {
      var cnt = 0;
      for (var i = 0; i < activeCount; i++) {
        if (lockedSlots[i]) cnt++;
      }
      return cnt;
    }

    function lockSlotPick(slotIdx, cellIdx, isLocalTrigger) {
      if (phase !== PHASE_PICK) return false;
      if (slotIdx < 0 || slotIdx >= activeCount) return false;
      if (picks[slotIdx] !== -1) return false;

      var validInfo = getValidTargets(slotIdx);
      if (!findTargetInfo(validInfo, cellIdx)) return false;

      picks[slotIdx] = cellIdx;
      lockedSlots[slotIdx] = true;
      if (slotStates[slotIdx]) {
        slotStates[slotIdx].lockPop = 1.0;
      }

      if (isLocalTrigger) {
        cursorCell = cellIdx;
        var rect = cellRect(cellIdx);
        var pCol = getPlayerColor(players[slotIdx], slotIdx);
        spawnRing(rect.cx, rect.cy, 38, pCol, 3);
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
        updateLocalIdleStatus();
      }

      // Broadcast lock indicator from Host so guests see live lock icons
      if (isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'lock',
          slot: slotIdx,
          turn: turnNumber
        });
      }

      // Early reveal once all players have locked their move
      if (isHost && countLockedPlayers() >= activeCount) {
        if (turnTimer > EARLY_REVEAL_DELAY) {
          turnTimer = EARLY_REVEAL_DELAY;
        }
      }
      return true;
    }

    function handleLocalPickCell(cellIdx) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (phase !== PHASE_PICK) return;
      if (picks[localSlot] !== -1) return;

      var validInfo = getValidTargets(localSlot);
      if (!findTargetInfo(validInfo, cellIdx)) {
        // Gentle invalid tap feedback
        invalidFlashCell = cellIdx;
        invalidFlashTimer = 0.35;
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
        var badRect = cellRect(cellIdx);
        if (typeof api.popup === 'function') {
          api.popup(badRect.cx, badRect.cy - 8, 'KOM\u015eU SE\u00c7!', '#FF3366');
        }
        return;
      }

      if (isHost) {
        lockSlotPick(localSlot, cellIdx, true);
      } else {
        // Guest locks locally for crisp instant feel & sends authoritative pick to Host
        picks[localSlot] = cellIdx;
        lockedSlots[localSlot] = true;
        cursorCell = cellIdx;
        if (slotStates[localSlot]) {
          slotStates[localSlot].lockPop = 1.0;
        }
        var rect = cellRect(cellIdx);
        spawnRing(rect.cx, rect.cy, 38, getPlayerColor(players[localSlot], localSlot), 3);
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
        updateLocalIdleStatus();
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'pick', cell: cellIdx });
        }
      }
    }

    function triggerQuickPick() {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (phase !== PHASE_PICK) return;
      if (picks[localSlot] !== -1) return;

      quickBtnPress = 1.0;
      var bestCell = chooseSmartCellForSlot(localSlot, 'hard');
      if (bestCell !== -1) {
        handleLocalPickCell(bestCell);
      }
    }

    function maybeRespawnMidWaveBonus() {
      var bonusCount = 0;
      var emptyIndices = [];
      for (var i = 0; i < CELL_COUNT; i++) {
        if (cells[i].owner === -1) {
          emptyIndices.push(i);
          if (cells[i].bonus !== BONUS_NONE) bonusCount++;
        }
      }
      if (bonusCount === 0 && emptyIndices.length >= 4) {
        var pickIdx = emptyIndices[Math.floor(rng() * emptyIndices.length)];
        cells[pickIdx].bonus = rng() > 0.45 ? BONUS_CRYSTAL : BONUS_ENERGY;
      }
    }

    function computeDominanceBonus() {
      var entries = [];
      for (var s = 0; s < activeCount; s++) {
        entries.push({
          slot: s,
          id: players[s].id,
          name: players[s].isLocal ? 'SEN' : truncateName(players[s].name, 6),
          cells: countSlotCells(s),
          score: slotStates[s] ? slotStates[s].score : 0
        });
      }
      entries.sort(function (a, b) {
        if (b.cells !== a.cells) return b.cells - a.cells;
        return b.score - a.score;
      });

      var firstSlots = [];
      var secondSlots = [];
      if (entries.length > 0) {
        var topCells = entries[0].cells;
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].cells === topCells) {
            firstSlots.push(entries[i]);
          } else {
            break;
          }
        }
        var nextIdx = firstSlots.length;
        if (nextIdx < entries.length) {
          var secondCells = entries[nextIdx].cells;
          for (var j = nextIdx; j < entries.length; j++) {
            if (entries[j].cells === secondCells) {
              secondSlots.push(entries[j]);
            } else {
              break;
            }
          }
        }
      }

      return {
        first: firstSlots,
        second: secondSlots
      };
    }

    function applyResolutionFeedback(outcomes, clashList, waveBonusInfo) {
      lastClashCells = clashList.slice();
      lastClaimedCells = [];

      var localOutcome = null;

      // Clashes visual & audio feedback
      for (var c = 0; c < clashList.length; c++) {
        var cIdx = clashList[c];
        if (cells[cIdx]) {
          cells[cIdx].clashAnim = 1.0;
        }
        var cr = cellRect(cIdx);
        spawnRing(cr.cx, cr.cy, 44, '#FF3366', 4);
        spawnSparks(cr.cx, cr.cy, '#FFE600', 8);
        spawnSparks(cr.cx, cr.cy, '#FF3366', 8);
        if (typeof api.burst === 'function') {
          api.burst(cr.cx, cr.cy, '#FF3366', 12);
        }
        if (typeof api.popup === 'function') {
          api.popup(cr.cx, cr.cy - 6, '\u00c7AKI\u015eMA!', '#FF3366');
        }
      }

      // Per-slot outcomes visual feedback
      for (var i = 0; i < outcomes.length; i++) {
        var oc = outcomes[i];
        var st = slotStates[oc.slot];
        var pCol = getPlayerColor(players[oc.slot], oc.slot);
        if (oc.slot === localSlot) localOutcome = oc;

        if (oc.result === 'clash') {
          if (st) {
            st.streak = 0;
            st.scoreFlash = 0.45;
            st.scoreFlashColor = '#FF3366';
            st.cardShake = 1.0;
          }
        } else if (oc.result === 'claim') {
          lastClaimedCells.push({ cell: oc.cell, slot: oc.slot, points: oc.points });
          if (cells[oc.cell]) {
            cells[oc.cell].captureAnim = 1.0;
          }
          if (st) {
            st.streak += 1;
            st.scoreFlash = 0.45;
            st.scoreFlashColor = oc.points >= PTS_ENERGY ? '#FFE600' : '#00FF9D';
          }
          var rr = cellRect(oc.cell);
          var popCol = oc.points >= PTS_ENERGY
            ? '#FFE600'
            : (oc.points >= PTS_CRYSTAL ? '#00F0FF' : (oc.wasConquer ? '#FF9933' : pCol));
          spawnRing(rr.cx, rr.cy, 42, popCol, 3);
          spawnSparks(rr.cx, rr.cy, popCol, oc.slot === localSlot ? 10 : 5);
          if (typeof api.burst === 'function') {
            api.burst(rr.cx, rr.cy, popCol, oc.slot === localSlot ? 11 : 6);
          }
          if (typeof api.popup === 'function') {
            var lbl = oc.points >= PTS_ENERGY
              ? ('\u26a1+' + oc.points)
              : (oc.points >= PTS_CRYSTAL
                ? ('\u25c6+' + oc.points)
                : (oc.wasConquer ? ('FET\u0130H +' + oc.points) : ('+' + oc.points)));
            api.popup(rr.cx, rr.cy - 6, lbl, popCol);
          }
        } else if (oc.result === 'none' && oc.slot === localSlot) {
          if (st) st.streak = 0;
        }
      }

      // Local player audio + status bar update
      if (localOutcome) {
        if (localOutcome.result === 'clash') {
          statusHeadline = '\u00c7AKI\u015eMA! 0 P';
          statusSubtext = 'AYNI KARE SE\u00c7\u0130LD\u0130!';
          statusColor = '#FF3366';
          if (typeof api.shake === 'function') api.shake(3.0);
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        } else if (localOutcome.result === 'claim') {
          var lSt = slotStates[localSlot];
          var stk = lSt ? lSt.streak : 1;
          statusHeadline = localOutcome.wasConquer
            ? ('FET\u0130H! +' + localOutcome.points + ' P')
            : ('B\u00d6LGE +' + localOutcome.points + ' P');
          statusSubtext = localOutcome.points >= PTS_ENERGY
            ? 'ENERJ\u0130 ALINDI!'
            : (localOutcome.points >= PTS_CRYSTAL ? 'KR\u0130STAL ALINDI!' : 'ALAN GEN\u0130\u015eLED\u0130');
          statusColor = localOutcome.points >= PTS_ENERGY ? '#FFE600' : '#00FF9D';
          if (typeof api.shake === 'function') {
            api.shake(localOutcome.points >= PTS_CRYSTAL ? 2.2 : 1.2);
          }
          if (api.sfx) {
            if ((localOutcome.points >= PTS_CRYSTAL || stk >= 2) && typeof api.sfx.combo === 'function') {
              api.sfx.combo(Math.min(5, Math.max(1, stk)));
            } else if (typeof api.sfx.good === 'function') {
              api.sfx.good();
            }
          }
        } else {
          statusHeadline = 'S\u00dcRE DOLDU!';
          statusSubtext = 'HAMLE KA\u00c7TI (0 P)';
          statusColor = '#FF9933';
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        }
      } else if (clashList.length > 0 && api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }

      // Wave Dominance Bonus Celebration
      if (waveBonusInfo) {
        waveBonusBanner = waveBonusInfo;
        bannerFlash = 1.0;
        phase = PHASE_WAVE_BONUS;
        phaseTimer = WAVE_BONUS_DURATION;
        statusHeadline = 'B\u00d6LGE HAK\u0130M\u0130YET\u0130!';
        statusSubtext = '1.+25  2.+12 BONUS!';
        statusColor = '#FFE600';

        if (api.sfx && typeof api.sfx.win === 'function') {
          api.sfx.win();
        }
        if (typeof api.shake === 'function') {
          api.shake(3.4);
        }
        if (typeof api.burst === 'function') {
          api.burst(110, 220, '#FFE600', 14);
          api.burst(250, 220, '#00FF9D', 14);
          api.burst(180, 260, '#00F0FF', 14);
        }
      } else {
        phase = PHASE_RESOLVE;
        phaseTimer = RESOLVE_DURATION;
      }
    }

    function resolveTurnHost() {
      // Group picks by target cell
      var cellBuckets = {};
      for (var s = 0; s < activeCount; s++) {
        var picked = picks[s];
        if (picked >= 0 && picked < CELL_COUNT) {
          if (!cellBuckets[picked]) cellBuckets[picked] = [];
          cellBuckets[picked].push(s);
        }
      }

      var outcomes = [];
      var clashList = [];

      for (var i = 0; i < activeCount; i++) {
        var pCell = picks[i];
        if (pCell < 0 || pCell >= CELL_COUNT) {
          outcomes.push({ slot: i, cell: -1, result: 'none', points: 0, wasConquer: false });
          continue;
        }
        var contenders = cellBuckets[pCell] || [];
        if (contenders.length >= 2) {
          // Clash! Cell remains unchanged, 0 points
          if (clashList.indexOf(pCell) === -1) {
            clashList.push(pCell);
          }
          outcomes.push({ slot: i, cell: pCell, result: 'clash', points: 0, wasConquer: false });
        } else {
          // Sole contender claims the cell
          var targetCell = cells[pCell];
          if (!targetCell || targetCell.isHQ) {
            outcomes.push({ slot: i, cell: pCell, result: 'none', points: 0, wasConquer: false });
            continue;
          }
          var wasEnemy = targetCell.owner !== -1 && targetCell.owner !== i;
          var pts = wasEnemy ? PTS_CONQUER : getBonusPoints(targetCell.bonus);
          targetCell.owner = i;
          targetCell.bonus = BONUS_NONE;

          if (slotStates[i]) {
            slotStates[i].score += pts;
          }
          if (typeof api.addScore === 'function') {
            api.addScore(players[i].id, pts);
          }
          outcomes.push({
            slot: i,
            cell: pCell,
            result: 'claim',
            points: pts,
            wasConquer: wasEnemy
          });
        }
      }

      // Check if >=23 cells are now filled -> Dominance Bonus & Next Wave
      var occupied = countOccupiedCells();
      var waveBonusInfo = null;
      if (occupied >= WAVE_RESET_THRESHOLD) {
        waveBonusInfo = computeDominanceBonus();
        for (var f = 0; f < waveBonusInfo.first.length; f++) {
          var fSlot = waveBonusInfo.first[f].slot;
          if (slotStates[fSlot]) {
            slotStates[fSlot].score += PTS_DOMINANCE_1;
            slotStates[fSlot].scoreFlash = 0.7;
            slotStates[fSlot].scoreFlashColor = '#FFE600';
          }
          if (typeof api.addScore === 'function') {
            api.addScore(players[fSlot].id, PTS_DOMINANCE_1);
          }
        }
        for (var sc = 0; sc < waveBonusInfo.second.length; sc++) {
          var sSlot = waveBonusInfo.second[sc].slot;
          if (slotStates[sSlot]) {
            slotStates[sSlot].score += PTS_DOMINANCE_2;
            slotStates[sSlot].scoreFlash = 0.7;
            slotStates[sSlot].scoreFlashColor = '#00F0FF';
          }
          if (typeof api.addScore === 'function') {
            api.addScore(players[sSlot].id, PTS_DOMINANCE_2);
          }
        }
      } else {
        maybeRespawnMidWaveBonus();
      }

      // Broadcast authoritative resolution to Guests
      if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'resolve',
          turn: turnNumber,
          wave: waveNumber,
          outcomes: outcomes,
          clashes: clashList,
          owners: serializeOwners(),
          bonuses: serializeBonuses(),
          waveBonus: waveBonusInfo
        });
      }

      applyResolutionFeedback(outcomes, clashList, waveBonusInfo);
    }

    function startNextWaveHost() {
      waveNumber += 1;
      turnNumber += 1;
      initWaveGrid();
      beginPickTurn();

      if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'wave',
          wave: waveNumber,
          turn: turnNumber,
          owners: serializeOwners(),
          bonuses: serializeBonuses()
        });
      }
      if (api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }
    }

    // ==================== CORE LIFECYCLE METHODS ====================

    function start() {
      started = true;
      destroyed = false;
      elapsed = 0;
      currentTimeLeft = duration;
      waveNumber = 1;
      turnNumber = 1;
      rings = [];
      sparks = [];
      initStars();
      initSlotStates();
      initWaveGrid();
      beginPickTurn();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Animate floating background stars
      for (var b = 0; b < bgStars.length; b++) {
        var stBg = bgStars[b];
        stBg.y -= stBg.speed * safeDt;
        if (stBg.y < -4) {
          stBg.y = LOGICAL_H + 4;
          stBg.x = Math.floor(rng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay UI and cell animations
      if (quickBtnPress > 0) quickBtnPress = Math.max(0, quickBtnPress - safeDt * 6.5);
      if (invalidFlashTimer > 0) invalidFlashTimer = Math.max(0, invalidFlashTimer - safeDt);
      if (bannerFlash > 0) bannerFlash = Math.max(0, bannerFlash - safeDt * 1.4);

      for (var ci = 0; ci < CELL_COUNT; ci++) {
        if (cells[ci]) {
          if (cells[ci].captureAnim > 0) {
            cells[ci].captureAnim = Math.max(0, cells[ci].captureAnim - safeDt * 2.4);
          }
          if (cells[ci].clashAnim > 0) {
            cells[ci].clashAnim = Math.max(0, cells[ci].clashAnim - safeDt * 1.8);
          }
        }
      }

      // Update rings & sparks
      for (var r = rings.length - 1; r >= 0; r--) {
        var ring = rings[r];
        ring.life -= safeDt;
        var prog = 1 - Math.max(0, ring.life / ring.maxLife);
        ring.r = 10 + (ring.maxR - 10) * prog;
        if (ring.life <= 0) rings.splice(r, 1);
      }

      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var pt = sparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vy += 260 * safeDt;
        if (pt.life <= 0) sparks.splice(sp, 1);
      }

      // Sync authoritative scores & decay per-slot card animations
      for (var s = 0; s < activeCount; s++) {
        var pl = players[s];
        var sst = slotStates[s];
        if (!pl || !sst) continue;
        var apiSc = Number(pl.score) || 0;
        if (!isHost && apiSc !== sst.lastSeenApiScore) {
          if (apiSc > sst.lastSeenApiScore) {
            sst.scoreFlash = 0.4;
            sst.scoreFlashColor = '#00FF9D';
          }
          sst.score = apiSc;
        } else if (isHost && apiSc > sst.score) {
          sst.score = apiSc;
        }
        sst.lastSeenApiScore = apiSc;

        if (sst.scoreFlash > 0) sst.scoreFlash = Math.max(0, sst.scoreFlash - safeDt);
        if (sst.cardShake > 0) sst.cardShake = Math.max(0, sst.cardShake - safeDt * 3.8);
        if (sst.lockPop > 0) sst.lockPop = Math.max(0, sst.lockPop - safeDt * 4.5);
      }

      if (currentTimeLeft <= 0) return;

      // Phase state machine
      if (phase === PHASE_PICK) {
        turnTimer = Math.max(0, turnTimer - safeDt);

        if (!tickSoundPlayed && turnTimer <= 1.0 && picks[localSlot] === -1) {
          tickSoundPlayed = true;
          if (api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
        }

        // Host runs Bot AI decisions
        if (isHost) {
          for (var bi = 0; bi < activeCount; bi++) {
            var bPl = players[bi];
            var bSt = slotStates[bi];
            if (!bPl || !bPl.isBot || !bSt) continue;
            if (picks[bi] !== -1) continue;

            bSt.botThinkTimer -= safeDt;
            if (bSt.botThinkTimer <= 0) {
              var botCell = chooseSmartCellForSlot(bi, bSt.difficulty);
              if (botCell !== -1) {
                lockSlotPick(bi, botCell, false);
              }
            }
          }

          if (turnTimer <= 0) {
            resolveTurnHost();
          }
        }
      } else if (phase === PHASE_RESOLVE) {
        phaseTimer -= safeDt;
        if (phaseTimer <= 0) {
          turnNumber += 1;
          beginPickTurn();
        }
      } else if (phase === PHASE_WAVE_BONUS) {
        phaseTimer -= safeDt;
        if (phaseTimer <= 0 && isHost) {
          startNextWaveHost();
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;

      // Generous hit-box for Quick Pick button (y:448..506, x:185..350)
      if (x >= QUICK_X - 4 && x <= QUICK_X + QUICK_W + 5 &&
          y >= ACTION_Y - 4 && y <= ACTION_Y + ACTION_H + 4) {
        triggerQuickPick();
        return;
      }

      // Hit-test 5x5 Neon Grid cells with forgiving +2px margin
      if (x >= GRID_X - 3 && x <= GRID_X + GRID_SIZE * CELL_STEP_X &&
          y >= GRID_Y - 3 && y <= GRID_Y + GRID_SIZE * CELL_STEP_Y) {
        var col = Math.floor((x - GRID_X + 2) / CELL_STEP_X);
        var row = Math.floor((y - GRID_Y + 2) / CELL_STEP_Y);
        if (col >= 0 && col < GRID_SIZE && row >= 0 && row < GRID_SIZE) {
          var cellIdx = row * GRID_SIZE + col;
          cursorActive = false;
          handleLocalPickCell(cellIdx);
        }
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;

      if (isHost) {
        // Host receives Guest picks
        if (action.type === 'pick' && currentTimeLeft > 0) {
          var gSlot = findSlotByPlayerId(playerId);
          var gCell = Number(action.cell);
          if (gSlot !== -1 && gSlot !== localSlot && !isNaN(gCell)) {
            lockSlotPick(gSlot, Math.floor(gCell), false);
          }
        }
      } else {
        // Guest receives Host sync events
        if (action.type === 'lock') {
          if (typeof action.turn === 'number' && action.turn > turnNumber && phase === PHASE_RESOLVE) {
            turnNumber = action.turn;
            beginPickTurn();
          }
          var lSlot = Number(action.slot);
          if (lSlot >= 0 && lSlot < activeCount) {
            lockedSlots[lSlot] = true;
            if (slotStates[lSlot]) slotStates[lSlot].lockPop = 1.0;
          }
        } else if (action.type === 'resolve') {
          if (typeof action.turn === 'number') turnNumber = action.turn;
          if (typeof action.wave === 'number') waveNumber = action.wave;
          applyBoardSnapshot(action.owners, action.bonuses);
          applyResolutionFeedback(
            Array.isArray(action.outcomes) ? action.outcomes : [],
            Array.isArray(action.clashes) ? action.clashes : [],
            action.waveBonus || null
          );
        } else if (action.type === 'wave') {
          if (typeof action.wave === 'number') waveNumber = action.wave;
          if (typeof action.turn === 'number') turnNumber = action.turn;
          initWaveGrid();
          applyBoardSnapshot(action.owners, action.bonuses);
          beginPickTurn();
          if (api.sfx && typeof api.sfx.start === 'function') {
            api.sfx.start();
          }
        }
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;

      if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        cursorActive = true;
        if (cursorCell < 0) cursorCell = CORNER_CELLS[localSlot];
        var rUp = Math.max(0, Math.floor(cursorCell / GRID_SIZE) - 1);
        cursorCell = rUp * GRID_SIZE + (cursorCell % GRID_SIZE);
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        cursorActive = true;
        if (cursorCell < 0) cursorCell = CORNER_CELLS[localSlot];
        var rDn = Math.min(GRID_SIZE - 1, Math.floor(cursorCell / GRID_SIZE) + 1);
        cursorCell = rDn * GRID_SIZE + (cursorCell % GRID_SIZE);
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        cursorActive = true;
        if (cursorCell < 0) cursorCell = CORNER_CELLS[localSlot];
        var cLt = Math.max(0, (cursorCell % GRID_SIZE) - 1);
        cursorCell = Math.floor(cursorCell / GRID_SIZE) * GRID_SIZE + cLt;
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        cursorActive = true;
        if (cursorCell < 0) cursorCell = CORNER_CELLS[localSlot];
        var cRt = Math.min(GRID_SIZE - 1, (cursorCell % GRID_SIZE) + 1);
        cursorCell = Math.floor(cursorCell / GRID_SIZE) * GRID_SIZE + cRt;
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      } else if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        if (phase !== PHASE_PICK || picks[localSlot] !== -1) return;
        var validInfo = getValidTargets(localSlot);
        if (cursorActive && findTargetInfo(validInfo, cursorCell)) {
          handleLocalPickCell(cursorCell);
        } else {
          triggerQuickPick();
        }
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx) {
      var halfH = Math.round(LOGICAL_H / 2);
      pxDitherBand(ctx, 0, 0, LOGICAL_W, halfH, '#121024', '#1B1936');
      pxDitherBand(ctx, 0, halfH, LOGICAL_W, LOGICAL_H - halfH, '#1B1936', '#121024');

      // Subtle tactical neon grid lines
      ctx.fillStyle = 'rgba(0, 255, 157, 0.035)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }

      // Drifting 32-bit cyber dust pixels
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(animTime * 3.2 + st.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }
      ctx.globalAlpha = 1;
    }

    function renderTopBand(ctx) {
      var isUrgent = phase === PHASE_PICK && turnTimer <= 1.0 && picks[localSlot] === -1;
      var borderCol = isUrgent
        ? ((Math.floor(animTime * 14) % 2 === 0) ? '#FF3366' : '#FFE600')
        : '#00FF9D';

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#1B1E38', borderCol, '#090A14');

      // Decorative corner pixel LEDs
      ctx.fillStyle = borderCol;
      ctx.fillRect(TOP_X + 4, TOP_Y + 4, 3, 3);
      ctx.fillRect(TOP_X + TOP_W - 7, TOP_Y + 4, 3, 3);

      // Vertical section dividers
      ctx.fillStyle = '#2F3866';
      ctx.fillRect(114, TOP_Y + 9, 2, TOP_H - 18);
      ctx.fillRect(244, TOP_Y + 9, 2, TOP_H - 18);

      // LEFT SECTION (x:14..113, cx:63): Wave, Turn counter & Map Fill
      drawText(ctx, 'HAR\u0130TA #' + waveNumber, 63, TOP_Y + 15, 8.5, '#00F0FF', 'center', '#090A14');
      drawText(ctx, 'HAMLE #' + turnNumber, 63, TOP_Y + 34, 11.5, '#FFE600', 'center', '#090A14');
      var occ = countOccupiedCells();
      drawText(ctx, 'DOLU: ' + occ + '/25', 63, TOP_Y + 53, 8, occ >= 19 ? '#FF9933' : '#96A6D6', 'center', '#090A14');

      // CENTER SECTION (x:116..243, cx:180): Simultaneous Turn Timer Bar
      var phaseLbl = phase === PHASE_WAVE_BONUS
        ? 'HAK\u0130M\u0130YET!'
        : (phase === PHASE_RESOLVE ? '\u00c7\u00d6Z\u00dcMLEN\u0130YOR' : 'SE\u00c7\u0130M TURU');
      var phaseCol = phase === PHASE_WAVE_BONUS
        ? '#FFE600'
        : (phase === PHASE_RESOLVE ? '#00F0FF' : (isUrgent ? '#FF3366' : '#E8EEFF'));
      drawText(ctx, phaseLbl, 180, TOP_Y + 15, 8.5, phaseCol, 'center', '#090A14');

      var barX = 124;
      var barY = TOP_Y + 26;
      var barW = 112;
      var barH = 16;
      ctx.fillStyle = '#121024';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#3B467A';
      ctx.fillRect(barX, barY, barW, 1);
      ctx.fillRect(barX, barY + barH - 1, barW, 1);
      ctx.fillRect(barX, barY, 1, barH);
      ctx.fillRect(barX + barW - 1, barY, 1, barH);

      var ratio = phase === PHASE_PICK
        ? clamp(turnTimer / TURN_DURATION, 0, 1)
        : (phase === PHASE_WAVE_BONUS
          ? clamp(phaseTimer / WAVE_BONUS_DURATION, 0, 1)
          : clamp(phaseTimer / RESOLVE_DURATION, 0, 1));

      var fillCol = phase === PHASE_WAVE_BONUS
        ? '#FFE600'
        : (phase === PHASE_RESOLVE
          ? '#00F0FF'
          : (ratio > 0.5 ? '#00FF9D' : (ratio > 0.28 ? '#FFE600' : '#FF3366')));

      var innerW = Math.round((barW - 4) * ratio);
      if (innerW > 0) {
        ctx.fillStyle = fillCol;
        ctx.fillRect(barX + 2, barY + 2, innerW, barH - 4);
        // Pixel highlight top strip
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(barX + 2, barY + 2, innerW, 3);
      }

      var timerTxt = phase === PHASE_PICK
        ? (turnTimer.toFixed(1) + 's')
        : (phase === PHASE_WAVE_BONUS ? 'YEN\u0130!' : 'A\u00c7ILDI');
      drawText(ctx, timerTxt, 180, barY + barH / 2 + 0.5, 9, '#FFFFFF', 'center', '#090A14');

      var lockedCnt = countLockedPlayers();
      drawText(
        ctx,
        'SE\u00c7EN: ' + lockedCnt + '/' + activeCount,
        180,
        TOP_Y + 53,
        8,
        lockedCnt >= activeCount ? '#00FF9D' : '#96A6D6',
        'center',
        '#090A14'
      );

      // RIGHT SECTION (x:246..346, cx:296): Local Player Territory Counter
      var localCells = countSlotCells(localSlot);
      var localCol = getPlayerColor(players[localSlot], localSlot);
      drawText(ctx, 'B\u00d6LGE:', 296, TOP_Y + 15, 8.5, '#96A6D6', 'center', '#090A14');
      drawText(ctx, localCells + ' KARE', 296, TOP_Y + 34, 11.5, localCol, 'center', '#090A14');

      // Show local territory rank
      var tRank = 1;
      for (var rs = 0; rs < activeCount; rs++) {
        if (rs !== localSlot && countSlotCells(rs) > localCells) {
          tRank++;
        }
      }
      drawText(
        ctx,
        'ALAN #' + tRank,
        296,
        TOP_Y + 53,
        8,
        tRank === 1 ? '#FFE600' : '#96A6D6',
        'center',
        '#090A14'
      );
    }

    function drawDashedPixelBorder(ctx, x, y, w, h, color, dashOffset) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      var step = 10;
      var dash = 6;
      var off = Math.round(dashOffset) % step;
      ctx.fillStyle = color;
      for (var tx = -off; tx < rw; tx += step) {
        var sx0 = Math.max(0, tx);
        var sx1 = Math.min(rw, tx + dash);
        if (sx1 > sx0) {
          ctx.fillRect(rx + sx0, ry, sx1 - sx0, 2);
          ctx.fillRect(rx + rw - sx1, ry + rh - 2, sx1 - sx0, 2);
        }
      }
      for (var ty = -off; ty < rh; ty += step) {
        var sy0 = Math.max(0, ty);
        var sy1 = Math.min(rh, ty + dash);
        if (sy1 > sy0) {
          ctx.fillRect(rx + rw - 2, ry + sy0, 2, sy1 - sy0);
          ctx.fillRect(rx, ry + rh - sy1, 2, sy1 - sy0);
        }
      }
    }

    function renderGrid(ctx) {
      // Recessed neon board frame (x:11..349, y:85..443)
      drawBox(ctx, 11, 85, 338, 358, '#121024', '#2C3666', '#121024');
      pxTileTexture(ctx, 13, 87, 334, 354, 'stone', '#121024');

      // Subtle neon corner accents on board frame
      ctx.fillStyle = '#00FF9D';
      ctx.fillRect(11, 85, 10, 2);
      ctx.fillRect(11, 85, 2, 10);
      ctx.fillRect(339, 85, 10, 2);
      ctx.fillRect(347, 85, 2, 10);
      ctx.fillRect(11, 441, 10, 2);
      ctx.fillRect(11, 433, 2, 10);
      ctx.fillRect(339, 441, 10, 2);
      ctx.fillRect(347, 433, 2, 10);

      var localValidInfo = (phase === PHASE_PICK && picks[localSlot] === -1)
        ? getValidTargets(localSlot)
        : { targets: [], mode: 'expand' };
      var validMap = {};
      for (var vi = 0; vi < localValidInfo.targets.length; vi++) {
        validMap[localValidInfo.targets[vi].cell] = localValidInfo.targets[vi];
      }

      var localCol = getPlayerColor(players[localSlot], localSlot);
      var dashPhase = (animTime * 28) % 20;

      for (var i = 0; i < CELL_COUNT; i++) {
        var cell = cells[i];
        if (!cell) continue;
        var rect = cellRect(i);
        var validTarget = validMap[i] || null;
        var isLocalLockedCell = (phase === PHASE_PICK && picks[localSlot] === i);
        var isInvalidFlash = (invalidFlashCell === i && invalidFlashTimer > 0);

        // Slight shake offset during clash animation
        var ox = 0;
        var oy = 0;
        if (cell.clashAnim > 0) {
          ox = Math.round(Math.sin(animTime * 68) * 3 * cell.clashAnim);
          oy = Math.round(Math.cos(animTime * 54) * 2 * cell.clashAnim);
        }

        var cx = rect.x + ox;
        var cy = rect.y + oy;

        // 1. Base cell fill & border
        var fillCol = '#171B36';
        var borderCol = '#2A335E';
        var ownerCol = null;

        if (cell.owner !== -1) {
          ownerCol = getPlayerColor(players[cell.owner], cell.owner);
          fillCol = cell.isHQ ? getSlotMidFill(cell.owner) : getSlotDarkFill(cell.owner);
          borderCol = ownerCol;
        } else if (validTarget) {
          fillCol = '#1B2542';
          borderCol = '#3A4A7C';
        }

        if (isInvalidFlash) {
          borderCol = '#FF3366';
          fillCol = '#3D1528';
        }

        // Shadow base
        ctx.fillStyle = '#080914';
        ctx.fillRect(cx + 2, cy + 2, CELL_W, CELL_H);

        // Main pixel block
        ctx.fillStyle = borderCol;
        ctx.fillRect(cx, cy, CELL_W, CELL_H);
        ctx.fillStyle = fillCol;
        ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);

        // Inner pixel bevel & texture
        if (cell.owner !== -1) {
          // Owner neon top glow bar + inner colored tint
          ctx.fillStyle = hexToRgba(ownerCol, cell.isHQ ? 0.34 : 0.20);
          ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);
          ctx.fillStyle = hexToRgba(ownerCol, 0.72);
          ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, 3);
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(cx + 3, cy + 5, CELL_W - 6, 2);

          // Tiny corner badge showing slot identity
          ctx.fillStyle = ownerCol;
          ctx.fillRect(cx + 4, cy + CELL_H - 7, 4, 3);
          ctx.fillRect(cx + CELL_W - 8, cy + CELL_H - 7, 4, 3);

          if (cell.isHQ) {
            // HQ Crown emblem + glowing Bayer radial dither aura & contact shadow
            pxDitherRadial(ctx, Math.round(cx + CELL_W / 2), Math.round(cy + 26), 24, ownerCol, 0.24);
            pxContactShadow(ctx, Math.round(cx + CELL_W / 2), Math.round(cy + 38), 16, 4);
            drawSpriteGrid(ctx, SPRITE_HQ_CROWN, cx + 14, cy + 12, 3);
            drawText(
              ctx,
              cell.owner === localSlot ? 'SEN \u00dcS' : '\u00dcS',
              cx + CELL_W / 2,
              cy + 51,
              9,
              '#FFE600',
              'center',
              '#090A14'
            );
          } else {
            // Normal captured territory emblem: crisp geometric neon diamond + owner initial
            var pObj = players[cell.owner];
            var tag = pObj && pObj.isLocal ? 'SEN' : truncateName(pObj ? pObj.name : ('P' + (cell.owner + 1)), 3).toUpperCase();
            ctx.fillStyle = hexToRgba(ownerCol, 0.25);
            ctx.fillRect(cx + 17, cy + 17, 28, 28);
            ctx.strokeStyle = hexToRgba(ownerCol, 0.65);
            ctx.lineWidth = 2;
            ctx.strokeRect(cx + 18, cy + 18, 26, 26);
            drawText(ctx, tag, cx + CELL_W / 2, cy + 32, 9.5, '#FFFFFF', 'center', '#090A14');
          }
        } else {
          // Empty tile subtle inner tech corners
          ctx.fillStyle = '#242B52';
          ctx.fillRect(cx + 5, cy + 5, 3, 3);
          ctx.fillRect(cx + CELL_W - 8, cy + 5, 3, 3);
          ctx.fillRect(cx + 5, cy + CELL_H - 8, 3, 3);
          ctx.fillRect(cx + CELL_W - 8, cy + CELL_H - 8, 3, 3);
        }

        // 2. Bonus Icons on empty cells (Energy Core +20 / Crystal +15)
        if (cell.owner === -1 && cell.bonus === BONUS_ENERGY) {
          var eDens = 0.18 + 0.10 * Math.sin(animTime * 6 + cell.pulsePhase);
          pxDitherRadial(ctx, Math.round(cx + CELL_W / 2), Math.round(cy + 24), 22, '#FFE600', eDens);
          pxContactShadow(ctx, Math.round(cx + CELL_W / 2), Math.round(cy + 39), 13, 4);
          var bobE = Math.round(Math.sin(animTime * 5 + cell.pulsePhase) * 1.5);
          drawSpriteGrid(ctx, SPRITE_ENERGY, cx + 18, cy + 8 + bobE, 2.5);
          // +20 pill badge
          ctx.fillStyle = '#121024';
          ctx.fillRect(cx + 12, cy + 44, 38, 15);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(cx + 13, cy + 45, 36, 13);
          drawText(ctx, '+20', cx + CELL_W / 2, cy + 52, 9.5, '#121024', 'center', null);
        } else if (cell.owner === -1 && cell.bonus === BONUS_CRYSTAL) {
          var cDens = 0.18 + 0.10 * Math.sin(animTime * 5 + cell.pulsePhase);
          pxDitherRadial(ctx, Math.round(cx + CELL_W / 2), Math.round(cy + 24), 22, '#00F0FF', cDens);
          pxContactShadow(ctx, Math.round(cx + CELL_W / 2), Math.round(cy + 39), 13, 4);
          var bobC = Math.round(Math.sin(animTime * 4.5 + cell.pulsePhase) * 1.5);
          drawSpriteGrid(ctx, SPRITE_CRYSTAL, cx + 17, cy + 9 + bobC, 2.5);
          // +15 pill badge
          ctx.fillStyle = '#121024';
          ctx.fillRect(cx + 12, cy + 44, 38, 15);
          ctx.fillStyle = '#00F0FF';
          ctx.fillRect(cx + 13, cy + 45, 36, 13);
          drawText(ctx, '+15', cx + CELL_W / 2, cy + 52, 9.5, '#121024', 'center', null);
        }

        // 3. Valid Target Dashed Neon Highlight (for local player)
        if (validTarget) {
          var isConq = validTarget.type === 'conquer';
          var vCol = isConq ? '#FF9933' : localCol;
          var glowAlpha = 0.12 + 0.08 * Math.sin(animTime * 8 + i);
          ctx.fillStyle = hexToRgba(vCol, glowAlpha);
          ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);
          drawDashedPixelBorder(ctx, cx, cy, CELL_W, CELL_H, vCol, dashPhase);

          // Show point hint if empty normal cell or conquest target
          if (isConq) {
            drawSpriteGrid(ctx, SPRITE_CONQUER, cx + 4, cy + 4, 1.8);
            ctx.fillStyle = '#090A14';
            ctx.fillRect(cx + 12, cy + 45, 38, 14);
            ctx.fillStyle = '#FF9933';
            ctx.fillRect(cx + 13, cy + 46, 36, 12);
            drawText(ctx, '+12', cx + CELL_W / 2, cy + 52.5, 9, '#090A14', 'center', null);
          } else if (cell.bonus === BONUS_NONE) {
            drawText(
              ctx,
              '+10',
              cx + CELL_W / 2,
              cy + CELL_H / 2,
              11,
              vCol,
              'center',
              '#090A14'
            );
          }
        }

        // 4. Local Locked Pick Highlight
        if (isLocalLockedCell) {
          ctx.fillStyle = hexToRgba(localCol, 0.24);
          ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(cx + 1, cy + 1, CELL_W - 2, CELL_H - 2);
          ctx.strokeStyle = localCol;
          ctx.lineWidth = 2;
          ctx.strokeRect(cx + 4, cy + 4, CELL_W - 8, CELL_H - 8);

          // Small lock badge at top-right of chosen cell
          ctx.fillStyle = '#090A14';
          ctx.fillRect(cx + CELL_W - 21, cy + 3, 18, 18);
          drawSpriteGrid(ctx, SPRITE_LOCK, cx + CELL_W - 19, cy + 4, 1.5);
        }

        // 5. Keyboard navigation cursor brackets
        if (cursorActive && cursorCell === i && phase === PHASE_PICK && picks[localSlot] === -1) {
          ctx.fillStyle = '#FFE600';
          var bLen = 10;
          // Top-left
          ctx.fillRect(cx - 1, cy - 1, bLen, 3);
          ctx.fillRect(cx - 1, cy - 1, 3, bLen);
          // Top-right
          ctx.fillRect(cx + CELL_W - bLen + 1, cy - 1, bLen, 3);
          ctx.fillRect(cx + CELL_W - 2, cy - 1, 3, bLen);
          // Bottom-left
          ctx.fillRect(cx - 1, cy + CELL_H - 2, bLen, 3);
          ctx.fillRect(cx - 1, cy + CELL_H - bLen + 1, 3, bLen);
          // Bottom-right
          ctx.fillRect(cx + CELL_W - bLen + 1, cy + CELL_H - 2, bLen, 3);
          ctx.fillRect(cx + CELL_W - 2, cy + CELL_H - bLen + 1, 3, bLen);
        }

        // 6. Capture Flash Animation
        if (cell.captureAnim > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, ' + (cell.captureAnim * 0.55).toFixed(3) + ')';
          ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);
        }

        // 7. Clash Overlay Animation (ÇAKIŞMA!)
        if (cell.clashAnim > 0) {
          ctx.fillStyle = 'rgba(255, 51, 102, ' + (cell.clashAnim * 0.42).toFixed(3) + ')';
          ctx.fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4);
          ctx.strokeStyle = '#FFE600';
          ctx.lineWidth = 3;
          ctx.strokeRect(cx + 1, cy + 1, CELL_W - 2, CELL_H - 2);
          drawSpriteGrid(ctx, SPRITE_CLASH, cx + 14, cy + 16, 3);
        }
      }

      // Wave Dominance Bonus Overlay Banner over Map
      if (phase === PHASE_WAVE_BONUS && waveBonusBanner) {
        var bx = 26;
        var by = 180;
        var bw = 308;
        var bh = 166;
        var bBorder = (Math.floor(animTime * 12) % 2 === 0) ? '#FFE600' : '#00FF9D';
        drawBox(ctx, bx, by, bw, bh, '#13162D', bBorder, '#06070F');

        ctx.fillStyle = '#FFE600';
        ctx.fillRect(bx + 2, by + 2, bw - 4, 4);

        drawText(ctx, 'B\u00d6LGE HAK\u0130M\u0130YET\u0130!', 180, by + 24, 14, '#FFE600', 'center', '#090A14');
        drawText(ctx, 'HAR\u0130TA #' + waveNumber + ' TAMAMLANDI', 180, by + 44, 9, '#00F0FF', 'center', '#090A14');

        // 1st place row (+25)
        var firstNames = [];
        var firstCells = 0;
        for (var fi = 0; fi < waveBonusBanner.first.length; fi++) {
          firstNames.push(waveBonusBanner.first[fi].name);
          firstCells = waveBonusBanner.first[fi].cells;
        }
        drawBox(ctx, bx + 14, by + 58, bw - 28, 34, '#2A2510', '#FFE600', '#090A14');
        drawText(
          ctx,
          '1. ' + firstNames.join('&') + ' (' + firstCells + ' KARE)',
          bx + 24,
          by + 75,
          9.5,
          '#FFFFFF',
          'left',
          '#090A14'
        );
        drawText(ctx, '+25', bx + bw - 26, by + 75, 12, '#FFE600', 'right', '#090A14');

        // 2nd place row (+12)
        if (waveBonusBanner.second && waveBonusBanner.second.length > 0) {
          var secNames = [];
          var secCells = 0;
          for (var si = 0; si < waveBonusBanner.second.length; si++) {
            secNames.push(waveBonusBanner.second[si].name);
            secCells = waveBonusBanner.second[si].cells;
          }
          drawBox(ctx, bx + 14, by + 98, bw - 28, 34, '#112536', '#00F0FF', '#090A14');
          drawText(
            ctx,
            '2. ' + secNames.join('&') + ' (' + secCells + ' KARE)',
            bx + 24,
            by + 115,
            9.5,
            '#E6F8FF',
            'left',
            '#090A14'
          );
          drawText(ctx, '+12', bx + bw - 26, by + 115, 12, '#00F0FF', 'right', '#090A14');
        }

        drawText(
          ctx,
          'YEN\u0130 HAR\u0130TA #' + (waveNumber + 1) + ' BA\u015eLIYOR...',
          180,
          by + 149,
          9,
          '#00FF9D',
          'center',
          '#090A14'
        );
      }
    }

    function renderActionBand(ctx) {
      // Left Status Box (x:15..183, y:452..502)
      drawBox(ctx, STATUS_X, ACTION_Y, STATUS_W, ACTION_H, '#1B1E38', statusColor, '#090A14');
      ctx.fillStyle = statusColor;
      ctx.fillRect(STATUS_X + 2, ACTION_Y + 2, 4, ACTION_H - 4);

      drawText(ctx, statusHeadline, STATUS_X + STATUS_W / 2 + 2, ACTION_Y + 18, 8.5, statusColor, 'center', '#090A14');
      drawText(ctx, statusSubtext, STATUS_X + STATUS_W / 2 + 2, ACTION_Y + 35, 7.5, '#D5DEF8', 'center', '#090A14');

      // Right Quick Pick Button (x:189..345, y:452..502)
      var canPick = phase === PHASE_PICK && picks[localSlot] === -1 && currentTimeLeft > 0;
      var pressOff = Math.round(quickBtnPress * 3);
      var btnY = ACTION_Y + pressOff;

      if (canPick) {
        var pulse = 0.5 + 0.5 * Math.sin(animTime * 9);
        var bBorder = pulse > 0.5 ? '#00FF9D' : '#FFE600';
        drawBox(ctx, QUICK_X, btnY, QUICK_W, ACTION_H - pressOff, '#0E3B2C', bBorder, '#070A12');
        // Top tactile neon bevel
        ctx.fillStyle = 'rgba(0, 255, 157, 0.25)';
        ctx.fillRect(QUICK_X + 3, btnY + 3, QUICK_W - 6, 7);
        drawText(ctx, 'HIZLI HAMLE SE\u00c7!', QUICK_X + QUICK_W / 2, btnY + 19, 8.5, '#FFFFFF', 'center', '#090A14');
        drawText(ctx, 'EN \u0130Y\u0130 KOM\u015eU KARE', QUICK_X + QUICK_W / 2, btnY + 35, 7, '#00FF9D', 'center', '#090A14');
      } else {
        var lockedFill = picks[localSlot] !== -1 ? '#172936' : '#181B30';
        var lockedBorder = picks[localSlot] !== -1 ? '#00F0FF' : '#3A4478';
        drawBox(ctx, QUICK_X, ACTION_Y, QUICK_W, ACTION_H, lockedFill, lockedBorder, '#090A14');
        var lbl = picks[localSlot] !== -1 ? 'HAMLE K\u0130L\u0130TL\u0130' : 'TUR A\u00c7ILIYOR';
        var sub = picks[localSlot] !== -1 ? 'BEKLEN\u0130YOR...' : 'HAZIRLAN!';
        drawText(ctx, lbl, QUICK_X + QUICK_W / 2, ACTION_Y + 19, 8.5, lockedBorder, 'center', '#090A14');
        drawText(ctx, sub, QUICK_X + QUICK_W / 2, ACTION_Y + 35, 7.5, '#96A6D6', 'center', '#090A14');
      }
    }

    function renderPlayerCards(ctx) {
      // Compute live score rankings
      var sorted = [];
      for (var r = 0; r < activeCount; r++) {
        sorted.push({
          slot: r,
          score: slotStates[r] ? slotStates[r].score : 0
        });
      }
      sorted.sort(function (a, b) { return b.score - a.score; });
      var rankBySlot = {};
      for (var rk = 0; rk < sorted.length; rk++) {
        rankBySlot[sorted[rk].slot] = rk + 1;
      }

      for (var i = 0; i < activeCount; i++) {
        var pl = players[i];
        var st = slotStates[i];
        if (!pl || !st) continue;

        var shakeX = st.cardShake > 0 ? Math.round(Math.sin(animTime * 60) * 3 * st.cardShake) : 0;
        var cx = CARD_START_X + i * (CARD_W + CARD_GAP) + shakeX;
        var cy = CARDS_Y;
        var midX = cx + CARD_W / 2;
        var pColor = getPlayerColor(pl, i);
        var isLocked = lockedSlots[i];
        var rank = rankBySlot[i] || (i + 1);
        var cellCnt = countSlotCells(i);

        var cardBorder = st.scoreFlash > 0
          ? st.scoreFlashColor
          : (isLocked ? '#00FF9D' : (pl.isLocal ? pColor : '#3A4478'));
        var cardFill = pl.isLocal ? '#1E2344' : '#1B1E38';

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top owner neon accent bar
        ctx.fillStyle = pColor;
        ctx.fillRect(cx + 2, cy + 2, CARD_W - 4, 3);

        // Row 1 (y:524): Rank + full short name (up to 7 chars without clipping)
        var rankCol = rank === 1 ? '#FFE600' : (rank === 2 ? '#00F0FF' : '#96A6D6');
        drawText(ctx, '#' + rank, cx + 6, cy + 13, 7, rankCol, 'left', '#090A14');
        var dispName = pl.isLocal ? 'SEN' : truncateName(pl.name, 7);
        drawText(ctx, dispName, cx + CARD_W - 5, cy + 13, 7, pl.isLocal ? '#FFE600' : '#F4F6FF', 'right', '#090A14');

        // Row 2 (y:534..564): Player Avatar + Lock Indicator Badge
        var avSize = 30;
        var avX = Math.round(midX - avSize / 2) - 5;
        var avY = Math.round(cy + 22);
        ctx.fillStyle = pColor;
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        ctx.fillStyle = '#121024';
        ctx.fillRect(avX - 1, avY - 1, avSize + 2, avSize + 2);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, avX, avY, avSize);
        }

        // Lock status badge to the right of avatar
        var lockX = cx + CARD_W - 21;
        var lockY = avY + 5;
        if (isLocked) {
          var popOffset = Math.round(st.lockPop * 3);
          ctx.fillStyle = '#090A14';
          ctx.fillRect(lockX - 2, lockY - 2 - popOffset, 18, 20);
          drawSpriteGrid(ctx, SPRITE_LOCK, lockX, lockY - popOffset, 1.55);
        } else if (phase === PHASE_PICK) {
          // Animated thinking dots
          var dotStep = Math.floor(animTime * 4 + i) % 3;
          ctx.fillStyle = '#0E1226';
          ctx.fillRect(lockX - 2, lockY + 3, 18, 11);
          for (var d = 0; d < 3; d++) {
            ctx.fillStyle = d === dotStep ? pColor : '#3D4878';
            ctx.fillRect(lockX + 1 + d * 5, lockY + 7, 3, 3);
          }
        }

        // Row 3 (y:575): Territory Count (X KARE)
        ctx.fillStyle = pColor;
        ctx.fillRect(cx + 7, cy + 60, 6, 6);
        drawText(ctx, cellCnt + ' KARE', midX + 4, cy + 64, 8.5, pColor, 'center', '#090A14');

        // Row 4 (y:596): Live Score
        var scCol = st.scoreFlash > 0 ? st.scoreFlashColor : '#FFFFFF';
        drawText(ctx, String(st.score), midX, cy + 84, 13.5, scCol, 'center', '#090A14');

        // Bottom Territory Fill Bar (y:613..619)
        var barW = CARD_W - 14;
        var bx = cx + 7;
        var by = cy + 100;
        ctx.fillStyle = '#0B0D1C';
        ctx.fillRect(bx, by, barW, 6);
        var shareRatio = clamp(cellCnt / 12, 0, 1);
        ctx.fillStyle = pColor;
        ctx.fillRect(bx + 1, by + 1, Math.round((barW - 2) * shareRatio), 4);
      }
    }

    function renderEffects(ctx) {
      // Expanding stepped pixel shock rings
      for (var r = 0; r < rings.length; r++) {
        var ring = rings[r];
        var alpha = clamp(ring.life / ring.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        pxStrokeCircle(ctx, Math.round(ring.x), Math.round(ring.y), Math.round(ring.r), ring.color, ring.thickness);
        ctx.restore();
      }

      // Pixel sparks
      for (var s = 0; s < sparks.length; s++) {
        var sp = sparks[s];
        var spA = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.globalAlpha = spA;
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;
    }

    function render(ctx) {
      if (destroyed) return;
      ctx.imageSmoothingEnabled = false;
      if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
        window.PixelArt.enforceCrisp(ctx);
      }
      renderBackground(ctx);
      renderTopBand(ctx);
      renderGrid(ctx);
      renderActionBand(ctx);
      renderPlayerCards(ctx);
      renderEffects(ctx);
    }

    function destroy() {
      destroyed = true;
      rings = [];
      sparks = [];
      bgStars = [];
      cells = [];
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onRemoteAction: onRemoteAction,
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
      duration: GAME_DURATION,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
