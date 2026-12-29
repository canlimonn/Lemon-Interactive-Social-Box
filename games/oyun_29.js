/* Lemon Interactive - Social Box
 * Mini Game 29: Balon Şişirme (Strateji - Lunapark Risk & Ödül)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'balon-sisirme';
  var GAME_NUMBER = '29';
  var GAME_TITLE = 'Balon \u015ei\u015firme';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 35;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = 'Bas\u0131l\u0131 tutup balonu \u015fi\u015fir, patlamadan b\u0131rak\u0131p puan\u0131 kilitle!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var TOTAL_ROUNDS = 4;
  var PUMP_DURATION = 6.75;
  var REVEAL_DURATION = 1.75;
  var EARLY_END_DELAY = 0.35;
  var BIGGEST_BONUS = 15;
  var MAX_BASE_POINTS = 50;

  // Layout bounds (strictly inside x:[10..350], y:[8..630])
  var BANNER_RECT = { x: 10, y: 10, w: 340, h: 58 };
  var STAGE_RECT = { x: 10, y: 74, w: 340, h: 434 };
  var RIVAL_AREA = { x: 18, y: 104, w: 324, h: 108 };
  var HERO_AREA = { x: 18, y: 218, w: 324, h: 200 };
  var PUMP_BTN = { x: 18, y: 424, w: 220, h: 74 };
  var LOCK_BTN = { x: 246, y: 424, w: 96, h: 74 };
  var HERO_BALLOON_HIT = { x: 96, y: 222, w: 158, h: 192 };

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_X0 = 10;
  var CARD_STEP = 86;

  // Color palette (32-bit Modern Pixel Art)
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_CARD = '#1B1E38';
  var COL_BORDER = '#3E4782';
  var COL_GOLD = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_WHITE = '#F4F6FF';

  var BALLOON_THEMES = [
    { main: '#FFE600', shade: '#C99B00', hi: '#FFF9B8', dark: '#5C4400' },
    { main: '#00F0FF', shade: '#0099B8', hi: '#C4FCFF', dark: '#004252' },
    { main: '#FF3366', shade: '#B51742', hi: '#FFB3C7', dark: '#540A1E' },
    { main: '#00FF9D', shade: '#00A868', hi: '#C2FFE7', dark: '#004A2E' }
  ];

  var MARQUEE_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D', '#FF9933', '#B366FF'];

  function getBoxHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      return window.LemonBox.drawPixelBox;
    }
    return function (ctx, x, y, w, h, fill, border, shadow) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      if (shadow) {
        ctx.fillStyle = shadow;
        ctx.fillRect(rx + 2, ry + 4, rw, rh);
      }
      ctx.fillStyle = border || COL_BORDER;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = fill || COL_CARD;
      ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    };
  }

  function getTextHelper() {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      return window.LemonBox.drawPixelText;
    }
    return function (ctx, text, x, y, size, color, align, outlineColor) {
      var px = Math.round(size || 14);
      ctx.save();
      ctx.font = '900 ' + px + 'px monospace';
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      if (outlineColor) {
        ctx.fillStyle = outlineColor;
        ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
      }
      ctx.fillStyle = color || COL_WHITE;
      ctx.fillText(String(text), Math.round(x), Math.round(y));
      ctx.restore();
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function sizeToPoints(size) {
    if (size <= 0) return 0;
    var norm = clamp(size / 100, 0, 1);
    var pts = Math.round(MAX_BASE_POINTS * Math.pow(norm, 1.12));
    if (size >= 2 && pts < 1) pts = 1;
    return clamp(pts, 0, MAX_BASE_POINTS);
  }

  function getBalloonTheme(slotIndex, playerColor) {
    var idx = Math.abs(slotIndex || 0) % BALLOON_THEMES.length;
    if (playerColor) {
      for (var i = 0; i < BALLOON_THEMES.length; i++) {
        if (BALLOON_THEMES[i].main.toUpperCase() === String(playerColor).toUpperCase()) {
          return BALLOON_THEMES[i];
        }
      }
    }
    return BALLOON_THEMES[idx];
  }

  // Generate 4 distinct thresholds in [45..100] spread across risk bands
  function generateRoundThresholds(rngFn) {
    var bands = [
      [46, 58],
      [59, 72],
      [73, 86],
      [87, 99]
    ];
    var vals = [];
    var i;
    for (i = 0; i < bands.length; i++) {
      var lo = bands[i][0];
      var hi = bands[i][1];
      vals.push(lo + Math.floor(rngFn() * (hi - lo + 1)));
    }
    // Fisher-Yates shuffle so players never predict low-to-high progression
    for (i = vals.length - 1; i > 0; i--) {
      var j = Math.floor(rngFn() * (i + 1));
      var tmp = vals[i];
      vals[i] = vals[j];
      vals[j] = tmp;
    }
    return vals;
  }

  // Draw crisp 32-bit pixel crown icon centered at (cx, cy)
  function drawPixelCrown(ctx, cx, cy, scale, color) {
    var s = scale || 2;
    var x0 = Math.round(cx - 5.5 * s);
    var y0 = Math.round(cy - 3.5 * s);
    var rows = [
      'K...KKK...K',
      'KY..KYK..YK',
      'KYYKYYYKYYK',
      'KYYYYYYYYYK',
      'KYRYYGYYRYK',
      'KSSSSSSSSSK',
      '.KKKKKKKKK.'
    ];
    var pal = {
      K: COL_BG,
      Y: color || COL_GOLD,
      S: '#CC9900',
      R: COL_PINK,
      G: COL_CYAN
    };
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x0 + c * s, y0 + r * s, s, s);
      }
    }
  }

  // Draw crisp 32-bit pixel padlock icon centered at (cx, cy)
  function drawPixelLock(ctx, cx, cy, scale, unlocked) {
    var s = scale || 2;
    var x0 = Math.round(cx - 4.5 * s);
    var y0 = Math.round(cy - 5 * s);
    var rows = unlocked ? [
      '..KKKKK..',
      '.KCC.CCK.',
      '.KC...CK.',
      '......CK.',
      'KKKKKKKKK',
      'KYYYYYYYK',
      'KYYKKKYYK',
      'KYYYKYSSK',
      'KSSSSSSSK',
      'KKKKKKKKK'
    ] : [
      '..KKKKK..',
      '.KCCCCCK.',
      '.KC...CK.',
      '.KC...CK.',
      'KKKKKKKKK',
      'KYYYYYYYK',
      'KYYKKKYYK',
      'KYYYKYSSK',
      'KSSSSSSSK',
      'KKKKKKKKK'
    ];
    var pal = {
      K: COL_BG,
      C: COL_WHITE,
      Y: COL_GOLD,
      S: '#C99B00'
    };
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x0 + c * s, y0 + r * s, s, s);
      }
    }
  }

  // Draw crisp integer-quantized 32-bit pixel-art balloon
  function drawPixelBalloon(ctx, opts) {
    var cx = opts.cx;
    var baseY = opts.baseY;
    var size = opts.size;
    var maxR = opts.maxR;
    var minR = opts.minR;
    var px = opts.px || 3;
    var theme = opts.theme;
    var tension = opts.tension || 0;
    var status = opts.status;
    var time = opts.time || 0;
    var popAge = opts.popAge || 0;

    if (status === 'popped') {
      // Animated pixel burst shreds & starburst
      var burstCy = baseY - minR - 22;
      var spread = Math.min(1, popAge * 3.5);
      var fade = clamp(1 - popAge * 0.45, 0.2, 1);
      ctx.save();
      ctx.globalAlpha = fade;
      var angles = [0.2, 0.9, 1.65, 2.35, 3.1, 3.85, 4.55, 5.4];
      for (var i = 0; i < angles.length; i++) {
        var ang = angles[i];
        var dist = (10 + (i % 3) * 7) * (0.4 + spread * 1.15);
        var sx = Math.round(cx + Math.cos(ang) * dist);
        var sy = Math.round(burstCy + Math.sin(ang) * dist + spread * 8);
        var sz = px * (i % 2 === 0 ? 2 : 1.5);
        ctx.fillStyle = COL_BG;
        ctx.fillRect(sx - 1, sy - 1, Math.round(sz) + 2, Math.round(sz) + 2);
        ctx.fillStyle = i % 3 === 0 ? COL_GOLD : theme.main;
        ctx.fillRect(sx, sy, Math.round(sz), Math.round(sz));
      }
      // Broken deflated neck left on nozzle
      ctx.fillStyle = COL_BG;
      ctx.fillRect(Math.round(cx - px * 2), Math.round(baseY - px * 2), px * 4, px * 2);
      ctx.fillStyle = theme.shade;
      ctx.fillRect(Math.round(cx - px), Math.round(baseY - px * 2), px * 2, px);
      ctx.restore();
      return { topY: burstCy - 12, centerY: burstCy };
    }

    var frac = clamp(size / 100, 0, 1);
    var rx = minR + (maxR - minR) * Math.pow(frac, 0.85);
    var ry = rx * 1.14;

    // Tension tremor & elastic pulsing
    var trembleAmp = 0;
    if (status === 'pumping') {
      if (size > 20) trembleAmp = 0.6 + (size / 100) * 1.4;
      if (tension > 0.68) trembleAmp += (tension - 0.68) * 9.5;
      if (tension > 0.86) trembleAmp += (tension - 0.86) * 14;
    }
    var jx = trembleAmp > 0 ? Math.round(Math.sin(time * 58 + cx) * trembleAmp) : 0;
    var jy = trembleAmp > 0 ? Math.round(Math.cos(time * 73 + baseY) * trembleAmp * 0.7) : 0;

    // Subtle float bob when locked or ready
    var bob = status === 'locked' ? Math.round(Math.sin(time * 4 + cx * 0.1) * 2) : 0;

    // Elastic bulge when pumping
    var squash = status === 'pumping' ? Math.sin(time * 26) * (0.025 + tension * 0.04) : 0;
    var drawRx = rx * (1 + squash);
    var drawRy = ry * (1 - squash * 0.7);

    var stringLen = px <= 2 ? (status === 'locked' ? 9 : 6) : (status === 'locked' ? 14 : 10);
    var bCx = Math.round(cx + jx);
    var bCy = Math.round(baseY - stringLen - drawRy + jy + bob);

    // Draw pixel string down to nozzle
    ctx.fillStyle = COL_WHITE;
    var knotY = Math.round(bCy + drawRy);
    for (var sy2 = knotY; sy2 < baseY; sy2 += px) {
      var wave = Math.round(Math.sin((sy2 - knotY) * 0.35 + time * 5) * 1.5);
      ctx.fillRect(Math.round(cx + wave), sy2, Math.max(2, px - 1), px);
    }

    // Draw locked aura ring
    if (status === 'locked') {
      ctx.save();
      ctx.strokeStyle = COL_GREEN;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        Math.round(bCx - drawRx - 4),
        Math.round(bCy - drawRy - 4),
        Math.round(drawRx * 2 + 8),
        Math.round(drawRy * 2 + 8)
      );
      ctx.restore();
    }

    // Quantized pixel grid balloon shape
    var gxMax = Math.ceil((drawRx + px) / px);
    var gyMax = Math.ceil((drawRy + px) / px);
    var stressFlash = status === 'pumping' && tension > 0.82 && Math.sin(time * 36) > 0.35;

    for (var gy = -gyMax; gy <= gyMax; gy++) {
      var ny = (gy * px) / Math.max(4, drawRy);
      // Slight teardrop taper at bottom of balloon
      var taper = ny > 0.15 ? 1 - (ny - 0.15) * 0.22 : 1;
      for (var gx = -gxMax; gx <= gxMax; gx++) {
        var nx = (gx * px) / Math.max(4, drawRx * taper);
        var d2 = nx * nx + ny * ny;
        if (d2 > 1.24) continue;

        var pxX = bCx + gx * px;
        var pxY = bCy + gy * px;

        if (d2 > 0.92) {
          // Crisp dark pixel outline
          ctx.fillStyle = stressFlash ? COL_WHITE : COL_BG;
          ctx.fillRect(pxX, pxY, px, px);
        } else {
          // Determine interior shading
          var col = theme.main;
          if (stressFlash && (gx + gy) % 2 === 0) {
            col = theme.hi;
          } else if (nx > 0.32 || ny > 0.42) {
            col = theme.shade;
          } else if (nx < -0.22 && nx > -0.68 && ny < -0.15 && ny > -0.65) {
            col = theme.hi;
          }
          ctx.fillStyle = col;
          ctx.fillRect(pxX, pxY, px, px);
        }
      }
    }

    // Extra crisp bright pixel specular glint dot
    if (drawRx >= 14) {
      var glintX = Math.round(bCx - drawRx * 0.42);
      var glintY = Math.round(bCy - drawRy * 0.42);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(glintX, glintY, px, px);
      ctx.fillRect(glintX + px, glintY - px, px, px);
    }

    // Tied balloon knot at bottom
    var kx = Math.round(bCx - px);
    var ky = Math.round(bCy + drawRy - px * 0.5);
    ctx.fillStyle = COL_BG;
    ctx.fillRect(kx - px, ky, px * 4, px * 2);
    ctx.fillStyle = theme.shade;
    ctx.fillRect(kx, ky, px * 2, px);

    // High-tension sweat / stress sparks popping off the rim
    if (status === 'pumping' && tension > 0.7) {
      var sparkCount = tension > 0.86 ? 4 : 2;
      for (var sp = 0; sp < sparkCount; sp++) {
        var spAng = -Math.PI * 0.85 + sp * (Math.PI * 0.55) + Math.sin(time * 12 + sp) * 0.15;
        var spOut = 4 + ((time * 24 + sp * 7) % 10);
        var spX = Math.round(bCx + Math.cos(spAng) * (drawRx + spOut));
        var spY = Math.round(bCy + Math.sin(spAng) * (drawRy + spOut));
        ctx.fillStyle = sp % 2 === 0 ? COL_GOLD : COL_WHITE;
        ctx.fillRect(spX, spY, px, px);
      }
    }

    return { topY: bCy - drawRy, centerY: bCy };
  }

  function createGame(api) {
    var drawBox = getBoxHelper();
    var drawText = getTextHelper();

    var players = (api.players || []).map(function (p, idx) {
      return {
        id: p.id,
        slot: typeof p.slot === 'number' ? p.slot : idx,
        name: p.name || ('Oyuncu ' + (idx + 1)),
        avatarId: typeof p.avatarId === 'number' ? p.avatarId : (idx % 8),
        color: p.color || BALLOON_THEMES[idx % BALLOON_THEMES.length].main,
        isHuman: !!p.isHuman,
        isLocal: !!p.isLocal || p.id === api.localPlayerId,
        isBot: !!p.isBot,
        difficulty: p.difficulty || 'normal',
        score: typeof p.score === 'number' ? p.score : 0
      };
    });

    var localId = api.localPlayerId || (players[0] ? players[0].id : 'p0');
    var isHost = api.isHost !== false;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var roundThresholds = generateRoundThresholds(rng);
    var roundIndex = 0; // 0..3
    var phase = 'ready'; // 'ready' | 'pumping' | 'reveal' | 'done'
    var phaseTimer = PUMP_DURATION;
    var allDoneTimer = -1;
    var elapsed = 0;
    var started = false;
    var finished = false;
    var destroyed = false;

    var localHolding = false;
    var keyHolding = false;
    var pumpTickAccum = 0;
    var lastSyncSent = 0;
    var lastRoundTickSec = -1;

    // Round reveal summary
    var lastReveal = {
      threshold: roundThresholds[0],
      winnerIds: [],
      winnerSize: 0,
      awarded: {}
    };

    // Per-player round state keyed by playerId
    var roundStates = {};
    // Bot decision state keyed by playerId
    var botPlans = {};

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function syncScoresFromApi() {
      if (!api.players) return;
      for (var i = 0; i < api.players.length; i++) {
        var ap = api.players[i];
        var lp = findPlayer(ap.id);
        if (lp && typeof ap.score === 'number') {
          lp.score = ap.score;
        }
      }
    }

    function getStandingsInfo(pid) {
      var maxScore = -999999;
      var secondScore = -999999;
      var myScore = 0;
      for (var i = 0; i < players.length; i++) {
        var sc = players[i].score;
        if (players[i].id === pid) myScore = sc;
        if (sc > maxScore) {
          secondScore = maxScore;
          maxScore = sc;
        } else if (sc > secondScore) {
          secondScore = sc;
        }
      }
      if (secondScore === -999999) secondScore = maxScore;
      var isLeader = myScore >= maxScore && maxScore > secondScore;
      var deficit = Math.max(0, maxScore - myScore);
      var lead = Math.max(0, myScore - secondScore);
      return {
        myScore: myScore,
        maxScore: maxScore,
        deficit: deficit,
        lead: lead,
        isLeader: isLeader
      };
    }

    function buildBotPlan(p, threshold) {
      var info = getStandingsInfo(p.id);
      var diff = p.difficulty || 'normal';

      // Base tension-curve risk tolerance (fraction of true threshold)
      var baseRatio;
      var noiseSpan;
      var startDelay;
      var hesitateChance;

      if (diff === 'easy') {
        baseRatio = 0.72 + rng() * 0.34; // 0.72..1.06
        noiseSpan = 16;
        startDelay = 0.45 + rng() * 0.9;
        hesitateChance = 0.25;
      } else if (diff === 'hard') {
        baseRatio = 0.80 + rng() * 0.16; // 0.80..0.96
        noiseSpan = 6;
        startDelay = 0.2 + rng() * 0.45;
        hesitateChance = 0.45;
      } else {
        baseRatio = 0.76 + rng() * 0.24; // 0.76..1.00
        noiseSpan = 10;
        startDelay = 0.3 + rng() * 0.65;
        hesitateChance = 0.35;
      }

      // Scoreboard-aware risk adjustment:
      // Leaders lock earlier to protect lead; trailing bots push higher to catch up!
      var standingShift = 0;
      if (info.isLeader && roundIndex >= 1) {
        standingShift = -clamp(7 + info.lead * 0.3, 7, 16);
        if (roundIndex === TOTAL_ROUNDS - 1 && info.lead >= 18) {
          standingShift -= 5;
        }
      } else if (info.deficit > 0) {
        standingShift = clamp(5 + info.deficit * 0.38, 5, 22);
        if (roundIndex === TOTAL_ROUNDS - 1) {
          standingShift += 6;
        }
      } else {
        // Tied or round 1: mild personality offset
        standingShift = (rng() - 0.5) * 10;
      }

      // Estimate perceived tension target from curve + noise + standing shift
      var noise = (rng() - 0.5) * 2 * noiseSpan;
      var targetSize = threshold * baseRatio + standingShift * 0.65 + noise;
      targetSize = clamp(targetSize, 26, 106);

      // Easy bots occasionally stay overly cautious or recklessly push past 100
      if (diff === 'easy' && rng() < 0.22) {
        targetSize = clamp(targetSize + (rng() < 0.5 ? -14 : 15), 20, 108);
      }

      return {
        startDelay: startDelay,
        targetSize: targetSize,
        hesitateAt: rng() < hesitateChance ? targetSize * (0.72 + rng() * 0.14) : 999,
        hesitateLeft: 0.16 + rng() * 0.24,
        hesitated: false,
        reactiveCheckCd: 0.12
      };
    }

    function initRound(rIdx) {
      roundIndex = rIdx;
      phase = started ? 'pumping' : 'ready';
      phaseTimer = PUMP_DURATION;
      allDoneTimer = -1;
      localHolding = false;
      keyHolding = false;
      pumpTickAccum = 0;
      lastRoundTickSec = -1;

      var threshold = roundThresholds[roundIndex] || 70;
      roundStates = {};
      botPlans = {};

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        roundStates[p.id] = {
          size: 0,
          status: 'ready', // 'ready' | 'pumping' | 'locked' | 'popped'
          lockedPoints: 0,
          roundDelta: 0,
          gotBonus: false,
          popAge: 0,
          pumpTime: 0
        };
        if (p.isBot) {
          botPlans[p.id] = buildBotPlan(p, threshold);
        }
      }
    }

    // Initialize Round 1 immediately so render() before start() is vibrant & complete
    initRound(0);

    function getCurrentThreshold() {
      return roundThresholds[roundIndex] || 70;
    }

    function getBalloonScreenAnchor(pid) {
      if (pid === localId) {
        return { x: 180, y: 318 };
      }
      var rivals = getRivalPlayers();
      var count = Math.max(1, rivals.length);
      var gap = 8;
      var bw = Math.floor((RIVAL_AREA.w - gap * (count - 1)) / count);
      if (bw > 104) bw = 104;
      var totalW = bw * count + gap * (count - 1);
      var startX = RIVAL_AREA.x + Math.floor((RIVAL_AREA.w - totalW) / 2);
      for (var i = 0; i < rivals.length; i++) {
        if (rivals[i].id === pid) {
          return { x: startX + i * (bw + gap) + Math.floor(bw / 2), y: RIVAL_AREA.y + 62 };
        }
      }
      return { x: 180, y: 200 };
    }

    function getRivalPlayers() {
      var list = [];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id !== localId) list.push(players[i]);
      }
      return list;
    }

    function getHighestLockedInfo() {
      var bestSize = 0;
      var bestIds = [];
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var st = roundStates[p.id];
        if (!st || st.status !== 'locked' || st.size <= 0) continue;
        var rounded = Math.round(st.size);
        if (rounded > bestSize) {
          bestSize = rounded;
          bestIds = [p.id];
        } else if (rounded === bestSize && bestSize > 0) {
          bestIds.push(p.id);
        }
      }
      return { size: bestSize, ids: bestIds };
    }

    function getInflationRate(size) {
      // Smooth accelerating curve: ~21/s at start -> ~34/s near max
      return 21 + size * 0.13;
    }

    function triggerPop(pid) {
      var st = roundStates[pid];
      var p = findPlayer(pid);
      if (!st || !p || st.status === 'popped' || st.status === 'locked') return;
      st.status = 'popped';
      st.lockedPoints = 0;
      st.popAge = 0;
      if (pid === localId) {
        localHolding = false;
        keyHolding = false;
      }
      var anchor = getBalloonScreenAnchor(pid);
      api.burst(anchor.x, anchor.y, p.color || COL_PINK, pid === localId ? 26 : 16);
      api.popup(anchor.x, anchor.y - 16, 'G\u00dcM! 0P', COL_PINK);
      if (pid === localId) {
        api.shake(11);
        if (api.sfx && api.sfx.bad) api.sfx.bad();
      } else {
        api.shake(4);
        if (api.sfx && api.sfx.bad) api.sfx.bad();
      }
    }

    function triggerLock(pid, forcedSize) {
      var st = roundStates[pid];
      var p = findPlayer(pid);
      if (!st || !p || st.status === 'locked' || st.status === 'popped') return;

      if (typeof forcedSize === 'number') {
        st.size = clamp(forcedSize, 0, 100);
      }
      if (st.size < 3 && st.status === 'pumping') {
        st.size = 3;
      }
      if (st.size <= 0) {
        st.status = 'locked';
        st.lockedPoints = 0;
        return;
      }

      st.status = 'locked';
      st.lockedPoints = sizeToPoints(st.size);
      if (pid === localId) {
        localHolding = false;
        keyHolding = false;
      }

      var anchor = getBalloonScreenAnchor(pid);
      api.burst(anchor.x, anchor.y, COL_GREEN, pid === localId ? 16 : 10);
      api.popup(anchor.x, anchor.y - 14, '+' + st.lockedPoints + ' P', COL_GREEN);
      if (pid === localId) {
        if (api.sfx && api.sfx.good) api.sfx.good();
      } else {
        if (api.sfx && api.sfx.tap) api.sfx.tap();
      }
    }

    function broadcastState(eventTag) {
      if (!isHost || !api.broadcastPublic) return;
      var compactPlayers = {};
      for (var i = 0; i < players.length; i++) {
        var pid = players[i].id;
        var st = roundStates[pid];
        if (!st) continue;
        compactPlayers[pid] = {
          s: Math.round(st.size * 10) / 10,
          st: st.status,
          lp: st.lockedPoints,
          rd: st.roundDelta,
          gb: st.gotBonus ? 1 : 0
        };
      }
      api.broadcastPublic({
        tag: eventTag || 'sync',
        r: roundIndex,
        ph: phase,
        pt: Math.round(phaseTimer * 100) / 100,
        th: phase === 'reveal' || phase === 'done' ? getCurrentThreshold() : -1,
        ps: compactPlayers,
        rv: phase === 'reveal' ? lastReveal : null
      });
    }

    function resolveRoundHost() {
      if (phase !== 'pumping') return;

      // Auto-lock anyone still holding/pumping when time expires
      var i, p, st;
      for (i = 0; i < players.length; i++) {
        p = players[i];
        st = roundStates[p.id];
        if (!st) continue;
        if (st.status === 'pumping') {
          if (st.size > getCurrentThreshold()) {
            triggerPop(p.id);
          } else {
            triggerLock(p.id);
          }
        } else if (st.status === 'ready') {
          st.status = 'locked';
          st.lockedPoints = 0;
        }
      }

      var best = getHighestLockedInfo();
      var awarded = {};

      for (i = 0; i < players.length; i++) {
        p = players[i];
        st = roundStates[p.id];
        if (!st) continue;
        var pts = st.status === 'locked' ? st.lockedPoints : 0;
        var isWinner = best.size > 0 && best.ids.indexOf(p.id) >= 0;
        st.gotBonus = isWinner;
        var totalDelta = pts + (isWinner ? BIGGEST_BONUS : 0);
        st.roundDelta = totalDelta;
        awarded[p.id] = totalDelta;
        if (totalDelta > 0) {
          p.score += totalDelta;
          if (typeof api.addScore === 'function') {
            api.addScore(p.id, totalDelta);
          }
        }
        if (isWinner) {
          var anchor = getBalloonScreenAnchor(p.id);
          api.burst(anchor.x, anchor.y - 10, COL_GOLD, 22);
          api.popup(anchor.x, anchor.y - 28, 'EN B\u00dcY\u00dcK +' + BIGGEST_BONUS + '!', COL_GOLD);
        }
      }

      lastReveal = {
        threshold: getCurrentThreshold(),
        winnerIds: best.ids.slice(),
        winnerSize: best.size,
        awarded: awarded
      };

      phase = 'reveal';
      phaseTimer = REVEAL_DURATION;
      allDoneTimer = -1;
      localHolding = false;
      keyHolding = false;

      if (best.ids.indexOf(localId) >= 0) {
        if (api.sfx && api.sfx.combo) api.sfx.combo(3);
      } else if (roundStates[localId] && roundStates[localId].roundDelta > 0) {
        if (api.sfx && api.sfx.good) api.sfx.good();
      } else {
        if (api.sfx && api.sfx.tick) api.sfx.tick();
      }

      broadcastState('reveal');
    }

    function updateBots(dt) {
      var threshold = getCurrentThreshold();
      var lockedInfo = getHighestLockedInfo();

      // Count how many rivals are still alive (not popped)
      var i, p, st, plan;
      for (i = 0; i < players.length; i++) {
        p = players[i];
        if (!p.isBot) continue;
        st = roundStates[p.id];
        plan = botPlans[p.id];
        if (!st || !plan) continue;
        if (st.status === 'locked' || st.status === 'popped') continue;

        if (st.status === 'ready') {
          plan.startDelay -= dt;
          if (plan.startDelay <= 0) {
            st.status = 'pumping';
          }
          continue;
        }

        // Bot is currently pumping
        if (!plan.hesitated && st.size >= plan.hesitateAt) {
          plan.hesitateLeft -= dt;
          if (plan.hesitateLeft <= 0) {
            plan.hesitated = true;
          }
          continue;
        }

        // Advance bot balloon size
        st.pumpTime += dt;
        st.size += getInflationRate(st.size) * dt;

        // Check burst threshold
        if (st.size > threshold) {
          triggerPop(p.id);
          continue;
        }

        // Dynamic reactive check for normal/hard bots
        plan.reactiveCheckCd -= dt;
        if (plan.reactiveCheckCd <= 0) {
          plan.reactiveCheckCd = 0.14;
          var activeOthers = 0;
          var anyOtherHigherLocked = lockedInfo.size > st.size;
          for (var j = 0; j < players.length; j++) {
            var op = players[j];
            if (op.id === p.id) continue;
            var ost = roundStates[op.id];
            if (ost && (ost.status === 'ready' || ost.status === 'pumping')) {
              activeOthers++;
            }
          }

          var standing = getStandingsInfo(p.id);
          // Hard bot: if everyone else popped and no one locked higher, lock safely to claim +15!
          if (p.difficulty === 'hard' && activeOthers === 0 && !anyOtherHigherLocked && st.size >= 24) {
            triggerLock(p.id);
            continue;
          }
          // Hard/normal trailing bot: if just passed the current highest locked rival and near target, lock to steal +15
          if (
            p.difficulty !== 'easy' &&
            lockedInfo.size >= 36 &&
            st.size >= lockedInfo.size + 3 &&
            st.size >= plan.targetSize * 0.88 &&
            (standing.deficit > 0 || activeOthers === 0)
          ) {
            triggerLock(p.id);
            continue;
          }
        }

        // Standard tension-curve personal target stop
        if (st.size >= plan.targetSize || phaseTimer <= 0.35) {
          triggerLock(p.id);
        }
      }
    }

    function checkAllFinished() {
      for (var i = 0; i < players.length; i++) {
        var st = roundStates[players[i].id];
        if (st && (st.status === 'ready' || st.status === 'pumping')) {
          return false;
        }
      }
      return true;
    }

    function beginLocalPump() {
      if (phase !== 'pumping' || finished) return;
      var st = roundStates[localId];
      if (!st || st.status === 'locked' || st.status === 'popped') return;

      localHolding = true;
      if (st.status === 'ready') {
        st.status = 'pumping';
        if (api.sfx && api.sfx.tap) api.sfx.tap();
      }
      if (!isHost && api.sendAction) {
        api.sendAction({ type: 'pump_start', round: roundIndex });
      }
    }

    function releaseLocalPump() {
      if (!localHolding) return;
      localHolding = false;
      keyHolding = false;
      if (phase !== 'pumping' || finished) return;
      var st = roundStates[localId];
      if (!st || st.status !== 'pumping') return;

      if (isHost) {
        triggerLock(localId);
        broadcastState('lock');
      } else {
        // Optimistic local lock; host confirms
        triggerLock(localId);
        if (api.sendAction) {
          api.sendAction({ type: 'lock', round: roundIndex, size: Math.round(st.size * 10) / 10 });
        }
      }
    }

    function clickLockButton() {
      if (phase !== 'pumping' || finished) return;
      var st = roundStates[localId];
      if (!st || st.status === 'locked' || st.status === 'popped') return;

      if (st.size < 2) {
        api.popup(180, 396, '\u00d6NCE \u015e\u0130\u015e\u0130R!', COL_GOLD);
        api.shake(3);
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        return;
      }

      localHolding = false;
      keyHolding = false;
      if (isHost) {
        triggerLock(localId);
        broadcastState('lock');
      } else {
        triggerLock(localId);
        if (api.sendAction) {
          api.sendAction({ type: 'lock', round: roundIndex, size: Math.round(st.size * 10) / 10 });
        }
      }
    }

    // Window-level release safeguards so finger dragging outside canvas never sticks
    function onWindowRelease() {
      if (destroyed) return;
      if (localHolding) {
        releaseLocalPump();
      }
    }

    function onWindowKeyUp(e) {
      if (destroyed) return;
      var k = e && e.key ? e.key : '';
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
        if (keyHolding || localHolding) {
          releaseLocalPump();
        }
      }
    }

    // --- Rendering helpers ---

    function renderTopBanner(ctx) {
      var borderCol = phase === 'reveal' ? COL_GREEN : (phaseTimer <= 2 && phase === 'pumping' ? COL_PINK : COL_GOLD);
      drawBox(ctx, BANNER_RECT.x, BANNER_RECT.y, BANNER_RECT.w, BANNER_RECT.h, COL_CARD, borderCol, COL_BG);

      // Left round badge
      drawBox(ctx, 18, 17, 74, 24, '#272C52', COL_CYAN, null);
      drawText(ctx, 'TUR ' + (roundIndex + 1) + '/' + TOTAL_ROUNDS, 55, 29, 11, COL_CYAN, 'center', COL_BG);

      // Right round timer
      var secText = phase === 'reveal' ? 'SONU\u00c7' : (Math.max(0, phaseTimer).toFixed(1) + 's');
      var timerCol = phase === 'reveal' ? COL_GREEN : (phaseTimer <= 2 ? COL_PINK : COL_GOLD);
      drawBox(ctx, 268, 17, 74, 24, '#272C52', timerCol, null);
      drawText(ctx, secText, 305, 29, 11, timerCol, 'center', COL_BG);

      // Center title
      drawText(ctx, 'LUNAPARK BALON', 180, 29, 13, COL_GOLD, 'center', COL_BG);

      // Subtitle / live instruction (y = 50 -> 18px above bottom border 68)
      var subText = 'BASILI TUT \u015e\u0130\u015e\u0130R \u2022 EN B\u00dcY\u00dcK +15P';
      var subCol = COL_WHITE;
      if (phase === 'reveal') {
        subText = 'PATLAMA E\u015e\u0130\u011e\u0130: ' + lastReveal.threshold + '%';
        subCol = COL_GREEN;
      } else if (roundStates[localId]) {
        var lst = roundStates[localId];
        if (lst.status === 'pumping') {
          subText = 'PARMA\u011eINI BIRAKIRSAN PUAN K\u0130L\u0130TLEN\u0130R!';
          subCol = COL_GOLD;
        } else if (lst.status === 'locked') {
          subText = 'K\u0130L\u0130TLEND\u0130! D\u0130\u011eER OYUNCULAR BEKLEN\u0130YOR';
          subCol = COL_GREEN;
        } else if (lst.status === 'popped') {
          subText = 'BALON PATLADI! BU TURDAN 0 PUAN';
          subCol = COL_PINK;
        }
      }
      drawText(ctx, subText, 180, 50, 9.5, subCol, 'center', COL_BG);

      // Slim progress bar inside banner bottom edge
      var barW = 320;
      var frac = phase === 'pumping' ? clamp(phaseTimer / PUMP_DURATION, 0, 1) : (phase === 'reveal' ? clamp(phaseTimer / REVEAL_DURATION, 0, 1) : 1);
      ctx.fillStyle = COL_BG;
      ctx.fillRect(20, 60, barW, 4);
      ctx.fillStyle = timerCol;
      ctx.fillRect(20, 60, Math.round(barW * frac), 4);
    }

    function renderCarnivalAwning(ctx) {
      // Main stage frame
      drawBox(ctx, STAGE_RECT.x, STAGE_RECT.y, STAGE_RECT.w, STAGE_RECT.h, COL_PANEL, COL_BORDER, COL_BG);

      // Striped carnival awning along top of stage (y: 77..97)
      var ax = STAGE_RECT.x + 3;
      var ay = STAGE_RECT.y + 3;
      var aw = STAGE_RECT.w - 6;
      var stripeW = 24;
      var count = Math.ceil(aw / stripeW);

      for (var i = 0; i < count; i++) {
        var sx = ax + i * stripeW;
        var sw = Math.min(stripeW, ax + aw - sx);
        ctx.fillStyle = i % 2 === 0 ? COL_PINK : COL_GOLD;
        ctx.fillRect(sx, ay, sw, 14);
        // Scallop pixel trim
        ctx.fillStyle = i % 2 === 0 ? '#B51742' : '#C99B00';
        ctx.fillRect(sx + 2, ay + 14, Math.max(2, sw - 4), 4);
      }

      // Dark trim rail + animated marquee pixel bulbs
      ctx.fillStyle = COL_BG;
      ctx.fillRect(ax, ay + 18, aw, 4);

      var bulbPhase = Math.floor(elapsed * 5);
      for (var b = 0; b < 11; b++) {
        var bx = ax + 14 + b * 30;
        var by = ay + 7;
        var lit = (b + bulbPhase) % 2 === 0;
        ctx.fillStyle = COL_BG;
        ctx.fillRect(bx - 1, by - 1, 6, 6);
        ctx.fillStyle = lit ? MARQUEE_COLORS[(b + bulbPhase) % MARQUEE_COLORS.length] : '#362D4C';
        ctx.fillRect(bx, by, 4, 4);
      }
    }

    function renderRivalGallery(ctx) {
      var rivals = getRivalPlayers();
      var count = rivals.length;
      if (count === 0) return;

      var gap = 8;
      var bw = Math.floor((RIVAL_AREA.w - gap * (count - 1)) / count);
      if (bw > 104) bw = 104;
      var totalW = bw * count + gap * (count - 1);
      var startX = RIVAL_AREA.x + Math.floor((RIVAL_AREA.w - totalW) / 2);
      var highest = getHighestLockedInfo();
      var threshold = getCurrentThreshold();

      for (var i = 0; i < count; i++) {
        var p = rivals[i];
        var st = roundStates[p.id] || { size: 0, status: 'ready', lockedPoints: 0, popAge: 0 };
        var bx = startX + i * (bw + gap);
        var by = RIVAL_AREA.y;
        var bh = RIVAL_AREA.h;
        var cx = bx + Math.floor(bw / 2);

        var isLeadBalloon = highest.size > 0 && highest.ids.indexOf(p.id) >= 0;
        var borderCol = st.status === 'popped' ? COL_PINK : (st.status === 'locked' ? (isLeadBalloon ? COL_GOLD : COL_GREEN) : '#353C6E');

        drawBox(ctx, bx, by, bw, bh, '#161930', borderCol, null);

        // Subtle booth curtain vertical lines
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(bx + 6, by + 6, 6, bh - 12);
        ctx.fillRect(bx + bw - 12, by + 6, 6, bh - 12);

        // Status label at top (y = by + 15 -> 15px from top border)
        var tagText = 'HAZIR';
        var tagCol = '#8B95C9';
        if (st.status === 'pumping') {
          tagText = Math.round(st.size) + '%';
          tagCol = COL_GOLD;
        } else if (st.status === 'locked') {
          tagText = '+' + st.lockedPoints + (st.gotBonus ? '+15' : 'P');
          tagCol = isLeadBalloon ? COL_GOLD : COL_GREEN;
        } else if (st.status === 'popped') {
          tagText = 'G\u00dcM!';
          tagCol = COL_PINK;
        }
        drawText(ctx, tagText, cx, by + 15, 10, tagCol, 'center', COL_BG);

        // Mini pixel balloon in booth
        var theme = getBalloonTheme(p.slot, p.color);
        var tension = clamp(st.size / Math.max(45, threshold), 0, 1.1);
        drawPixelBalloon(ctx, {
          cx: cx,
          baseY: by + bh - 24,
          size: st.size,
          maxR: 20,
          minR: 7,
          px: 2,
          theme: theme,
          tension: tension,
          status: st.status,
          time: elapsed,
          popAge: st.popAge
        });

        // Mini nozzle
        ctx.fillStyle = '#4B558A';
        ctx.fillRect(cx - 5, by + bh - 25, 10, 4);

        // Crown if round leader
        if (isLeadBalloon) {
          drawPixelCrown(ctx, bx + bw - 14, by + 14, 1.5, COL_GOLD);
        }

        // Player name at bottom (y = by + bh - 13 -> 13px from bottom border)
        drawText(ctx, p.name.slice(0, 7), cx, by + bh - 13, 9.5, p.color || COL_WHITE, 'center', COL_BG);
      }
    }

    function renderHeroStage(ctx) {
      var hx = HERO_AREA.x;
      var hy = HERO_AREA.y;
      var hw = HERO_AREA.w;
      var hh = HERO_AREA.h;

      var localP = findPlayer(localId) || players[0];
      var st = roundStates[localId] || { size: 0, status: 'ready', lockedPoints: 0, popAge: 0 };
      var theme = getBalloonTheme(localP ? localP.slot : 0, localP ? localP.color : COL_GOLD);
      var threshold = getCurrentThreshold();
      var tension = clamp(st.size / Math.max(45, threshold), 0, 1.15);
      var highest = getHighestLockedInfo();

      var stageBorder = st.status === 'popped' ? COL_PINK : (st.status === 'locked' ? COL_GREEN : (localHolding ? COL_GOLD : '#4B558A'));
      drawBox(ctx, hx, hy, hw, hh, '#101225', stageBorder, null);

      // Decorative diagonal carnival spotlight beams
      ctx.save();
      ctx.beginPath();
      ctx.rect(hx + 3, hy + 3, hw - 6, hh - 6);
      ctx.clip();

      ctx.fillStyle = 'rgba(255, 230, 0, 0.04)';
      ctx.beginPath();
      ctx.moveTo(hx + 40, hy);
      ctx.lineTo(hx + 120, hy);
      ctx.lineTo(hx + 220, hy + hh);
      ctx.lineTo(hx + 100, hy + hh);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 240, 255, 0.04)';
      ctx.beginPath();
      ctx.moveTo(hx + hw - 120, hy);
      ctx.lineTo(hx + hw - 40, hy);
      ctx.lineTo(hx + hw - 100, hy + hh);
      ctx.lineTo(hx + hw - 220, hy + hh);
      ctx.closePath();
      ctx.fill();

      // Stage wooden/neon floor strip
      ctx.fillStyle = '#1B1E38';
      ctx.fillRect(hx + 3, hy + hh - 22, hw - 6, 19);
      ctx.fillStyle = '#2B3159';
      ctx.fillRect(hx + 3, hy + hh - 22, hw - 6, 3);
      ctx.restore();

      // --- Left Gauge: Vertical Pressure / Risk Meter ---
      var gx = hx + 12;
      var gy = hy + 26;
      var gw = 26;
      var gh = 136;
      drawText(ctx, 'BASIN\u00c7', gx + 13, hy + 15, 8.5, COL_CYAN, 'center', COL_BG);
      drawBox(ctx, gx, gy, gw, gh, COL_BG, '#3E4782', null);

      // Danger zone mystery band (45..100%)
      var dangerTopY = gy + 4;
      var dangerH = Math.round((gh - 8) * 0.55);
      ctx.fillStyle = 'rgba(255, 51, 102, 0.14)';
      ctx.fillRect(gx + 4, dangerTopY, gw - 8, dangerH);

      // Segmented pressure fill
      var segs = 16;
      var segH = Math.floor((gh - 10) / segs);
      var filledSegs = Math.round((clamp(st.size, 0, 100) / 100) * segs);
      for (var s = 0; s < segs; s++) {
        var sy = gy + gh - 6 - (s + 1) * segH;
        var ratio = (s + 1) / segs;
        if (s < filledSegs) {
          var segCol = ratio < 0.45 ? COL_CYAN : (ratio < 0.7 ? COL_GREEN : (ratio < 0.85 ? COL_GOLD : COL_PINK));
          ctx.fillStyle = segCol;
          ctx.fillRect(gx + 5, sy + 1, gw - 10, segH - 2);
        } else {
          ctx.fillStyle = '#1C203D';
          ctx.fillRect(gx + 5, sy + 1, gw - 10, segH - 2);
        }
      }

      // Revealed threshold marker line during reveal phase
      if (phase === 'reveal') {
        var thY = gy + gh - 5 - Math.round((lastReveal.threshold / 100) * (gh - 10));
        ctx.fillStyle = COL_PINK;
        ctx.fillRect(gx - 2, thY - 1, gw + 4, 3);
      } else {
        // Pulsing mystery '?' inside danger zone
        var qPulse = 0.55 + Math.sin(elapsed * 6) * 0.35;
        ctx.save();
        ctx.globalAlpha = qPulse;
        drawText(ctx, '?', gx + 13, dangerTopY + Math.floor(dangerH / 2), 13, COL_PINK, 'center', COL_BG);
        ctx.restore();
      }

      drawText(ctx, Math.round(st.size) + '%', gx + 13, hy + hh - 13, 10, st.size >= 45 ? COL_GOLD : COL_WHITE, 'center', COL_BG);

      // --- Center: Mechanical Carnival Air Pump & Hero Balloon ---
      var heroCx = 176;
      var nozzleY = hy + hh - 26;

      // Pixel air pump base & animated piston
      var pistonOffset = localHolding && st.status === 'pumping' ? Math.round((Math.sin(elapsed * 28) * 0.5 + 0.5) * 4) : 0;
      drawBox(ctx, heroCx - 22, nozzleY + 4, 44, 16, '#2A3059', COL_GOLD, null);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(heroCx - 8, nozzleY - 4 + pistonOffset, 16, 10);
      ctx.fillStyle = localHolding ? COL_GOLD : COL_CYAN;
      ctx.fillRect(heroCx - 6, nozzleY - 2 + pistonOffset, 12, 6);

      // Draw Hero Pixel Balloon
      var balloonInfo = drawPixelBalloon(ctx, {
        cx: heroCx,
        baseY: nozzleY - 2,
        size: st.size,
        maxR: 54,
        minR: 13,
        px: 3,
        theme: theme,
        tension: tension,
        status: st.status,
        time: elapsed,
        popAge: st.popAge
      });

      // Live text overlay centered on hero balloon
      var livePts = st.status === 'popped' ? 0 : (st.status === 'locked' ? st.lockedPoints : sizeToPoints(st.size));
      if (st.status === 'popped') {
        drawText(ctx, 'G\u00dcM!', heroCx, balloonInfo.centerY - 4, 22, COL_PINK, 'center', COL_BG);
        drawText(ctx, '0 PUAN', heroCx, balloonInfo.centerY + 18, 12, COL_WHITE, 'center', COL_BG);
      } else if (st.status === 'locked') {
        drawPixelLock(ctx, heroCx, balloonInfo.centerY - 12, 2, false);
        drawText(ctx, '+' + livePts + 'P', heroCx, balloonInfo.centerY + 12, 16, COL_WHITE, 'center', COL_BG);
      } else if (st.size >= 8) {
        drawText(ctx, '+' + livePts, heroCx, balloonInfo.centerY, st.size > 45 ? 18 : 13, COL_WHITE, 'center', COL_BG);
      } else {
        drawText(ctx, 'SEN\u0130N BALONUN', heroCx, hy + 46, 10, COL_GOLD, 'center', COL_BG);
        drawText(ctx, 'A\u015eA\u011eIDAN \u015e\u0130\u015e\u0130R!', heroCx, hy + 64, 9.5, '#9BA5D9', 'center', COL_BG);
      }

      // --- Right Info Panels: Potential Score & +15 Bonus Target ---
      var rx = hx + hw - 84;
      var rw = 74;

      // Box 1: Live Potential Score
      drawBox(ctx, rx, hy + 16, rw, 76, '#181C38', st.status === 'locked' ? COL_GREEN : COL_GOLD, null);
      drawText(ctx, 'PUANIN', rx + 37, hy + 32, 9.5, '#A6B0E0', 'center', COL_BG);
      drawText(ctx, '+' + livePts, rx + 37, hy + 56, 20, st.status === 'popped' ? COL_PINK : (st.status === 'locked' ? COL_GREEN : COL_GOLD), 'center', COL_BG);
      drawText(ctx, 'MAX +50', rx + 37, hy + 78, 8.5, '#7883B8', 'center', COL_BG);

      // Box 2: Biggest Balloon +15 Bonus
      var localLeadsRound = highest.size > 0 && highest.ids.indexOf(localId) >= 0;
      drawBox(ctx, rx, hy + 102, rw, 80, '#181C38', localLeadsRound ? COL_GOLD : COL_PURPLE, null);
      drawPixelCrown(ctx, rx + 37, hy + 118, 1.5, COL_GOLD);
      drawText(ctx, 'EN B\u00dcY\u00dcK', rx + 37, hy + 135, 8.5, COL_GOLD, 'center', COL_BG);
      drawText(ctx, '+15 BONUS', rx + 37, hy + 150, 9.5, COL_GREEN, 'center', COL_BG);
      var targetTxt = highest.size > 0 ? (localLeadsRound ? 'L\u0130DER SEN!' : ('HEDEF ' + highest.size + '%')) : 'BO\u015eTA!';
      drawText(ctx, targetTxt, rx + 37, hy + 168, 8.5, localLeadsRound ? COL_GOLD : COL_CYAN, 'center', COL_BG);

      // --- Round Reveal Overlay Banner ---
      if (phase === 'reveal') {
        var ovX = hx + 16;
        var ovY = hy + 54;
        var ovW = hw - 32;
        var ovH = 92;
        drawBox(ctx, ovX, ovY, ovW, ovH, 'rgba(11, 12, 24, 0.94)', COL_GOLD, COL_BG);
        drawText(ctx, 'TUR ' + (roundIndex + 1) + ' SONUCU', hx + hw / 2, ovY + 20, 13, COL_GOLD, 'center', COL_BG);
        drawText(ctx, 'G\u0130ZL\u0130 PATLAMA E\u015e\u0130\u011e\u0130: ' + lastReveal.threshold + '%', hx + hw / 2, ovY + 44, 12, COL_PINK, 'center', COL_BG);

        var winLine = 'K\u0130MSE +15 ALAMADI!';
        var winCol = '#9BA5D9';
        if (lastReveal.winnerIds && lastReveal.winnerIds.length > 0) {
          var names = [];
          for (var w = 0; w < lastReveal.winnerIds.length; w++) {
            var wp = findPlayer(lastReveal.winnerIds[w]);
            if (wp) names.push(wp.name.slice(0, 7));
          }
          winLine = '+15 \u00d6D\u00dcL: ' + names.join(', ') + ' (' + lastReveal.winnerSize + '%)';
          winCol = COL_GREEN;
        }
        drawText(ctx, winLine, hx + hw / 2, ovY + 68, 10.5, winCol, 'center', COL_BG);
      }
    }

    function renderControls(ctx) {
      var st = roundStates[localId] || { size: 0, status: 'ready' };
      var canPump = phase === 'pumping' && (st.status === 'ready' || st.status === 'pumping');
      var canLock = phase === 'pumping' && st.status === 'pumping' && st.size >= 2;

      // Big Left Button: BASILI TUT - ŞİŞİR
      var pressOffset = localHolding && canPump ? 3 : 0;
      var pumpFill = '#262A4A';
      var pumpBorder = '#4D578F';
      var mainTxt = 'HAZIRLAN...';
      var subTxt = 'TUR BA\u015eLIYOR';
      var mainCol = '#9BA5D9';

      if (phase === 'reveal') {
        pumpFill = '#1D2240';
        pumpBorder = COL_CYAN;
        mainTxt = roundIndex + 1 < TOTAL_ROUNDS ? 'SONRAK\u0130 TUR GEL\u0130YOR' : 'F\u0130NAL HESAPLANIYOR';
        subTxt = 'E\u015e\u0130K A\u00c7IKLANDI: ' + lastReveal.threshold + '%';
        mainCol = COL_CYAN;
      } else if (st.status === 'locked') {
        pumpFill = '#11382B';
        pumpBorder = COL_GREEN;
        mainTxt = 'K\u0130L\u0130TLEND\u0130 (+' + st.lockedPoints + 'P)';
        subTxt = 'D\u0130\u011eER BALONLARI \u0130ZLE';
        mainCol = COL_GREEN;
      } else if (st.status === 'popped') {
        pumpFill = '#3B1122';
        pumpBorder = COL_PINK;
        mainTxt = 'BALON PATLADI!';
        subTxt = 'BU TURDAN 0 PUAN';
        mainCol = COL_PINK;
      } else if (localHolding && canPump) {
        pumpFill = '#CC5500';
        pumpBorder = COL_GOLD;
        mainTxt = '\u015e\u0130\u015e\u0130R\u0130L\u0130YOR...';
        subTxt = 'PARMA\u011eINI BIRAK = K\u0130L\u0130TLE!';
        mainCol = COL_GOLD;
      } else if (canPump) {
        pumpFill = COL_PINK;
        pumpBorder = COL_GOLD;
        mainTxt = 'BASILI TUT - \u015e\u0130\u015e\u0130R';
        subTxt = 'BIRAKINCA PUANI K\u0130L\u0130TLER';
        mainCol = COL_WHITE;
      }

      drawBox(
        ctx,
        PUMP_BTN.x,
        PUMP_BTN.y + pressOffset,
        PUMP_BTN.w,
        PUMP_BTN.h - pressOffset,
        pumpFill,
        pumpBorder,
        pressOffset ? null : COL_BG
      );
      drawText(ctx, mainTxt, PUMP_BTN.x + PUMP_BTN.w / 2, PUMP_BTN.y + 27 + pressOffset, 13.5, mainCol, 'center', COL_BG);
      drawText(ctx, subTxt, PUMP_BTN.x + PUMP_BTN.w / 2, PUMP_BTN.y + 52 + pressOffset, 9.5, COL_WHITE, 'center', COL_BG);

      // Right Button: KİLİTLE
      var lockFill = canLock ? '#124D3A' : '#1B1E38';
      var lockBorder = canLock ? COL_GREEN : '#3E4782';
      drawBox(ctx, LOCK_BTN.x, LOCK_BTN.y, LOCK_BTN.w, LOCK_BTN.h, lockFill, lockBorder, COL_BG);
      drawPixelLock(ctx, LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y + 26, 2, !canLock);
      drawText(ctx, 'K\u0130L\u0130TLE', LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y + 54, 12, canLock ? COL_GREEN : '#6D76A8', 'center', COL_BG);
    }

    function renderScoreboardCards(ctx) {
      // Compute live rank order for badges
      var ranked = players.slice().sort(function (a, b) { return b.score - a.score; });
      var rankMap = {};
      for (var r = 0; r < ranked.length; r++) {
        rankMap[ranked[r].id] = r + 1;
      }

      for (var i = 0; i < 4; i++) {
        var cx = CARD_X0 + i * CARD_STEP;
        var p = players[i];
        if (!p) {
          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#121426', '#262B4D', COL_BG);
          drawText(ctx, 'BO\u015e', cx + CARD_W / 2, CARD_Y + CARD_H / 2, 10, '#444C7A', 'center', COL_BG);
          continue;
        }

        var st = roundStates[p.id] || { size: 0, status: 'ready', lockedPoints: 0, roundDelta: 0 };
        var isLocal = p.id === localId;
        var rank = rankMap[p.id] || (i + 1);
        var cardBorder = isLocal ? COL_GOLD : (st.status === 'popped' ? COL_PINK : (st.status === 'locked' ? COL_GREEN : COL_BORDER));
        var cardFill = isLocal ? '#23274A' : COL_CARD;

        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, cardFill, cardBorder, COL_BG);

        // Top rank / tag (y = 528 -> 14px from top border 514)
        var topLabel = '#' + rank + (isLocal ? ' SEN' : (p.isBot ? ' BOT' : ''));
        drawText(ctx, topLabel, cx + CARD_W / 2, CARD_Y + 14, 9, rank === 1 ? COL_GOLD : '#9DA8DB', 'center', COL_BG);

        // Avatar via api.drawAvatar(ctx, p.avatarId, x, y, size)
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, cx + Math.floor((CARD_W - 28) / 2), CARD_Y + 24, 28);
        }

        // Truncated player name (y = 578)
        drawText(ctx, p.name.slice(0, 7), cx + CARD_W / 2, CARD_Y + 64, 9.5, isLocal ? COL_GOLD : COL_WHITE, 'center', COL_BG);

        // Round status badge (y = 594)
        var statusTxt = 'HAZIR';
        var statusCol = '#7F89BD';
        if (phase === 'reveal') {
          statusTxt = st.roundDelta > 0 ? ('+' + st.roundDelta + (st.gotBonus ? '\u2605' : 'P')) : 'G\u00dcM 0';
          statusCol = st.roundDelta > 0 ? (st.gotBonus ? COL_GOLD : COL_GREEN) : COL_PINK;
        } else if (st.status === 'pumping') {
          statusTxt = '\u015e\u0130\u015e\u0130R ' + Math.round(st.size) + '%';
          statusCol = COL_CYAN;
        } else if (st.status === 'locked') {
          statusTxt = 'K\u0130L\u0130T +' + st.lockedPoints;
          statusCol = COL_GREEN;
        } else if (st.status === 'popped') {
          statusTxt = 'PATLADI!';
          statusCol = COL_PINK;
        }
        drawText(ctx, statusTxt, cx + CARD_W / 2, CARD_Y + 80, 8.5, statusCol, 'center', COL_BG);

        // Total score (y = 612 -> 14px above bottom border 626)
        drawText(ctx, p.score + ' P', cx + CARD_W / 2, CARD_Y + 98, 12.5, p.color || COL_GOLD, 'center', COL_BG);
      }
    }

    // --- Public instance lifecycle ---
    return {
      start: function () {
        started = true;
        finished = false;
        initRound(0);
        phase = 'pumping';
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('pointerup', onWindowRelease);
          window.addEventListener('pointercancel', onWindowRelease);
          window.addEventListener('blur', onWindowRelease);
          window.addEventListener('keyup', onWindowKeyUp);
        }
        broadcastState('round_start');
      },

      update: function (dt, timeLeft) {
        if (destroyed || finished) return;
        elapsed += dt;
        syncScoresFromApi();

        // Advance pop animation timers for everyone
        var i, p, st;
        for (i = 0; i < players.length; i++) {
          st = roundStates[players[i].id];
          if (st && st.status === 'popped') {
            st.popAge += dt;
          }
        }

        if (phase === 'pumping') {
          phaseTimer -= dt;

          // Countdown audio tick on final 2 seconds of round
          var secCeil = Math.ceil(phaseTimer);
          if (secCeil <= 2 && secCeil >= 1 && secCeil !== lastRoundTickSec) {
            lastRoundTickSec = secCeil;
            if (api.sfx && api.sfx.tick) api.sfx.tick();
          }

          if (isHost) {
            // Inflate all actively pumping human players
            var threshold = getCurrentThreshold();
            for (i = 0; i < players.length; i++) {
              p = players[i];
              if (p.isBot) continue;
              st = roundStates[p.id];
              if (!st || st.status !== 'pumping') continue;

              // For local host player, only inflate while holding
              if (p.id === localId && !localHolding) continue;

              st.pumpTime += dt;
              st.size += getInflationRate(st.size) * dt;

              if (p.id === localId) {
                pumpTickAccum += dt;
                var tickInterval = clamp(0.24 - (st.size / 100) * 0.14, 0.09, 0.24);
                if (pumpTickAccum >= tickInterval) {
                  pumpTickAccum = 0;
                  if (api.sfx && api.sfx.tap) api.sfx.tap();
                }
              }

              if (st.size > threshold) {
                triggerPop(p.id);
                broadcastState('pop');
              }
            }

            // Update smart bots
            updateBots(dt);

            // Check if all players locked or popped early
            if (checkAllFinished()) {
              if (allDoneTimer < 0) allDoneTimer = EARLY_END_DELAY;
              allDoneTimer -= dt;
            } else {
              allDoneTimer = -1;
            }

            // Guarantee final round resolves cleanly before overall match timer expires
            var forceFinalResolve = roundIndex === TOTAL_ROUNDS - 1 && typeof timeLeft === 'number' && timeLeft <= 1.45;
            if (phaseTimer <= 0 || (allDoneTimer >= 0 && allDoneTimer <= 0) || forceFinalResolve) {
              resolveRoundHost();
            } else if (elapsed - lastSyncSent >= 0.1) {
              lastSyncSent = elapsed;
              broadcastState('sync');
            }
          } else {
            // Client-side smooth prediction for local balloon while holding
            var lst = roundStates[localId];
            if (lst && lst.status === 'pumping' && localHolding) {
              lst.pumpTime += dt;
              lst.size = clamp(lst.size + getInflationRate(lst.size) * dt, 0, 100);
              pumpTickAccum += dt;
              var cTick = clamp(0.24 - (lst.size / 100) * 0.14, 0.09, 0.24);
              if (pumpTickAccum >= cTick) {
                pumpTickAccum = 0;
                if (api.sfx && api.sfx.tap) api.sfx.tap();
              }
            }
            if (phaseTimer < 0) phaseTimer = 0;
          }
        } else if (phase === 'reveal') {
          phaseTimer -= dt;
          if (isHost && phaseTimer <= 0) {
            if (roundIndex + 1 < TOTAL_ROUNDS && (typeof timeLeft !== 'number' || timeLeft > 1.2)) {
              initRound(roundIndex + 1);
              phase = 'pumping';
              if (api.sfx && api.sfx.start) api.sfx.start();
              broadcastState('round_start');
            } else {
              phase = 'done';
              finished = true;
              broadcastState('done');
              if (api.sfx && api.sfx.win) api.sfx.win();
              if (typeof api.finish === 'function') api.finish();
            }
          }
        }
      },

      render: function (ctx) {
        if (!ctx) return;

        // Crisp dark arcade backdrop
        ctx.fillStyle = COL_BG;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Top phase & status banner (y: 10..68)
        renderTopBanner(ctx);

        // Main Lunapark interactive playfield (y: 74..508)
        renderCarnivalAwning(ctx);
        renderRivalGallery(ctx);
        renderHeroStage(ctx);
        renderControls(ctx);

        // Bottom 4-player live scoreboard cards (y: 514..626)
        renderScoreboardCards(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (playerId && playerId !== localId) return;
        if (phase !== 'pumping' || finished) return;

        if (pointInRect(x, y, LOCK_BTN)) {
          clickLockButton();
          return;
        }
        if (pointInRect(x, y, PUMP_BTN) || pointInRect(x, y, HERO_BALLOON_HIT)) {
          beginLocalPump();
        }
      },

      onPointerMove: function () {
        // Holding stays active until pointer release
      },

      onPointerUp: function (x, y, playerId) {
        if (playerId && playerId !== localId) return;
        if (localHolding) {
          releaseLocalPump();
        }
      },

      onKeyDown: function (key) {
        if (phase !== 'pumping' || finished) return;
        if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W') {
          if (!keyHolding && !localHolding) {
            keyHolding = true;
            beginLocalPump();
          }
        } else if (key === 'Enter' || key === 'k' || key === 'K') {
          clickLockButton();
        }
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !action || finished) return;
        if (typeof action.round === 'number' && action.round !== roundIndex) return;
        if (phase !== 'pumping') return;

        var st = roundStates[playerId];
        if (!st || st.status === 'locked' || st.status === 'popped') return;

        if (action.type === 'pump_start') {
          if (st.status === 'ready') {
            st.status = 'pumping';
            broadcastState('pump');
          }
        } else if (action.type === 'lock') {
          if (st.status === 'pumping' || st.size >= 2) {
            // Clamp reported size near authoritative host size to prevent cheating
            var authoritative = st.size;
            if (typeof action.size === 'number' && Math.abs(action.size - authoritative) <= 6) {
              authoritative = action.size;
            }
            if (authoritative > getCurrentThreshold()) {
              triggerPop(playerId);
            } else {
              triggerLock(playerId, authoritative);
            }
            broadcastState('lock');
          }
        }
      },

      onPrivateData: function () {
        // All state synchronized publicly via host; hidden threshold revealed per round
      },

      onPublicData: function (payload) {
        if (isHost || !payload) return;

        if (typeof payload.r === 'number' && payload.r !== roundIndex) {
          initRound(payload.r);
        }
        if (payload.ph) {
          phase = payload.ph;
          if (phase === 'done') finished = true;
        }
        if (typeof payload.pt === 'number') {
          phaseTimer = payload.pt;
        }
        if (payload.rv) {
          lastReveal = payload.rv;
        } else if (typeof payload.th === 'number' && payload.th > 0) {
          lastReveal.threshold = payload.th;
        }

        if (payload.ps) {
          for (var i = 0; i < players.length; i++) {
            var pid = players[i].id;
            var incoming = payload.ps[pid];
            if (!incoming) continue;
            var st = roundStates[pid];
            if (!st) continue;
            var prevStatus = st.status;

            // Avoid snapping back local player's smooth pumping unless status changed
            if (pid === localId && st.status === 'pumping' && incoming.st === 'pumping' && localHolding) {
              st.size = Math.max(st.size, incoming.s);
            } else {
              st.size = incoming.s;
            }

            st.status = incoming.st;
            st.lockedPoints = incoming.lp || 0;
            st.roundDelta = incoming.rd || 0;
            st.gotBonus = !!incoming.gb;

            if (prevStatus !== 'popped' && st.status === 'popped') {
              st.popAge = 0;
              var p = findPlayer(pid);
              var anchor = getBalloonScreenAnchor(pid);
              api.burst(anchor.x, anchor.y, (p && p.color) || COL_PINK, pid === localId ? 24 : 14);
              api.popup(anchor.x, anchor.y - 16, 'G\u00dcM! 0P', COL_PINK);
              if (pid === localId) {
                localHolding = false;
                keyHolding = false;
                api.shake(10);
              }
              if (api.sfx && api.sfx.bad) api.sfx.bad();
            } else if (prevStatus !== 'locked' && st.status === 'locked' && st.lockedPoints > 0 && pid !== localId) {
              var lAnchor = getBalloonScreenAnchor(pid);
              api.burst(lAnchor.x, lAnchor.y, COL_GREEN, 10);
              api.popup(lAnchor.x, lAnchor.y - 14, '+' + st.lockedPoints + ' P', COL_GREEN);
            }
          }
        }
      },

      destroy: function () {
        destroyed = true;
        localHolding = false;
        keyHolding = false;
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('pointerup', onWindowRelease);
          window.removeEventListener('pointercancel', onWindowRelease);
          window.removeEventListener('blur', onWindowRelease);
          window.removeEventListener('keyup', onWindowKeyUp);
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
