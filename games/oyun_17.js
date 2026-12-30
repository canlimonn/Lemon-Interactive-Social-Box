/* Lemon Interactive - Social Box
 * Mini Game 17: Pazarlik Masasi (Strateji)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'pazarlik-masasi';
  var GAME_NUMBER = '17';
  var GAME_TITLE = 'Pazarlık Masası';
  var GAME_GENRE = 'Strateji';
  var GAME_DURATION = 60;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = '100 jetonla gizli teklif ver; ortanca teklife en yakın ödülü alır!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Game configuration constants
  var TOTAL_ROUNDS = 6;
  var START_TOKENS = 100;
  var MAX_TOKENS = 100;
  var BID_DURATION = 13.0;
  var REVEAL_DURATION = 2.8;
  var FINAL_BONUS_DURATION = 1.4;
  var PASS_TOKEN_GAIN = 3;
  var PASS_SCORE_GAIN = 4;
  var SECOND_SCORE_GAIN = 10;
  var LEFTOVER_TOKEN_UNIT = 5;
  var LEFTOVER_UNIT_SCORE = 2;

  var ROUND_REWARDS = [
    { reward: 25, isBig: false },
    { reward: 35, isBig: false },
    { reward: 55, isBig: true },
    { reward: 25, isBig: false },
    { reward: 35, isBig: false },
    { reward: 55, isBig: true }
  ];

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var TABLE_X = 16;
  var TABLE_Y = 84;
  var TABLE_W = 328;
  var TABLE_H = 228;

  var PANEL_X = 16;
  var PANEL_Y = 322;
  var PANEL_W = 328;
  var PANEL_TOP_H = 118; // y: 322..440

  var DISP_X = 24;
  var DISP_Y = 330;
  var DISP_W = 204;
  var DISP_H = 48;

  var PASS_X = 236;
  var PASS_Y = 330;
  var PASS_W = 100;
  var PASS_H = 48;

  var ADJ_Y = 386;
  var ADJ_H = 48;
  var ADJ_START_X = 24;
  var ADJ_W = 47;
  var ADJ_GAP = 6;
  var ADJ_DELTAS = [-10, -5, -1, 1, 5, 10];
  var ADJ_LABELS = ['-10', '-5', '-1', '+1', '+5', '+10'];

  var LOCK_X = 16;
  var LOCK_Y = 446;
  var LOCK_W = 328;
  var LOCK_H = 56;

  var SCORE_START_X = 11;
  var SCORE_Y = 514;
  var SCORE_CARD_W = 80;
  var SCORE_CARD_H = 112;
  var SCORE_GAP = 6;

  var FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // 32-bit Pixel Art Sprites
  var SPRITE_CHEST_CLOSED = [
    '..OOOOOOOOOO..',
    '.OYYYYYYYYYYO.',
    'OOBBBBBBBBBBOO',
    'OOBBYYYYYYBBOO',
    'OOBBBYYYYBBBOO',
    'OOBBBBBBBBBBOO',
    'OOOOOOOOOOOOOO',
    'OODDDDDDDDDDOO',
    'OODDDYYYYDDDOO',
    'OODDDYOOYDDDOO',
    'OODDDYYYYDDDOO',
    'OODDDDDDDDDDOO',
    '.OOOOOOOOOOOO.'
  ];

  var SPRITE_CHEST_OPEN = [
    '..OOOOOOOOOO..',
    '.OOBBBBBBBBOO.',
    'OOBBWWWWWWBBOO',
    'OOBWYYYYYYWBOO',
    'OOWYYYYYYYYWOO',
    'OOYWWYYYYWWYOO',
    'OOOOOOOOOOOOOO',
    'OODDDDDDDDDDOO',
    'OODDDYYYYDDDOO',
    'OODDDYOOYDDDOO',
    'OODDDYYYYDDDOO',
    'OODDDDDDDDDDOO',
    '.OOOOOOOOOOOO.'
  ];

  var SPRITE_COIN = [
    '.OOOO.',
    'OYYYYO',
    'OYWWYO',
    'OYWYYO',
    'OYYYYO',
    '.OOOO.'
  ];

  var SPRITE_LOCK = [
    '..OOOO..',
    '.OCCCCO.',
    '.OC..CO.',
    'OOOOOOOO',
    'OYYYYYYO',
    'OYYOOYYO',
    'OYYOOYYO',
    'OOOOOOOO'
  ];

  var SPRITE_CROWN = [
    'O...O...O',
    'OY.OYO.YO',
    'OYYOYYOYO',
    'OYYYYYYYO',
    'OORRYRROO',
    'OOOOOOOOO'
  ];

  var SPRITE_PALETTE = {
    O: '#090A14',
    Y: '#FFE600',
    W: '#FFF9C4',
    B: '#A65B26',
    D: '#6E3916',
    C: '#00F0FF',
    R: '#FF3366'
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function pointInRect(px, py, rx, ry, rw, rh) {
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
  }

  function enforceCrisp(ctx) {
    if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
      window.PixelArt.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function drawDitherBand(ctx, x, y, w, h, topCol, botCol) {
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
    ctx.fillStyle = botCol;
    var rows = Math.max(1, Math.ceil(rh / s));
    for (var r = 0; r < rows; r++) {
      var ratio = r / Math.max(1, rows - 1);
      if (ratio >= 0.75) {
        ctx.fillRect(rx, ry + r * s, rw, s);
      } else if (ratio >= 0.25) {
        var step = ratio >= 0.5 ? s * 2 : s * 4;
        var off = (r % 2) * s;
        for (var cx = off; cx < rw; cx += step) {
          ctx.fillRect(rx + cx, ry + r * s, s, s);
        }
      }
    }
  }

  function drawDitherRadial(ctx, cx, cy, r, col, density) {
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, cx, cy, r, col, density);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    ctx.fillStyle = col;
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        if ((dx * dx + dy * dy) <= gr * gr && ((dx + dy) & 1) === 0) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function drawContactShadow(ctx, cx, cy, rx, ry) {
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, cx, cy, rx, ry);
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(2, Math.round((rx || 16) / s));
    var gry = Math.max(1, Math.round((ry || 5) / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function drawTileRect(ctx, x, y, w, h, tileName, fallbackCol) {
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    ctx.fillStyle = fallbackCol || '#1B1936';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var ix = Math.round(x);
    var iy = Math.round(y);
    var iw = Math.round(w);
    var ih = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(ix + 3, iy + 3, iw, ih);
    }
    ctx.fillStyle = fill || '#1B1936';
    ctx.fillRect(ix, iy, iw, ih);
    if (border) {
      ctx.fillStyle = border;
      ctx.fillRect(ix, iy, iw, 3);
      ctx.fillRect(ix, iy + ih - 3, iw, 3);
      ctx.fillRect(ix, iy, 3, ih);
      ctx.fillRect(ix + iw - 3, iy, 3, ih);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px "Courier New", monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.lineWidth = Math.max(2, Math.round(size * 0.22));
      ctx.strokeStyle = outlineColor;
      ctx.lineJoin = 'round';
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawSprite(ctx, grid, x, y, scale, paletteOverride) {
    var pal = paletteOverride || SPRITE_PALETTE;
    var sx = Math.round(x);
    var sy = Math.round(y);
    var sc = scale || 2;
    for (var r = 0; r < grid.length; r++) {
      var row = grid[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(sx + c * sc, sy + r * sc, sc, sc);
      }
    }
  }

  function safeName(player, idx) {
    var raw = player && player.name ? String(player.name).trim() : ('Oyuncu' + (idx + 1));
    return raw.slice(0, 7);
  }

  function getPlayerColor(player, idx) {
    if (player && player.color) return player.color;
    return FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
  }

  function formatMedian(val) {
    if (val === null || typeof val !== 'number' || isNaN(val)) return '-';
    var rounded = Math.round(val * 10) / 10;
    return Math.abs(rounded - Math.round(rounded)) < 0.001
      ? String(Math.round(rounded))
      : rounded.toFixed(1);
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = !!api.isHost;
    var duration = typeof api.duration === 'number' ? api.duration : GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var started = false;
    var destroyed = false;
    var animTime = 0;
    var currentTimeLeft = duration;

    // Round & phase state
    var roundIndex = 0; // 0..5
    var phase = 'bidding'; // 'bidding' | 'reveal' | 'final_bonus' | 'done'
    var phaseTimer = BID_DURATION;
    var allLockedPause = -1;
    var lastTickSecond = -1;
    var finalBonusApplied = false;
    var finishRequested = false;

    // Player states keyed by id
    var states = {};
    var localDraft = 12;

    // Reveal data for current round
    var revealData = null;
    // Final bonus summary
    var finalBonusData = null;

    // Visual FX state
    var bgStars = [];
    var sparkles = [];
    var adjFlash = [0, 0, 0, 0, 0, 0];
    var passFlash = 0;
    var lockBtnFlash = 0;
    var chestBounce = 0;
    var bannerFlash = 0;
    var medianLineAnim = 0;

    function initStars() {
      bgStars = [];
      var cols = ['#FFE600', '#00F0FF', '#B366FF', '#00FF9D', '#FF9933'];
      for (var i = 0; i < 28; i++) {
        bgStars.push({
          x: Math.floor(rng() * LOGICAL_W),
          y: Math.floor(rng() * LOGICAL_H),
          size: i % 5 === 0 ? 3 : 2,
          speed: 7 + rng() * 14,
          phase: rng() * Math.PI * 2,
          color: cols[i % cols.length]
        });
      }
    }

    function spawnSparkles(x, y, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = rng() * Math.PI * 2;
        var spd = 35 + rng() * 105;
        sparkles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          life: 0.45 + rng() * 0.45,
          maxLife: 0.9,
          size: rng() > 0.45 ? 3 : 2,
          color: color
        });
      }
    }

    function ensureState(player, idx) {
      if (!player) return null;
      var st = states[player.id];
      if (!st) {
        st = {
          id: player.id,
          slot: idx,
          tokens: START_TOKENS,
          locked: false,
          lockedBid: 0,
          botPlannedBid: 0,
          botLockTimer: 1.5,
          bidHistory: [],
          aggressionSum: 0,
          aggressionCount: 0,
          scoreFlash: 0,
          scoreFlashColor: '#00FF9D',
          tokenFlash: 0,
          lastSeenApiScore: Number(player.score) || 0,
          lastRoundStatus: '',
          lastRoundGain: 0,
          lastRoundTokenDelta: 0
        };
        states[player.id] = st;
      } else {
        st.slot = idx;
      }
      return st;
    }

    function getLocalPlayer() {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === localId) return players[i];
      }
      return players[0] || null;
    }

    function getLocalState() {
      var lp = getLocalPlayer();
      if (!lp) return null;
      return states[lp.id] || null;
    }

    function getRoundConfig(rIdx) {
      var idx = clamp(rIdx, 0, ROUND_REWARDS.length - 1);
      return ROUND_REWARDS[idx];
    }

    function computeDefaultDraft(tokens, rIdx) {
      if (tokens <= 0) return 0;
      var rem = Math.max(1, TOTAL_ROUNDS - rIdx);
      var cfg = getRoundConfig(rIdx);
      var base = tokens / rem;
      var mult = cfg.isBig ? 1.25 : 0.95;
      var val = Math.round(base * mult);
      return clamp(val, 1, tokens);
    }

    function computeBotBid(botPlayer, botState, rIdx) {
      var tokens = botState.tokens;
      var rem = Math.max(1, TOTAL_ROUNDS - rIdx);
      var cfg = getRoundConfig(rIdx);
      var isBig = cfg.isBig;
      var diff = botPlayer.difficulty || 'normal';

      if (tokens <= 0) return 0;

      var avg = tokens / rem;

      if (diff === 'easy') {
        var roll = rng();
        if (roll < 0.26) {
          return 0;
        }
        if (roll < 0.58) {
          // Occasional reasonable mid-range bid so easy bot stays competitive
          var midFactor = 0.78 + rng() * 0.44;
          var mid = Math.round(avg * midFactor + (rng() * 4 - 2));
          return clamp(mid, 1, tokens);
        }
        if (roll < 0.80) {
          // Erratically high bid
          var highFactor = (isBig ? 1.55 : 1.35) + rng() * 0.85;
          var hi = Math.round(avg * highFactor + (rng() * 6 - 2));
          return clamp(hi, 1, tokens);
        }
        // Erratically low bid
        var lowVal = Math.round(1 + rng() * Math.max(3, avg * 0.55));
        return clamp(lowVal, 1, tokens);
      }

      if (diff === 'normal') {
        // Occasionally pass on small round if low on tokens
        if (!isBig && tokens < 18 && rem >= 3 && rng() < 0.28) {
          return 0;
        }
        if (!isBig && rng() < 0.08) {
          return 0;
        }
        var mult = isBig ? (1.18 + rng() * 0.34) : (0.82 + rng() * 0.34);
        if (rem === 1) {
          // Final round: leave some tokens for leftover bonus or compete strongly
          mult = 0.65 + rng() * 0.28;
        }
        var normVal = Math.round(avg * mult + (rng() * 4 - 2));
        return clamp(normVal, 1, tokens);
      }

      // 'hard' AI: models opponents' budgets and aggression, saves for Big Rounds
      var nextIsBig = !!(ROUND_REWARDS[rIdx + 1] && ROUND_REWARDS[rIdx + 1].isBig);
      var oppEstimates = [];
      for (var i = 0; i < players.length; i++) {
        var opp = players[i];
        if (opp.id === botPlayer.id) continue;
        var ost = states[opp.id];
        if (!ost) continue;
        var oppAvg = ost.tokens / rem;
        var histFactor = ost.aggressionCount > 0
          ? clamp(ost.aggressionSum / ost.aggressionCount, 0.7, 1.45)
          : 1.0;
        var roundFactor = isBig ? 1.32 : (nextIsBig ? 0.85 : 0.96);
        if (rem === 1) roundFactor = 0.72;
        var est = Math.round(oppAvg * histFactor * roundFactor);
        if (ost.tokens > 0) {
          oppEstimates.push(clamp(est, 1, ost.tokens));
        }
      }

      oppEstimates.sort(function (a, b) { return a - b; });
      var estMedian = avg;
      if (oppEstimates.length > 0) {
        var mid = Math.floor(oppEstimates.length / 2);
        estMedian = oppEstimates.length % 2 === 1
          ? oppEstimates[mid]
          : (oppEstimates[mid - 1] + oppEstimates[mid]) / 2;
      }

      // Tactical pass on non-big rounds to stockpile for Big Reward rounds (3 & 6)
      if (!isBig && rem >= 2) {
        if ((nextIsBig && tokens < estMedian * (rem - 0.5) && rng() < 0.34) ||
            (cfg.reward <= 25 && tokens < 32 && rng() < 0.25)) {
          return 0;
        }
      }

      // On last round, balance winning +55 vs keeping leftover 5-token chunks (+2 each)
      if (rem === 1) {
        var targetLast = Math.round(estMedian + (rng() * 3 - 1.5));
        if (targetLast <= tokens) {
          // Align leftover near multiple of 5 if close
          var remLeft = tokens - targetLast;
          var mod5 = remLeft % 5;
          if (mod5 === 1 && targetLast + 1 <= tokens) targetLast += 1;
          else if (mod5 === 4 && targetLast > 1) targetLast -= 1;
          return clamp(targetLast, 1, tokens);
        }
        return clamp(Math.floor(tokens * 0.8), 1, tokens);
      }

      var targetHard = Math.round(estMedian + (rng() * 3 - 1.5));
      // Don't blow entire budget on a small round
      if (!isBig) {
        var cap = Math.max(4, Math.round(tokens * (1.35 / rem) + 4));
        if (targetHard > cap) {
          // If opponents are overspending on a small round, pass and save!
          if (rng() < 0.45) return 0;
          targetHard = cap;
        }
      }
      return clamp(targetHard, 1, tokens);
    }

    function setupRound(rIdx) {
      roundIndex = rIdx;
      if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundIndex + 1, TOTAL_ROUNDS);
      phase = 'bidding';
      phaseTimer = BID_DURATION;
      allLockedPause = -1;
      lastTickSecond = -1;
      revealData = null;
      medianLineAnim = 0;
      bannerFlash = 1.0;

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl, i);
        if (!st) continue;
        st.locked = false;
        st.lockedBid = 0;
        st.lastRoundStatus = '';
        st.lastRoundGain = 0;
        st.lastRoundTokenDelta = 0;

        if (isHost && pl.isBot) {
          st.botPlannedBid = computeBotBid(pl, st, rIdx);
          var diff = pl.difficulty || 'normal';
          if (diff === 'easy') {
            st.botLockTimer = 1.1 + rng() * 2.4;
          } else if (diff === 'normal') {
            st.botLockTimer = 0.95 + rng() * 2.0;
          } else {
            st.botLockTimer = 0.85 + rng() * 1.75;
          }
        }
      }

      var lst = getLocalState();
      if (lst) {
        localDraft = computeDefaultDraft(lst.tokens, rIdx);
      } else {
        localDraft = 10;
      }

      if (rIdx > 0 && api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
    }

    function allPlayersLocked() {
      if (players.length === 0) return false;
      for (var i = 0; i < players.length; i++) {
        var st = states[players[i].id];
        if (!st || !st.locked) return false;
      }
      return true;
    }

    function lockPlayerBid(playerId, amount, notifyRemote) {
      var st = states[playerId];
      if (!st || st.locked || phase !== 'bidding') return;
      var clamped = clamp(Math.round(Number(amount) || 0), 0, st.tokens);
      st.lockedBid = clamped;
      st.locked = true;

      if (notifyRemote && isHost && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'lock_notice',
          playerId: playerId,
          round: roundIndex
        });
      }

      if (allPlayersLocked() && allLockedPause < 0) {
        allLockedPause = 0.6;
      }
    }

    function resolveRoundAsHost() {
      var cfg = getRoundConfig(roundIndex);
      var reward = cfg.reward;
      var rem = Math.max(1, TOTAL_ROUNDS - roundIndex);

      var entries = [];
      var activeBids = [];

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl, i);
        if (!st) continue;

        if (!st.locked) {
          if (pl.id === localId) {
            st.lockedBid = clamp(Math.round(localDraft), 0, st.tokens);
          } else if (pl.isBot) {
            st.lockedBid = clamp(Math.round(st.botPlannedBid), 0, st.tokens);
          } else {
            // Unresponsive remote guest defaults to modest average bid or 0
            st.lockedBid = st.tokens > 0 ? computeDefaultDraft(st.tokens, roundIndex) : 0;
          }
          st.locked = true;
        }

        var bid = clamp(Math.round(st.lockedBid), 0, st.tokens);
        st.lockedBid = bid;

        // Track aggression ratio for Hard AI reading future rounds
        if (st.tokens > 0 && bid > 0) {
          var expectedAvg = Math.max(1, st.tokens / rem);
          st.aggressionSum += clamp(bid / expectedAvg, 0.35, 2.2);
          st.aggressionCount += 1;
        }
        st.bidHistory.push(bid);

        var entry = {
          playerId: pl.id,
          slot: i,
          bid: bid,
          dist: Infinity,
          gain: 0,
          tokenDelta: 0,
          status: 'MISS' // 'WIN' | 'TIE' | 'SECOND' | 'PASS' | 'EXTREME' | 'MISS'
        };
        entries.push(entry);
        if (bid > 0) {
          activeBids.push(entry);
        }
      }

      // Sort activeBids ascending by bid
      activeBids.sort(function (a, b) {
        if (a.bid !== b.bid) return a.bid - b.bid;
        return a.slot - b.slot;
      });

      var median = null;
      if (activeBids.length > 0) {
        var n = activeBids.length;
        if (n % 2 === 1) {
          median = activeBids[(n - 1) / 2].bid;
        } else {
          median = (activeBids[n / 2 - 1].bid + activeBids[n / 2].bid) / 2;
        }

        var minDist = Infinity;
        for (var a = 0; a < activeBids.length; a++) {
          activeBids[a].dist = Math.abs(activeBids[a].bid - median);
          if (activeBids[a].dist < minDist) {
            minDist = activeBids[a].dist;
          }
        }

        var winners = [];
        var nonWinners = [];
        for (var w = 0; w < activeBids.length; w++) {
          if (Math.abs(activeBids[w].dist - minDist) < 0.0001) {
            winners.push(activeBids[w]);
          } else {
            nonWinners.push(activeBids[w]);
          }
        }

        // Award primary winners (ties get full/high share)
        var winGain = winners.length <= 2 ? reward : Math.round(reward * 0.8);
        for (var wi = 0; wi < winners.length; wi++) {
          winners[wi].gain = winGain;
          winners[wi].status = winners.length > 1 ? 'TIE' : 'WIN';
        }

        // Award 2nd closest (+10) if not extreme outlier and not already a multi-way tie
        if (winners.length === 1 && nonWinners.length > 0) {
          var secondMin = Infinity;
          for (var s = 0; s < nonWinners.length; s++) {
            if (nonWinners[s].dist < secondMin) {
              secondMin = nonWinners[s].dist;
            }
          }
          var extremeLimit = Math.max(8, median * 0.45);
          for (var s2 = 0; s2 < nonWinners.length; s2++) {
            var cand = nonWinners[s2];
            if (Math.abs(cand.dist - secondMin) < 0.0001) {
              if (cand.dist <= extremeLimit) {
                cand.gain = SECOND_SCORE_GAIN;
                cand.status = 'SECOND';
              } else {
                cand.status = 'EXTREME';
              }
            } else if (cand.dist > extremeLimit) {
              cand.status = 'EXTREME';
            }
          }
        } else {
          var extLim = Math.max(8, median * 0.45);
          for (var nw = 0; nw < nonWinners.length; nw++) {
            if (nonWinners[nw].dist > extLim) {
              nonWinners[nw].status = 'EXTREME';
            }
          }
        }
      }

      // Apply token changes & PASS rewards
      var payloadEntries = [];
      for (var eIdx = 0; eIdx < entries.length; eIdx++) {
        var ent = entries[eIdx];
        var pst = states[ent.playerId];
        if (!pst) continue;

        if (ent.bid === 0) {
          var beforeTok = pst.tokens;
          pst.tokens = Math.min(MAX_TOKENS, pst.tokens + PASS_TOKEN_GAIN);
          ent.tokenDelta = pst.tokens - beforeTok;
          ent.gain = PASS_SCORE_GAIN;
          ent.status = 'PASS';
        } else {
          pst.tokens = Math.max(0, pst.tokens - ent.bid);
          ent.tokenDelta = -ent.bid;
        }

        if (ent.gain > 0 && typeof api.addScore === 'function') {
          api.addScore(ent.playerId, ent.gain);
        }

        payloadEntries.push({
          playerId: ent.playerId,
          slot: ent.slot,
          bid: ent.bid,
          gain: ent.gain,
          tokenDelta: ent.tokenDelta,
          tokensAfter: pst.tokens,
          status: ent.status
        });
      }

      var resultObj = {
        round: roundIndex,
        reward: reward,
        isBig: cfg.isBig,
        median: median,
        entries: payloadEntries
      };

      if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'round_result',
          data: resultObj
        });
      }

      applyRevealResult(resultObj);
    }

    function applyRevealResult(resultObj) {
      if (!resultObj) return;
      phase = 'reveal';
      phaseTimer = REVEAL_DURATION;
      allLockedPause = -1;
      chestBounce = 1.0;
      medianLineAnim = 0;
      bannerFlash = 1.0;

      // Build sorted reveal cards: ascending by bid (0 / PASS on far left, >0 ascending rightwards)
      var sorted = resultObj.entries.slice().sort(function (a, b) {
        if (a.bid !== b.bid) return a.bid - b.bid;
        return a.slot - b.slot;
      });

      var winnerNames = [];
      var localEntry = null;

      for (var i = 0; i < sorted.length; i++) {
        var ent = sorted[i];
        var st = states[ent.playerId];
        if (st) {
          st.locked = true;
          st.lockedBid = ent.bid;
          if (typeof ent.tokensAfter === 'number') {
            st.tokens = ent.tokensAfter;
          }
          st.lastRoundStatus = ent.status;
          st.lastRoundGain = ent.gain;
          st.lastRoundTokenDelta = ent.tokenDelta;
          st.tokenFlash = 0.65;
          if (ent.gain > 0) {
            st.scoreFlash = 0.7;
            st.scoreFlashColor = (ent.status === 'WIN' || ent.status === 'TIE')
              ? '#FFE600'
              : (ent.status === 'SECOND' ? '#00F0FF' : '#00FF9D');
          }
        }
        if (ent.status === 'WIN' || ent.status === 'TIE') {
          var plObj = players[ent.slot];
          winnerNames.push(safeName(plObj, ent.slot));
        }
        if (ent.playerId === localId) {
          localEntry = ent;
        }
      }

      var headline = 'HERKES PAS! (+3J +4P)';
      if (winnerNames.length === 1) {
        headline = '★ ' + winnerNames[0].toUpperCase() + ' KAZANDI! (+' + resultObj.reward + ')';
      } else if (winnerNames.length === 2) {
        headline = '★ BERABERE: ' + winnerNames[0] + ' & ' + winnerNames[1];
      } else if (winnerNames.length > 2) {
        headline = '★ ÇOKLU ORTANCA EŞİTLİĞİ!';
      }

      revealData = {
        round: resultObj.round,
        reward: resultObj.reward,
        isBig: resultObj.isBig,
        median: resultObj.median,
        sorted: sorted,
        headline: headline
      };

      // Audio & visual feedback
      spawnSparkles(180, 148, resultObj.isBig ? '#FFE600' : '#00FF9D', resultObj.isBig ? 22 : 14);
      if (typeof api.burst === 'function') {
        api.burst(180, 148, resultObj.isBig ? '#FFE600' : '#00F0FF', resultObj.isBig ? 20 : 12);
      }

      if (localEntry) {
        var scoreSlotX = SCORE_START_X + localEntry.slot * (SCORE_CARD_W + SCORE_GAP) + SCORE_CARD_W / 2;
        if (localEntry.status === 'WIN' || localEntry.status === 'TIE') {
          if (api.sfx && typeof api.sfx.win === 'function') api.sfx.win();
          if (typeof api.shake === 'function') api.shake(resultObj.isBig ? 7 : 4);
          if (typeof api.popup === 'function') {
            api.popup(scoreSlotX, 506, '+' + localEntry.gain, '#FFE600');
          }
        } else if (localEntry.status === 'SECOND') {
          if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
          if (typeof api.popup === 'function') {
            api.popup(scoreSlotX, 506, '+' + localEntry.gain, '#00F0FF');
          }
        } else if (localEntry.status === 'PASS') {
          if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
          if (typeof api.popup === 'function') {
            api.popup(scoreSlotX, 506, '+' + localEntry.gain, '#00FF9D');
          }
        } else {
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        }
      }
    }

    function applyFinalLeftoverBonus(remoteBonuses) {
      if (finalBonusApplied) return;
      finalBonusApplied = true;
      phase = 'final_bonus';
      phaseTimer = FINAL_BONUS_DURATION;
      bannerFlash = 1.0;

      var bonusList = [];
      if (Array.isArray(remoteBonuses)) {
        bonusList = remoteBonuses;
      } else {
        for (var i = 0; i < players.length; i++) {
          var pl = players[i];
          var st = states[pl.id];
          var tok = st ? st.tokens : 0;
          var bonus = Math.floor(tok / LEFTOVER_TOKEN_UNIT) * LEFTOVER_UNIT_SCORE;
          if (isHost && bonus > 0 && typeof api.addScore === 'function') {
            api.addScore(pl.id, bonus);
          }
          bonusList.push({
            playerId: pl.id,
            slot: i,
            tokens: tok,
            bonus: bonus
          });
        }
        if (isHost && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'final_bonus',
            bonuses: bonusList
          });
        }
      }

      finalBonusData = bonusList;

      for (var b = 0; b < bonusList.length; b++) {
        var item = bonusList[b];
        var bst = states[item.playerId];
        if (bst && item.bonus > 0) {
          bst.scoreFlash = 1.0;
          bst.scoreFlashColor = '#FFE600';
          if (item.playerId === localId && typeof api.popup === 'function') {
            var sx = SCORE_START_X + item.slot * (SCORE_CARD_W + SCORE_GAP) + SCORE_CARD_W / 2;
            api.popup(sx, 506, '+' + item.bonus, '#FFE600');
          }
        }
      }

      if (api.sfx && typeof api.sfx.win === 'function') {
        api.sfx.win();
      }
      spawnSparkles(180, 148, '#FFE600', 26);
      if (typeof api.burst === 'function') {
        api.burst(180, 148, '#FFE600', 22);
      }
    }

    function adjustLocalDraft(delta, btnIdx) {
      if (phase !== 'bidding') return;
      var lst = getLocalState();
      if (!lst || lst.locked) return;
      var nextVal = clamp(localDraft + delta, 0, lst.tokens);
      if (nextVal !== localDraft) {
        localDraft = nextVal;
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      } else {
        if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
      }
      if (typeof btnIdx === 'number' && btnIdx >= 0 && btnIdx < adjFlash.length) {
        adjFlash[btnIdx] = 1.0;
      }
    }

    function setLocalPass() {
      if (phase !== 'bidding') return;
      var lst = getLocalState();
      if (!lst || lst.locked) return;
      localDraft = 0;
      passFlash = 1.0;
      if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
    }

    function confirmLocalLock() {
      if (phase !== 'bidding') return;
      var lst = getLocalState();
      if (!lst || lst.locked) return;

      var amount = clamp(Math.round(localDraft), 0, lst.tokens);
      localDraft = amount;
      lockBtnFlash = 1.0;

      if (api.sfx && typeof api.sfx.good === 'function') {
        api.sfx.good();
      }
      if (typeof api.burst === 'function') {
        api.burst(180, LOCK_Y + LOCK_H / 2, '#00FF9D', 10);
      }

      if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'bid',
          amount: amount,
          round: roundIndex
        });
      }

      lockPlayerBid(localId, amount, isHost);

      // Speed up remaining bots slightly so player never waits long after locking
      if (isHost) {
        for (var i = 0; i < players.length; i++) {
          var pl = players[i];
          var st = states[pl.id];
          if (pl.isBot && st && !st.locked && st.botLockTimer > 0.65) {
            st.botLockTimer = 0.25 + rng() * 0.4;
          }
        }
      }
    }

    // ==================== LIFECYCLE ====================

    function start() {
      started = true;
      destroyed = false;
      animTime = 0;
      currentTimeLeft = duration;
      finalBonusApplied = false;
      finishRequested = false;
      states = {};
      sparkles = [];
      finalBonusData = null;
      revealData = null;

      initStars();
      for (var i = 0; i < players.length; i++) {
        ensureState(players[i], i);
      }

      if (api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }

      setupRound(0);
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient stars
      for (var s = 0; s < bgStars.length; s++) {
        var stBg = bgStars[s];
        stBg.y -= stBg.speed * safeDt;
        if (stBg.y < -4) {
          stBg.y = LOGICAL_H + 4;
          stBg.x = Math.floor(rng() * LOGICAL_W);
        }
      }

      // Sparkles
      for (var p = sparkles.length - 1; p >= 0; p--) {
        var sp = sparkles[p];
        sp.life -= safeDt;
        sp.x += sp.vx * safeDt;
        sp.y += sp.vy * safeDt;
        sp.vy += 190 * safeDt;
        if (sp.life <= 0) sparkles.splice(p, 1);
      }

      // UI flash decay
      for (var f = 0; f < adjFlash.length; f++) {
        if (adjFlash[f] > 0) adjFlash[f] = Math.max(0, adjFlash[f] - safeDt * 6.5);
      }
      if (passFlash > 0) passFlash = Math.max(0, passFlash - safeDt * 5.5);
      if (lockBtnFlash > 0) lockBtnFlash = Math.max(0, lockBtnFlash - safeDt * 4.5);
      if (chestBounce > 0) chestBounce = Math.max(0, chestBounce - safeDt * 3.2);
      if (bannerFlash > 0) bannerFlash = Math.max(0, bannerFlash - safeDt * 2.4);
      if (phase === 'reveal' && medianLineAnim < 1) {
        medianLineAnim = Math.min(1, medianLineAnim + safeDt * 5.2);
      }

      if (!started) return;

      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, currentTimeLeft - safeDt);
      }

      // Track score flash for guest / external updates
      for (var pi = 0; pi < players.length; pi++) {
        var pl = players[pi];
        var pst = ensureState(pl, pi);
        if (!pst) continue;
        if (pst.scoreFlash > 0) pst.scoreFlash = Math.max(0, pst.scoreFlash - safeDt);
        if (pst.tokenFlash > 0) pst.tokenFlash = Math.max(0, pst.tokenFlash - safeDt);

        var apiSc = Number(pl.score) || 0;
        if (!isHost && apiSc > pst.lastSeenApiScore) {
          pst.scoreFlash = 0.6;
          pst.scoreFlashColor = '#FFE600';
        }
        pst.lastSeenApiScore = apiSc;
      }

      // Safety net if global timer is almost out in non-turn-based mode
      if (isHost && !api.turnBased && !finalBonusApplied && currentTimeLeft <= 0.15) {
        if (phase === 'bidding') {
          resolveRoundAsHost();
        }
        applyFinalLeftoverBonus(null);
        return;
      }

      if (phase === 'bidding') {
        phaseTimer = Math.max(0, phaseTimer - safeDt);

        // Countdown tick SFX in last 2 seconds if local hasn't locked
        var lst = getLocalState();
        var secCeil = Math.ceil(phaseTimer);
        if (lst && !lst.locked && secCeil <= 2 && secCeil > 0 && secCeil !== lastTickSecond) {
          lastTickSecond = secCeil;
          if (api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
        }

        // Bot lock timers (Host authoritative)
        if (isHost) {
          for (var bi = 0; bi < players.length; bi++) {
            var bpl = players[bi];
            var bst = states[bpl.id];
            if (bpl.isBot && bst && !bst.locked) {
              bst.botLockTimer -= safeDt;
              if (bst.botLockTimer <= 0) {
                lockPlayerBid(bpl.id, bst.botPlannedBid, true);
              }
            }
          }
        }

        // Early reveal once all players locked
        if (allLockedPause >= 0) {
          allLockedPause -= safeDt;
          if (allLockedPause <= 0 && isHost) {
            resolveRoundAsHost();
            return;
          }
        }

        // Timer expiry auto-locks local draft and resolves
        if (phaseTimer <= 0) {
          if (lst && !lst.locked) {
            var autoBid = clamp(Math.round(localDraft), 0, lst.tokens);
            if (!isHost && typeof api.sendAction === 'function') {
              api.sendAction({
                type: 'bid',
                amount: autoBid,
                round: roundIndex
              });
            }
            lockPlayerBid(localId, autoBid, isHost);
          }
          if (isHost) {
            resolveRoundAsHost();
          }
        }
      } else if (phase === 'reveal') {
        phaseTimer = Math.max(0, phaseTimer - safeDt);
        if (phaseTimer <= 0) {
          if (roundIndex + 1 < TOTAL_ROUNDS) {
            setupRound(roundIndex + 1);
          } else {
            if (isHost) {
              applyFinalLeftoverBonus(null);
            } else if (!finalBonusApplied) {
              // Guest waits briefly for host final_bonus or falls back cleanly
              applyFinalLeftoverBonus(null);
            }
          }
        }
      } else if (phase === 'final_bonus') {
        phaseTimer = Math.max(0, phaseTimer - safeDt);
        if (phaseTimer <= 0) {
          phase = 'done';
          if (isHost && !finishRequested && typeof api.finish === 'function') {
            finishRequested = true;
            api.finish();
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || phase !== 'bidding') return;
      if (playerId && playerId !== localId) return;

      // PASS (0) button
      if (pointInRect(x, y, PASS_X, PASS_Y, PASS_W, PASS_H)) {
        setLocalPass();
        return;
      }

      // 6 adjust buttons (-10, -5, -1, +1, +5, +10)
      for (var i = 0; i < ADJ_DELTAS.length; i++) {
        var bx = ADJ_START_X + i * (ADJ_W + ADJ_GAP);
        if (pointInRect(x, y, bx, ADJ_Y, ADJ_W, ADJ_H)) {
          adjustLocalDraft(ADJ_DELTAS[i], i);
          return;
        }
      }

      // Giant green LOCK button
      if (pointInRect(x, y, LOCK_X, LOCK_Y, LOCK_W, LOCK_H)) {
        confirmLocalLock();
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || phase !== 'bidding') return;
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        adjustLocalDraft(-1, 2);
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        adjustLocalDraft(1, 3);
      } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
        adjustLocalDraft(-5, 1);
      } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
        adjustLocalDraft(5, 4);
      } else if (key === '0' || key === 'p' || key === 'P') {
        setLocalPass();
      } else if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        confirmLocalLock();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || !action) return;

      if (action.type === 'bid') {
        if (!isHost) return;
        if (!playerId || playerId === localId) return;
        if (typeof action.round === 'number' && action.round !== roundIndex) return;
        lockPlayerBid(playerId, action.amount, true);
      } else if (action.type === 'lock_notice') {
        if (isHost) return;
        if (typeof action.round === 'number' && action.round !== roundIndex) return;
        var st = states[action.playerId];
        if (st && action.playerId !== localId) {
          st.locked = true;
        }
      } else if (action.type === 'round_result') {
        if (isHost) return;
        if (action.data) {
          roundIndex = action.data.round;
          if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundIndex + 1, TOTAL_ROUNDS);
          applyRevealResult(action.data);
        }
      } else if (action.type === 'final_bonus') {
        if (isHost) return;
        applyFinalLeftoverBonus(action.bonuses || null);
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx, isBig) {
      var topCol = isBig ? '#1F1830' : '#121024';
      var midCol = isBig ? '#1D1A38' : '#1B1936';
      var botCol = '#121024';

      ctx.fillStyle = topCol;
      ctx.fillRect(0, 0, LOGICAL_W, 136);
      drawDitherBand(ctx, 0, 136, LOGICAL_W, 64, topCol, midCol);
      ctx.fillStyle = midCol;
      ctx.fillRect(0, 200, LOGICAL_W, 240);
      drawDitherBand(ctx, 0, 440, LOGICAL_W, 64, midCol, botCol);
      ctx.fillStyle = botCol;
      ctx.fillRect(0, 504, LOGICAL_W, LOGICAL_H - 504);

      // Crisp 20px subtle grid
      ctx.fillStyle = isBig ? 'rgba(255, 230, 0, 0.05)' : 'rgba(100, 120, 195, 0.045)';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 2, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 2);
      }

      // Floating neon pixel dust
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var a = 0.18 + 0.32 * (0.5 + 0.5 * Math.sin(animTime * 3.0 + st.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = isBig && i % 2 === 0 ? '#FFE600' : st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
      }
      ctx.globalAlpha = 1;
    }

    function renderTopBand(ctx, localSt, cfg) {
      var isBig = cfg.isBig;
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 10);
      var borderCol = isBig ? (pulse > 0.5 ? '#FFE600' : '#FF9933') : '#FFE600';
      var fillCol = isBig ? '#231D2E' : '#1B1E38';

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, fillCol, borderCol, '#090A14');

      // Decorative pixel corner bolts
      ctx.fillStyle = borderCol;
      ctx.fillRect(TOP_X + 5, TOP_Y + 5, 3, 3);
      ctx.fillRect(TOP_X + TOP_W - 8, TOP_Y + 5, 3, 3);

      // Dividers between 3 blocks
      ctx.fillStyle = '#333C6B';
      ctx.fillRect(114, TOP_Y + 9, 2, TOP_H - 18);
      ctx.fillRect(226, TOP_Y + 9, 2, TOP_H - 18);

      // LEFT BLOCK: İHALE X/8 + Phase timer (x: 16..112, cx = 64)
      drawText(
        ctx,
        'İHALE ' + (roundIndex + 1) + '/' + TOTAL_ROUNDS,
        64,
        TOP_Y + 14,
        9.5,
        '#9AA6D1',
        'center',
        '#090A14'
      );

      var timerTxt = phase === 'bidding'
        ? phaseTimer.toFixed(1) + 's'
        : (phase === 'reveal' ? 'AÇILDI!' : 'BONUS!');
      var timerCol = phase === 'bidding'
        ? (phaseTimer <= 1.5 ? '#FF3366' : '#00F0FF')
        : '#FFE600';
      drawText(ctx, timerTxt, 64, TOP_Y + 34, 15, timerCol, 'center', '#090A14');

      // Mini timer bar (y: 56..63)
      var barX = 22;
      var barW = 84;
      var barY = TOP_Y + 47;
      var barH = 7;
      ctx.fillStyle = '#0B0D1A';
      ctx.fillRect(barX, barY, barW, barH);
      var ratio = phase === 'bidding'
        ? clamp(phaseTimer / BID_DURATION, 0, 1)
        : (phase === 'reveal' ? clamp(phaseTimer / REVEAL_DURATION, 0, 1) : 1);
      ctx.fillStyle = phase === 'bidding'
        ? (phaseTimer <= 1.5 ? '#FF3366' : '#00F0FF')
        : '#FFE600';
      ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * ratio), barH - 2);

      // CENTER BLOCK: Local remaining tokens (x: 118..224, cx = 171)
      var tok = localSt ? localSt.tokens : 0;
      drawText(ctx, 'JETON: ' + tok, 171, TOP_Y + 16, 10, '#FFE600', 'center', '#090A14');

      // Coin sprite + large crisp number
      drawSprite(ctx, SPRITE_COIN, 132, TOP_Y + 28, 2.5);
      var tokCol = tok <= 10 ? '#FF3366' : (tok <= 25 ? '#FF9933' : '#FFFFFF');
      drawText(ctx, String(tok), 178, TOP_Y + 36, 18, tokCol, 'center', '#090A14');

      drawText(ctx, 'SONDA 5J = +2P', 171, TOP_Y + 53, 7.5, '#8F9BC7', 'center', '#090A14');

      // RIGHT BLOCK: Round reward (x: 230..344, cx = 287)
      if (isBig) {
        var bigCol = pulse > 0.5 ? '#FFE600' : '#FFFFFF';
        drawText(ctx, '★ BÜYÜK ÖDÜL', 287, TOP_Y + 15, 9, bigCol, 'center', '#090A14');
        drawText(ctx, '★ +' + cfg.reward, 287, TOP_Y + 36, 17, '#FFE600', 'center', '#090A14');
      } else {
        drawText(ctx, 'TUR ÖDÜLÜ', 287, TOP_Y + 15, 9, '#00FF9D', 'center', '#090A14');
        drawText(ctx, '+' + cfg.reward, 287, TOP_Y + 36, 17, '#00FF9D', 'center', '#090A14');
      }
      drawText(ctx, '2. +10 | PAS +4', 287, TOP_Y + 53, 7.5, '#9AA6D1', 'center', '#090A14');
    }

    function renderAuctionTable(ctx, cfg) {
      var isBig = cfg.isBig;
      var borderCol = phase === 'reveal'
        ? '#00F0FF'
        : (isBig ? '#FFE600' : '#3E4A84');
      drawBox(ctx, TABLE_X, TABLE_Y, TABLE_W, TABLE_H, '#161A33', borderCol, '#090A14');

      // Inner dark textured auction felt surface
      drawTileRect(ctx, TABLE_X + 6, TABLE_Y + 6, TABLE_W - 12, TABLE_H - 12, 'grid', '#121024');
      ctx.fillStyle = 'rgba(18, 16, 36, 0.45)';
      ctx.fillRect(TABLE_X + 6, TABLE_Y + 6, TABLE_W - 12, TABLE_H - 12);
      ctx.fillStyle = isBig ? 'rgba(255, 230, 0, 0.14)' : 'rgba(65, 82, 145, 0.25)';
      ctx.fillRect(TABLE_X + 6, TABLE_Y + 6, TABLE_W - 12, 2);
      ctx.fillRect(TABLE_X + 6, TABLE_Y + TABLE_H - 8, TABLE_W - 12, 2);

      // Corner rivets
      ctx.fillStyle = isBig ? '#FFE600' : '#4E5C9E';
      ctx.fillRect(TABLE_X + 8, TABLE_Y + 8, 4, 4);
      ctx.fillRect(TABLE_X + TABLE_W - 12, TABLE_Y + 8, 4, 4);
      ctx.fillRect(TABLE_X + 8, TABLE_Y + TABLE_H - 12, 4, 4);
      ctx.fillRect(TABLE_X + TABLE_W - 12, TABLE_Y + TABLE_H - 12, 4, 4);

      // Header Rule / Median strip (y = 102)
      if (phase === 'final_bonus' || phase === 'done') {
        drawText(ctx, '★ ' + TOTAL_ROUNDS + '. TUR SONU JETON BONUSU ★', 180, TABLE_Y + 18, 10, '#FFE600', 'center', '#090A14');
      } else if (phase === 'reveal' && revealData) {
        if (revealData.median !== null) {
          drawText(
            ctx,
            'ORTANCA DEĞER: ' + formatMedian(revealData.median),
            180,
            TABLE_Y + 18,
            11,
            '#00F0FF',
            'center',
            '#090A14'
          );
        } else {
          drawText(ctx, 'HERKES PAS VERDİ (+3J +4P)', 180, TABLE_Y + 18, 10, '#00FF9D', 'center', '#090A14');
        }
      } else {
        drawText(
          ctx,
          'ORTANCAYA EN YAKIN KAZANIR',
          180,
          TABLE_Y + 18,
          9.5,
          '#FFE600',
          'center',
          '#090A14'
        );
      }

      // Center Chest Stage (y: 114..180)
      var chestX = 180;
      var chestY = TABLE_Y + 58;
      var bounceOff = phase === 'reveal'
        ? -Math.round(Math.sin(chestBounce * Math.PI) * 7)
        : Math.round(Math.sin(animTime * 4) * 1.5);

      // Bayer-dithered radial glow behind chest + stepped pixel contact shadow
      if (isBig || phase === 'reveal' || phase === 'final_bonus') {
        var glowDens = 0.26 + 0.12 * Math.sin(animTime * 8);
        drawDitherRadial(ctx, chestX, chestY, 34, isBig ? '#FFE600' : '#00F0FF', glowDens);
      }
      drawContactShadow(ctx, chestX, chestY + 18, 22, 5);

      var chestSprite = (phase === 'reveal' || phase === 'final_bonus' || phase === 'done')
        ? SPRITE_CHEST_OPEN
        : SPRITE_CHEST_CLOSED;
      // Chest grid is 14x13 -> at scale 3 => 42x39
      drawSprite(ctx, chestSprite, chestX - 21, chestY - 20 + bounceOff, 3);

      // Left info cluster around chest (cx = 78)
      var lockedCnt = 0;
      for (var li = 0; li < players.length; li++) {
        var lstCheck = states[players[li].id];
        if (lstCheck && lstCheck.locked) lockedCnt++;
      }
      drawText(ctx, 'KİLİTLİ', 76, TABLE_Y + 42, 8.5, '#9AA6D1', 'center', '#090A14');
      drawText(
        ctx,
        lockedCnt + '/' + players.length,
        76,
        TABLE_Y + 57,
        12,
        lockedCnt === players.length ? '#00FF9D' : '#FFFFFF',
        'center',
        '#090A14'
      );
      // 4 mini LED pips
      var pipStart = 76 - (players.length * 10 - 4) / 2;
      for (var pi = 0; pi < players.length; pi++) {
        var pst = states[players[pi].id];
        ctx.fillStyle = (pst && pst.locked) ? '#00FF9D' : '#262E54';
        ctx.fillRect(Math.round(pipStart + pi * 10), TABLE_Y + 69, 6, 6);
      }

      // Right info cluster around chest (cx = 284)
      var rewardTitle = isBig ? '★ BÜYÜK' : 'SANDIK';
      drawText(ctx, rewardTitle, 284, TABLE_Y + 42, 8.5, isBig ? '#FFE600' : '#9AA6D1', 'center', '#090A14');
      drawText(
        ctx,
        '+' + cfg.reward + ' P',
        284,
        TABLE_Y + 58,
        13,
        isBig ? '#FFE600' : '#00FF9D',
        'center',
        '#090A14'
      );
      drawText(ctx, 'PAS: +3J +4P', 284, TABLE_Y + 72, 7.5, '#00F0FF', 'center', '#090A14');

      // Sub-banner right below chest (y = 175)
      if (phase === 'reveal' && revealData) {
        drawText(ctx, revealData.headline, 180, TABLE_Y + 91, 8.5, '#FFE600', 'center', '#090A14');
      } else if (phase === 'final_bonus' || phase === 'done') {
        drawText(ctx, 'ARTAN HER 5 JETON = +2 PUAN!', 180, TABLE_Y + 91, 8.5, '#00FF9D', 'center', '#090A14');
      } else {
        var localSt = getLocalState();
        var subMsg = (localSt && localSt.locked)
          ? 'TEKLİFİN GİZLİCE KİLİTLENDİ!'
          : 'GİZLİ TEKLİFİNİ SEÇ VE KİLİTLE';
        var subCol = (localSt && localSt.locked) ? '#00FF9D' : '#8F9BC7';
        drawText(ctx, subMsg, 180, TABLE_Y + 91, 8, subCol, 'center', '#090A14');
      }

      // 4 Bid Cards Area (y: 196..298 inside table y:84..312)
      renderTableCards(ctx);
    }

    function renderTableCards(ctx) {
      var count = players.length;
      if (count === 0) return;

      var cardW = 72;
      var cardH = 92;
      var gap = 8;
      var totalW = count * cardW + (count - 1) * gap;
      var startX = Math.round(180 - totalW / 2);
      var cardY = TABLE_Y + 120; // y = 204..296

      if (phase === 'final_bonus' || phase === 'done') {
        var bList = finalBonusData || [];
        for (var bi = 0; bi < count; bi++) {
          var bpl = players[bi];
          var bst = states[bpl.id];
          var bEntry = bList[bi] || { tokens: bst ? bst.tokens : 0, bonus: 0 };
          var bx = startX + bi * (cardW + gap);
          var bcx = bx + cardW / 2;
          var hasB = bEntry.bonus > 0;
          drawBox(
            ctx,
            bx,
            cardY,
            cardW,
            cardH,
            hasB ? '#242112' : '#181C36',
            hasB ? '#FFE600' : '#353F73',
            '#090A14'
          );
          drawText(ctx, safeName(bpl, bi), bcx, cardY + 15, 8.5, getPlayerColor(bpl, bi), 'center', '#090A14');
          drawText(ctx, 'J:' + bEntry.tokens, bcx, cardY + 42, 13, '#FFE600', 'center', '#090A14');
          drawText(ctx, 'KALAN', bcx, cardY + 60, 7, '#9AA6D1', 'center', '#090A14');
          drawText(
            ctx,
            '+' + bEntry.bonus + ' P',
            bcx,
            cardY + 78,
            11,
            hasB ? '#00FF9D' : '#6F7CA8',
            'center',
            '#090A14'
          );
        }
        return;
      }

      if (phase === 'reveal' && revealData) {
        var sorted = revealData.sorted;
        var activeCardXs = [];

        for (var si = 0; si < sorted.length; si++) {
          var ent = sorted[si];
          var pl = players[ent.slot];
          var sx = startX + si * (cardW + gap);
          var scx = sx + cardW / 2;

          if (ent.bid > 0) {
            activeCardXs.push(scx);
          }

          var isWin = ent.status === 'WIN' || ent.status === 'TIE';
          var isSecond = ent.status === 'SECOND';
          var isPass = ent.status === 'PASS';
          var isExt = ent.status === 'EXTREME';

          var fillC = isWin
            ? '#2B2412'
            : (isSecond ? '#13273A' : (isPass ? '#142925' : '#1A1D36'));
          var borderC = isWin
            ? '#FFE600'
            : (isSecond ? '#00F0FF' : (isPass ? '#00FF9D' : (isExt ? '#FF3366' : '#3B4578')));

          drawBox(ctx, sx, cardY, cardW, cardH, fillC, borderC, '#090A14');

          // Top player color bar
          ctx.fillStyle = getPlayerColor(pl, ent.slot);
          ctx.fillRect(sx + 4, cardY + 4, cardW - 8, 3);

          // Name
          drawText(ctx, safeName(pl, ent.slot), scx, cardY + 17, 8, '#F2F5FF', 'center', '#090A14');

          // Bid value
          var bidLabel = isPass ? 'PAS' : String(ent.bid);
          var bidCol = isWin ? '#FFE600' : (isPass ? '#00FF9D' : '#FFFFFF');
          drawText(ctx, bidLabel, scx, cardY + 42, isPass ? 13 : 18, bidCol, 'center', '#090A14');

          // Status badge
          var stTxt = 'YAKLAŞTI';
          var stCol = '#8F9BC7';
          if (ent.status === 'WIN') { stTxt = '★ KAZANDI'; stCol = '#FFE600'; }
          else if (ent.status === 'TIE') { stTxt = '★ EŞİT'; stCol = '#FFE600'; }
          else if (ent.status === 'SECOND') { stTxt = '2. YAKIN'; stCol = '#00F0FF'; }
          else if (ent.status === 'PASS') { stTxt = '+3 JETON'; stCol = '#00FF9D'; }
          else if (ent.status === 'EXTREME') { stTxt = 'UÇUK!'; stCol = '#FF3366'; }
          drawText(ctx, stTxt, scx, cardY + 63, 7.5, stCol, 'center', '#090A14');

          // Points gained
          var gainTxt = ent.gain > 0 ? ('+' + ent.gain + ' P') : '+0';
          var gainCol = isWin ? '#FFE600' : (isSecond ? '#00F0FF' : (isPass ? '#00FF9D' : '#65709C'));
          drawText(ctx, gainTxt, scx, cardY + 79, 10, gainCol, 'center', '#090A14');
        }

        // Neon Median Line overlay across active (>0) sorted cards
        if (revealData.median !== null && activeCardXs.length > 0) {
          var mCount = activeCardXs.length;
          var medX;
          if (mCount % 2 === 1) {
            medX = activeCardXs[(mCount - 1) / 2];
          } else {
            medX = (activeCardXs[mCount / 2 - 1] + activeCardXs[mCount / 2]) / 2;
          }

          var lineTop = cardY - 12;
          var lineBottom = cardY + cardH + 6;
          var curBottom = lineTop + (lineBottom - lineTop) * medianLineAnim;

          ctx.save();
          // Outer neon glow
          ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
          ctx.fillRect(Math.round(medX - 3), lineTop, 6, Math.round(curBottom - lineTop));
          // Crisp dashed center neon line
          ctx.fillStyle = '#00F0FF';
          for (var ly = lineTop; ly < curBottom; ly += 8) {
            ctx.fillRect(Math.round(medX - 1), Math.round(ly), 2, Math.min(5, Math.round(curBottom - ly)));
          }
          // Top median marker pill
          var pillW = 62;
          var pillX = clamp(Math.round(medX - pillW / 2), TABLE_X + 10, TABLE_X + TABLE_W - 10 - pillW);
          var pillY = cardY - 16;
          ctx.fillStyle = '#090A14';
          ctx.fillRect(pillX - 1, pillY - 1, pillW + 2, 15);
          ctx.fillStyle = '#00F0FF';
          ctx.fillRect(pillX, pillY, pillW, 13);
          drawText(
            ctx,
            'ORT:' + formatMedian(revealData.median),
            pillX + pillW / 2,
            pillY + 6.5,
            8,
            '#090A14',
            'center',
            null
          );
          ctx.restore();
        }

        // Bottom ascending indicator
        drawText(ctx, 'AZ ◄━━━ SIRALI TEKLİFLER ━━━► ÇOK', 180, TABLE_Y + 220, 7, '#6F7CA8', 'center', '#090A14');
        return;
      }

      // BIDDING PHASE: 4 closed/secret player bid cards
      for (var i = 0; i < count; i++) {
        var bPlayer = players[i];
        var st = states[bPlayer.id];
        var cxCardX = startX + i * (cardW + gap);
        var cxCenter = cxCardX + cardW / 2;
        var isLocal = bPlayer.id === localId;
        var isLocked = !!(st && st.locked);

        var cFill = isLocked ? '#142925' : '#1A1F3C';
        var cBorder = isLocked ? '#00FF9D' : (isLocal ? '#FFE600' : '#3A4478');
        drawBox(ctx, cxCardX, cardY, cardW, cardH, cFill, cBorder, '#090A14');

        // Top player color stripe
        ctx.fillStyle = getPlayerColor(bPlayer, i);
        ctx.fillRect(cxCardX + 4, cardY + 4, cardW - 8, 3);

        // Name
        drawText(ctx, safeName(bPlayer, i), cxCenter, cardY + 18, 8.5, '#F2F5FF', 'center', '#090A14');

        if (isLocked) {
          if (isLocal) {
            // Show own secret locked bid clearly
            var myBidStr = st.lockedBid === 0 ? 'PAS' : String(st.lockedBid);
            drawText(ctx, myBidStr, cxCenter, cardY + 46, st.lockedBid === 0 ? 13 : 18, '#00FF9D', 'center', '#090A14');
            drawText(ctx, '✓ KİLİTLİ', cxCenter, cardY + 74, 8, '#00FF9D', 'center', '#090A14');
          } else {
            // Closed card back with pixel lock icon
            drawSprite(ctx, SPRITE_LOCK, cxCenter - 8, cardY + 34, 2);
            drawText(ctx, '✓ GİZLİ', cxCenter, cardY + 74, 8, '#00FF9D', 'center', '#090A14');
          }
        } else {
          // Thinking / Selecting animation
          var blink = Math.sin(animTime * 6 + i * 1.4) > 0;
          drawText(
            ctx,
            '?',
            cxCenter,
            cardY + 47,
            20,
            isLocal ? '#FFE600' : (blink ? '#00F0FF' : '#5866A3'),
            'center',
            '#090A14'
          );
          drawText(
            ctx,
            isLocal ? 'SEÇİYOR' : 'DÜŞÜNÜR',
            cxCenter,
            cardY + 74,
            7.5,
            isLocal ? '#FFE600' : '#808DBB',
            'center',
            '#090A14'
          );
        }
      }

      drawText(ctx, 'KARTLAR HERKES KİLİTLEYİNCE AÇILIR', 180, TABLE_Y + 220, 7, '#6F7CA8', 'center', '#090A14');
    }

    function renderBidPanel(ctx, localSt) {
      var isBidding = phase === 'bidding';
      var isLocked = !!(localSt && localSt.locked);
      var interactive = isBidding && !isLocked;

      // Top + middle control container (y: 322..440)
      drawBox(
        ctx,
        PANEL_X,
        PANEL_Y,
        PANEL_W,
        PANEL_TOP_H,
        '#1B1E38',
        interactive ? '#FFE600' : (isLocked ? '#00FF9D' : '#3A4478'),
        '#090A14'
      );

      // ROW 1 LEFT: Big bid readout (x: 24..228, y: 330..378, h: 48)
      var dispBorder = interactive ? '#FFE600' : (isLocked ? '#00FF9D' : '#3A4478');
      drawBox(ctx, DISP_X, DISP_Y, DISP_W, DISP_H, '#0D1022', dispBorder, null);

      var shownBid = isLocked && localSt ? localSt.lockedBid : localDraft;
      var dispText = shownBid === 0 ? 'TEKLİF: PAS (0)' : ('TEKLİF: ' + shownBid);
      var dispCol = shownBid === 0
        ? '#00F0FF'
        : (isLocked ? '#00FF9D' : '#FFE600');
      drawText(ctx, dispText, DISP_X + DISP_W / 2, DISP_Y + DISP_H / 2, shownBid === 0 ? 13.5 : 16.5, dispCol, 'center', '#090A14');

      // ROW 1 RIGHT: Fast PAS (0) button (x: 236..336, y: 330..378, h: 48)
      var passActive = shownBid === 0;
      var passPress = passFlash > 0 ? 2 : 0;
      var passFill = !interactive
        ? '#14182D'
        : (passActive ? '#113A42' : '#1E254B');
      var passBorder = !interactive
        ? '#313966'
        : (passActive ? '#00F0FF' : '#7E8CD1');

      drawBox(ctx, PASS_X, PASS_Y + passPress, PASS_W, PASS_H - passPress, passFill, passBorder, '#090A14');
      drawText(
        ctx,
        'PAS (0)',
        PASS_X + PASS_W / 2,
        PASS_Y + 17 + passPress * 0.5,
        11,
        interactive ? (passActive ? '#00F0FF' : '#FFFFFF') : '#66719E',
        'center',
        '#090A14'
      );
      drawText(
        ctx,
        '+3J  +4P',
        PASS_X + PASS_W / 2,
        PASS_Y + 34 + passPress * 0.5,
        8,
        interactive ? '#00FF9D' : '#4E5882',
        'center',
        '#090A14'
      );

      // ROW 2: 6 Wide Touch Adjust Buttons (y: 386..434, h: 48)
      for (var i = 0; i < ADJ_DELTAS.length; i++) {
        var bx = ADJ_START_X + i * (ADJ_W + ADJ_GAP);
        var isNeg = ADJ_DELTAS[i] < 0;
        var flash = adjFlash[i];
        var pressOff = flash > 0.2 ? 2 : 0;

        var bFill;
        var bBorder;
        var bTxtCol;
        if (!interactive) {
          bFill = '#14182D';
          bBorder = '#2C345C';
          bTxtCol = '#58628E';
        } else if (isNeg) {
          bFill = flash > 0.1 ? '#571C36' : '#2D162C';
          bBorder = flash > 0.1 ? '#FFFFFF' : '#FF3366';
          bTxtCol = '#FF8FA8';
        } else {
          bFill = flash > 0.1 ? '#155469' : '#132A40';
          bBorder = flash > 0.1 ? '#FFFFFF' : '#00F0FF';
          bTxtCol = '#7CF7FF';
        }

        drawBox(ctx, bx, ADJ_Y + pressOff, ADJ_W, ADJ_H - pressOff, bFill, bBorder, '#090A14');
        // Crisp pixel top sheen
        if (interactive) {
          ctx.fillStyle = isNeg ? 'rgba(255, 51, 102, 0.22)' : 'rgba(0, 240, 255, 0.22)';
          ctx.fillRect(bx + 3, ADJ_Y + 3 + pressOff, ADJ_W - 6, 4);
        }
        drawText(
          ctx,
          ADJ_LABELS[i],
          bx + ADJ_W / 2,
          ADJ_Y + ADJ_H / 2 + pressOff * 0.5,
          12.5,
          bTxtCol,
          'center',
          '#090A14'
        );
      }

      // ROW 3: Giant Green LOCK Button (y: 446..502, h: 56, x: 16..344)
      var lPress = lockBtnFlash > 0.2 ? 3 : 0;
      var lFill;
      var lBorder;
      var lText;
      var lTextCol;

      if (interactive) {
        var pulse = 0.5 + 0.5 * Math.sin(animTime * 8);
        lFill = lockBtnFlash > 0.1 ? '#00FF9D' : '#00B86B';
        lBorder = pulse > 0.5 ? '#00FF9D' : '#B8FFE3';
        lText = 'TEKLİFİ KİLİTLE ✓';
        lTextCol = '#FFFFFF';
      } else if (isBidding && isLocked) {
        lFill = '#113328';
        lBorder = '#00FF9D';
        lText = '✓ KİLİTLENDİ (' + (localSt.lockedBid === 0 ? 'PAS' : localSt.lockedBid) + ') — BEKLENİYOR';
        lTextCol = '#00FF9D';
      } else if (phase === 'reveal') {
        lFill = '#1B2040';
        lBorder = '#FFE600';
        lText = roundIndex + 1 < TOTAL_ROUNDS
          ? 'SONRAKİ İHALE HAZIRLANIYOR...'
          : 'FİNAL BONUSU HESAPLANIYOR...';
        lTextCol = '#FFE600';
      } else {
        lFill = '#232013';
        lBorder = '#FFE600';
        lText = '★ İHALE TAMAMLANDI! ★';
        lTextCol = '#FFE600';
      }

      drawBox(ctx, LOCK_X, LOCK_Y + lPress, LOCK_W, LOCK_H - lPress, lFill, lBorder, '#090A14');

      // 3D arcade highlight bar on active lock button
      if (interactive) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(LOCK_X + 4, LOCK_Y + 4 + lPress, LOCK_W - 8, 6);
        ctx.fillStyle = 'rgba(0, 45, 24, 0.45)';
        ctx.fillRect(LOCK_X + 4, LOCK_Y + LOCK_H - 9, LOCK_W - 8, 5);
      }

      drawText(
        ctx,
        lText,
        LOCK_X + LOCK_W / 2,
        LOCK_Y + LOCK_H / 2 + lPress * 0.5,
        interactive ? 14.5 : 10.5,
        lTextCol,
        'center',
        '#090A14'
      );
    }

    function renderScoreCards(ctx) {
      var count = players.length;
      if (count === 0) return;

      // Determine current leader score
      var maxScore = -1;
      for (var m = 0; m < count; m++) {
        var scVal = Number(players[m].score) || 0;
        if (scVal > maxScore) maxScore = scVal;
      }

      var totalW = count * SCORE_CARD_W + (count - 1) * SCORE_GAP;
      var startX = Math.round(180 - totalW / 2);

      for (var i = 0; i < count; i++) {
        var pl = players[i];
        var st = states[pl.id];
        var cx = startX + i * (SCORE_CARD_W + SCORE_GAP);
        var center = cx + SCORE_CARD_W / 2;
        var isLocal = pl.id === localId;
        var scoreVal = Number(pl.score) || 0;
        var isLeader = maxScore > 0 && scoreVal === maxScore;
        var pCol = getPlayerColor(pl, i);

        var flashing = st && st.scoreFlash > 0;
        var cardFill = flashing
          ? '#24294A'
          : (isLocal ? '#1F2344' : '#161A33');
        var cardBorder = flashing
          ? st.scoreFlashColor
          : (isLocal ? '#FFE600' : (isLeader ? '#00FF9D' : '#343D6E'));

        drawBox(ctx, cx, SCORE_Y, SCORE_CARD_W, SCORE_CARD_H, cardFill, cardBorder, '#090A14');

        // Top color accent strip
        ctx.fillStyle = pCol;
        ctx.fillRect(cx + 4, SCORE_Y + 4, SCORE_CARD_W - 8, 3);

        // Leader pixel crown (top-right inside card)
        if (isLeader) {
          drawSprite(ctx, SPRITE_CROWN, cx + SCORE_CARD_W - 18, SCORE_Y + 9, 1.5);
        }

        // Local marker "SEN" (top-left inside card)
        if (isLocal) {
          drawText(ctx, 'SEN', cx + 15, SCORE_Y + 14, 7, '#FFE600', 'center', '#090A14');
        }

        // Avatar (using p.avatarId strictly) + stepped contact shadow
        var avatarId = typeof pl.avatarId === 'number' ? pl.avatarId : i;
        drawContactShadow(ctx, center, SCORE_Y + 43, 13, 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, avatarId, Math.round(center - 16), SCORE_Y + 12, 32);
        }

        // 7-char Player Name (y = 569)
        drawText(ctx, safeName(pl, i), center, SCORE_Y + 55, 8.5, '#F2F5FF', 'center', '#090A14');

        // Remaining Tokens pill (y = 588)
        var tok = st ? st.tokens : 0;
        var pillW = 62;
        var pillH = 16;
        var pillX = Math.round(center - pillW / 2);
        var pillY = SCORE_Y + 66;
        ctx.fillStyle = (st && st.tokenFlash > 0) ? '#2E2A12' : '#0D1022';
        ctx.fillRect(pillX, pillY, pillW, pillH);
        ctx.fillStyle = tok <= 10 ? '#FF3366' : '#434E87';
        ctx.fillRect(pillX, pillY, pillW, 1);
        ctx.fillRect(pillX, pillY + pillH - 1, pillW, 1);
        drawText(
          ctx,
          'J:' + tok,
          center,
          pillY + pillH / 2,
          9,
          tok <= 10 ? '#FF3366' : '#FFE600',
          'center',
          '#090A14'
        );

        // Live Score (y = 610)
        drawText(
          ctx,
          String(scoreVal),
          center,
          SCORE_Y + 96,
          14.5,
          flashing ? st.scoreFlashColor : '#FFFFFF',
          'center',
          '#090A14'
        );
      }
    }

    function renderSparkles(ctx) {
      for (var i = 0; i < sparkles.length; i++) {
        var sp = sparkles[i];
        ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
      }
      ctx.globalAlpha = 1;
    }

    function render(ctx) {
      if (destroyed) return;
      enforceCrisp(ctx);
      var cfg = getRoundConfig(roundIndex);
      var localSt = getLocalState();

      renderBackground(ctx, cfg.isBig);
      renderTopBand(ctx, localSt, cfg);
      renderAuctionTable(ctx, cfg);
      renderBidPanel(ctx, localSt);
      renderScoreCards(ctx);
      renderSparkles(ctx);
    }

    function destroy() {
      destroyed = true;
      started = false;
      bgStars = [];
      sparkles = [];
      revealData = null;
      finalBonusData = null;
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
      turnBased: true,
      totalRounds: 6,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
