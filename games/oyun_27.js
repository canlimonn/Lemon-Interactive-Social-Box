/* Lemon Interactive - Social Box
 * Mini Game 27: Zehirli Ikram (Blof - Susi Bari)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'zehirli-ikram';
  var GAME_NUMBER = '27';
  var GAME_TITLE = 'Zehirli İkram';
  var GAME_GENRE = 'Blöf';
  var GAME_CATEGORY = 'Blöf';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = 'Gizlice Tatlı veya Acı suşi sür, emojiyle blöf yap! Ye ya reddet!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Round & timing constants (turn-based: 4 rounds with relaxed timers)
  var TOTAL_ROUNDS = 4;
  var PREP_DURATION = 18.0;
  var DECIDE_DURATION = 16.0;
  var REVEAL_DURATION = 3.8;
  var MATCH_END_DURATION = 1.4;

  // Scoring rules
  var SCORE_EAT_SWEET = 20;
  var SCORE_EAT_SPICY = -15;
  var SCORE_CHEF_TRAP = 15;
  var SCORE_REJECT_SPICY = 12;
  var SCORE_REJECT_SWEET = 0;
  var SCORE_CHEF_BLUFF = 10;

  // Palette (32-bit Modern Pixel Art - Neon Sushi Bar)
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_CARD = '#1B1E38';
  var COL_CARD_DARK = '#14162B';
  var COL_BORDER = '#3E4782';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_MINT = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_TEXT = '#F4F6FF';
  var COL_MUTED = '#9AA3C8';
  var COL_SHADOW = '#06070F';

  // Bluff emojis
  var EMOJIS = ['😋', '😈', '😇'];
  var EMOJI_META = {
    '😋': { label: 'NEFİS', color: '#00FF9D', bg: '#0E332A', hint: 'Lezzetli duruyor!' },
    '😈': { label: 'SİNSİ', color: '#FF3366', bg: '#3B1122', hint: 'Sinsi bir gülüş...' },
    '😇': { label: 'MASUM', color: '#00F0FF', bg: '#0E2D3D', hint: 'Melek gibi masum!' }
  };

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58;

  var CHEF_BAR_X = 10;
  var CHEF_BAR_Y = 74;
  var CHEF_BAR_W = 340;
  var CHEF_BAR_H = 54;

  var SUBMIT_BTN = { x: 10, y: 450, w: 340, h: 54 };
  var EAT_BTN = { x: 10, y: 398, w: 164, h: 106 };
  var REJECT_BTN = { x: 186, y: 398, w: 164, h: 106 };

  var SCORE_Y = 514;
  var SCORE_W = 82;
  var SCORE_H = 112;

  // Safe helpers from window.LemonBox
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
    var px = Math.round(size || 14);
    ctx.save();
    ctx.font = '900 ' + px + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), x + 2, y + 2);
    }
    ctx.fillStyle = color || COL_TEXT;
    ctx.fillText(String(text), x, y);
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

  function isDeceptiveBluff(dish, emoji) {
    if (dish === 'spicy' && (emoji === '😋' || emoji === '😇')) return true;
    if (dish === 'sweet' && emoji === '😈') return true;
    return false;
  }

  function cloneSecretPlates(plates) {
    var out = {};
    if (!plates) return out;
    var keys = Object.keys(plates);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var item = plates[k];
      if (item) {
        out[k] = {
          dish: item.dish === 'spicy' ? 'spicy' : 'sweet',
          emoji: EMOJI_META[item.emoji] ? item.emoji : '😋',
          plateStyle: item.plateStyle || 0
        };
      }
    }
    return out;
  }

  // ---- 32-bit Pixel Art Drawing Routines ----

  function drawPixelGrid(ctx, rows, palette, x, y, scale) {
    var s = Math.max(1, Math.round(scale));
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || !palette[ch]) continue;
        ctx.fillStyle = palette[ch];
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  // Sweet Salmon-Tamago Sushi (14x10)
  var SWEET_SUSHI_ROWS = [
    '....KKKKKK....',
    '..KKOOHHOOKK..',
    '.KOHOOOOOOHOK.',
    'KOOWOOWOOWOOK.',
    'KOOOOOOOOOOOK.',
    'KKWWWWWWWWWWKK',
    '.KWWGGGGGGWWK.',
    '.KWWWWWWWWWWK.',
    '..KSSSSSSSSK..',
    '...KKKKKKKK...'
  ];
  var SWEET_SUSHI_PAL = {
    K: '#0B0C18',
    O: '#FF9933',
    H: '#FFE600',
    W: '#F4F6FF',
    S: '#B6C2E8',
    G: '#00FF9D'
  };

  // Spicy Ghost-Pepper Wasabi Sushi (14x10)
  var SPICY_SUSHI_ROWS = [
    '.....KRRK.....',
    '...KKRYYRKK...',
    '..KRRKGGKRRK..',
    '.KRKKGGGGKKRK.',
    'KDDDDDDDDDDDDK',
    'KDDRRWWWWWRDDK',
    '.KDDWWWWWWDDK.',
    '.KDDGGGGGGDDK.',
    '..KDDDDDDDDK..',
    '...KKKKKKKK...'
  ];
  var SPICY_SUSHI_PAL = {
    K: '#0B0C18',
    R: '#FF3366',
    Y: '#FFE600',
    G: '#00FF9D',
    D: '#24294A',
    W: '#F4F6FF'
  };

  // Chef Hat (10x8)
  var CHEF_HAT_ROWS = [
    '..KK..KK..',
    '.KWWKKWWK.',
    'KWWWWWWWWK',
    'KWWWHWWWWK',
    '.KWWWWWWK.',
    '.KPPPPPPK.',
    '.KWWWWWWK.',
    '..KKKKKK..'
  ];
  var CHEF_HAT_PAL = {
    K: '#0B0C18',
    W: '#F4F6FF',
    H: '#C9D4FA',
    P: '#B366FF'
  };

  function drawSweetSushi(ctx, cx, cy, scale, animTime) {
    var s = scale || 3;
    var w = 14 * s;
    var h = 10 * s;
    drawPixelGrid(ctx, SWEET_SUSHI_ROWS, SWEET_SUSHI_PAL, cx - w / 2, cy - h / 2, s);
    // Animated golden sparkles
    var pulse = Math.sin((animTime || 0) * 6);
    if (pulse > -0.2) {
      ctx.fillStyle = COL_YELLOW;
      ctx.fillRect(Math.round(cx - w / 2 - 4), Math.round(cy - h / 2 + 2), 3, 3);
      ctx.fillStyle = COL_MINT;
      ctx.fillRect(Math.round(cx + w / 2 + 2), Math.round(cy - h / 2 - 2), 3, 3);
    }
  }

  function drawSpicySushi(ctx, cx, cy, scale, animTime) {
    var s = scale || 3;
    var w = 14 * s;
    var h = 10 * s;
    drawPixelGrid(ctx, SPICY_SUSHI_ROWS, SPICY_SUSHI_PAL, cx - w / 2, cy - h / 2, s);
    // Animated chili fumes
    var lift = Math.round(((animTime || 0) * 14) % 8);
    ctx.fillStyle = COL_PINK;
    ctx.fillRect(Math.round(cx - 8), Math.round(cy - h / 2 - 4 - lift), 3, 3);
    ctx.fillStyle = COL_MINT;
    ctx.fillRect(Math.round(cx + 6), Math.round(cy - h / 2 - 2 - ((lift + 4) % 8)), 3, 3);
  }

  function drawSushiPlateBase(ctx, cx, cy, w, accent) {
    var rw = Math.round(w);
    var rx = Math.round(cx - rw / 2);
    var ry = Math.round(cy);
    ctx.fillStyle = COL_SHADOW;
    ctx.fillRect(rx + 4, ry + 10, rw - 8, 6);
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(rx - 2, ry - 2, rw + 4, 14);
    ctx.fillStyle = '#2B315C';
    ctx.fillRect(rx, ry, rw, 10);
    ctx.fillStyle = accent || '#4E5A9E';
    ctx.fillRect(rx + 4, ry + 2, rw - 8, 4);
    ctx.fillStyle = '#181B36';
    ctx.fillRect(rx + 10, ry + 8, rw - 20, 4);
  }

  function drawClocheDome(ctx, cx, cy, scale, liftPx, glowColor, showQuestion) {
    var s = scale || 1;
    var w = Math.round(76 * s);
    var h = Math.round(44 * s);
    var x = Math.round(cx - w / 2);
    var y = Math.round(cy - h - (liftPx || 0));

    ctx.save();
    // Knob
    var kw = Math.round(12 * s);
    var kh = Math.round(8 * s);
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(Math.round(cx - kw / 2) - 2, y - kh - 2, kw + 4, kh + 4);
    ctx.fillStyle = COL_YELLOW;
    ctx.fillRect(Math.round(cx - kw / 2), y - kh, kw, kh);
    ctx.fillStyle = '#FFF7A8';
    ctx.fillRect(Math.round(cx - kw / 2) + 2, y - kh + 1, Math.max(2, Math.round(kw * 0.4)), 2);

    // Pixel dome silhouette (stepped layers for crisp 32-bit pixel look)
    var tiers = [
      { inset: 18, th: 6 },
      { inset: 10, th: 8 },
      { inset: 4, th: 10 },
      { inset: 0, th: 20 }
    ];
    var curY = y;
    for (var i = 0; i < tiers.length; i++) {
      var ins = Math.round(tiers[i].inset * s);
      var th = Math.round(tiers[i].th * s);
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(x + ins - 2, curY - 2, w - ins * 2 + 4, th + 4);
      ctx.fillStyle = '#6E7DB3';
      ctx.fillRect(x + ins, curY, w - ins * 2, th);
      // Highlight stripe on left
      ctx.fillStyle = '#B8C6F5';
      ctx.fillRect(x + ins + Math.round(4 * s), curY + 2, Math.max(3, Math.round(8 * s)), th - 2);
      // Shadow stripe on right
      ctx.fillStyle = '#3E4878';
      ctx.fillRect(x + w - ins - Math.round(12 * s), curY, Math.round(10 * s), th);
      curY += th;
    }

    // Neon rim along bottom of dome
    ctx.fillStyle = glowColor || COL_PURPLE;
    ctx.fillRect(x + 2, curY - Math.round(5 * s), w - 4, Math.max(3, Math.round(4 * s)));

    if (showQuestion) {
      drawText(ctx, '?', cx, y + h * 0.56, Math.round(20 * s), COL_YELLOW, 'center', '#0B0C18');
    }
    ctx.restore();
  }

  function drawLantern(ctx, x, y, color, animTime) {
    var sway = Math.round(Math.sin(animTime * 2.1 + x * 0.05) * 2);
    var lx = Math.round(x + sway);
    var ly = Math.round(y);
    ctx.save();
    // Hanging string
    ctx.fillStyle = '#3E4782';
    ctx.fillRect(lx - 1, ly - 10, 2, 10);
    // Glow aura
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = color;
    ctx.fillRect(lx - 14, ly - 2, 28, 30);
    ctx.globalAlpha = 1;
    // Lantern body
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(lx - 9, ly, 18, 24);
    ctx.fillStyle = color;
    ctx.fillRect(lx - 7, ly + 2, 14, 20);
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(lx - 4, ly + 5, 8, 14);
    // Ribs
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(lx - 7, ly + 8, 14, 2);
    ctx.fillRect(lx - 7, ly + 15, 14, 2);
    // Top & bottom caps
    ctx.fillStyle = '#1B1E38';
    ctx.fillRect(lx - 5, ly - 2, 10, 4);
    ctx.fillRect(lx - 5, ly + 22, 10, 4);
    ctx.restore();
  }

  function drawSushiBarBackdrop(ctx, animTime) {
    ctx.fillStyle = COL_BG;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle shoji grid texture on upper wall
    ctx.fillStyle = '#111326';
    for (var gx = 16; gx < LOGICAL_W; gx += 32) {
      ctx.fillRect(gx, 0, 2, LOGICAL_H);
    }
    for (var gy = 16; gy < LOGICAL_H; gy += 32) {
      ctx.fillRect(0, gy, LOGICAL_W, 2);
    }

    // Subtle neon accent strips along left/right frame
    ctx.fillStyle = 'rgba(179, 102, 255, 0.14)';
    ctx.fillRect(0, 72, 6, 438);
    ctx.fillRect(LOGICAL_W - 6, 72, 6, 438);

    // Two subtle corner lanterns at top edges of playfield
    drawLantern(ctx, 22, 142, COL_PINK, animTime);
    drawLantern(ctx, 338, 142, COL_CYAN, animTime + 1.5);
  }

  function drawEmojiGlyph(ctx, emoji, cx, cy, size) {
    ctx.save();
    ctx.font = Math.round(size) + 'px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, Math.round(cx), Math.round(cy + 1));
    ctx.restore();
  }

  // ---- Game Instance Factory ----

  function createGame(api) {
    var players = api.players || [];
    var localId = api.localPlayerId;
    var isHost = !!api.isHost;

    var destroyed = false;
    var started = false;
    var animTime = 0;

    // Shared public round state
    var roundNum = 1;
    var phase = 'preview'; // 'preview' | 'prep' | 'decide' | 'reveal' | 'match_end'
    var phaseTimer = PREP_DURATION;
    var phaseDuration = PREP_DURATION;
    var chefId = players.length > 0 ? players[0].id : localId;
    var chefSubmitted = false;
    var decidedMap = {}; // { [guestId]: true } (publicly only whether decided, never choice)
    var revealResults = null; // Array of { guestId, dish, emoji, deceptive, choice, guestDelta, chefDelta, tag }
    var lastRoundChefGain = 0;
    var lastRoundDeltas = {}; // { [playerId]: number }
    var revealAnim = 0;
    var prepEarlyTimer = 0;
    var decideEarlyTimer = 0;
    var lastRevealedRound = 0;
    var lastTickSec = -1;

    // Chef rotation order (Host-only authoritative)
    var chefOrder = [];

    // Host-only secret & AI state (NEVER leaked to guests!)
    var hostSecretPlates = {}; // { [guestId]: { dish, emoji, plateStyle } }
    var hostChoices = {}; // { [guestId]: 'eat' | 'reject' }
    var hostBotChefReadyAt = 0;
    var hostBotChefDone = false;
    var hostBotDecideTimes = {}; // { [guestId]: secondsElapsedToDecide }
    var hostPhaseElapsed = 0;

    // Historical stats (from PAST revealed rounds only - safe for smart bots & reputation badge)
    var bluffHistory = {}; // { [chefId]: { total, spicy, sweet, bluffs, emojiStats } }
    var tasterHistory = {}; // { [playerId]: { eats, rejects, lastChoice, burnedCount } }
    var publicReputation = {}; // { [chefId]: { total, bluffPct } }

    // Local private screen state (populated ONLY via onPrivateData)
    var localSecret = null; // { role: 'chef', round, phase, secretPlates, locked } OR { role: 'taster', round, phase, emoji, fromChef, plateStyle }
    var localChoice = null; // 'eat' | 'reject' | null (for local taster in decide phase)

    // UI interaction state
    var pressedKey = null;
    var prepHitBoxes = []; // rebuilt per render for Chef prep buttons

    // Initialize player tracking structures
    for (var pi = 0; pi < players.length; pi++) {
      var pl = players[pi];
      bluffHistory[pl.id] = {
        total: 0,
        spicy: 0,
        sweet: 0,
        bluffs: 0,
        emojiStats: {
          '😋': { total: 0, spicy: 0 },
          '😈': { total: 0, spicy: 0 },
          '😇': { total: 0, spicy: 0 }
        }
      };
      tasterHistory[pl.id] = {
        eats: 0,
        rejects: 0,
        lastChoice: null,
        burnedCount: 0
      };
      publicReputation[pl.id] = { total: 0, bluffPct: null };
    }

    function getPlayerById(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getGuestsForChef(cId) {
      var list = [];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id !== cId) list.push(players[i]);
      }
      return list;
    }

    function randFloat() {
      return typeof api.rng === 'function' ? api.rng() : Math.random();
    }

    function pickOne(arr) {
      return arr[Math.floor(randFloat() * arr.length) % arr.length];
    }

    // Build balanced 4-round Chef rotation (round 1 balanced 50/50 local Chef vs Taster)
    function buildChefRotation() {
      var ids = [];
      for (var i = 0; i < players.length; i++) {
        ids.push(players[i].id);
      }
      if (ids.length === 0) return [localId];

      // Separate local and others so round 1 is 50/50 Chef or Taster for local player
      var others = [];
      var hasLocal = false;
      for (var j = 0; j < ids.length; j++) {
        if (ids[j] === localId) hasLocal = true;
        else others.push(ids[j]);
      }
      // Fisher-Yates shuffle others using api.rng
      for (var s = others.length - 1; s > 0; s--) {
        var rIdx = Math.floor(randFloat() * (s + 1));
        var tmp = others[s];
        others[s] = others[rIdx];
        others[rIdx] = tmp;
      }

      var baseCycle = [];
      if (hasLocal && others.length > 0) {
        var localFirst = randFloat() < 0.5;
        if (localFirst) {
          baseCycle.push(localId);
          for (var a = 0; a < others.length; a++) baseCycle.push(others[a]);
        } else {
          // Put one random other first, then local second so local is Chef by Round 2
          baseCycle.push(others[0]);
          baseCycle.push(localId);
          for (var b = 1; b < others.length; b++) baseCycle.push(others[b]);
        }
      } else {
        baseCycle = ids.slice();
      }

      var out = [];
      for (var r = 0; r < TOTAL_ROUNDS; r++) {
        out.push(baseCycle[r % baseCycle.length]);
      }
      return out;
    }

    // ---- Smart Bot AI (Host-only) ----

    function computeBotChefPlates(chefPlayer, guests) {
      var diff = (chefPlayer && chefPlayer.difficulty) || 'normal';
      var bluffProb = diff === 'hard' ? 0.74 : (diff === 'easy' ? 0.32 : 0.55);
      var plates = {};
      var spicyCount = 0;
      var sweetCount = 0;

      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var th = tasterHistory[g.id] || { eats: 0, rejects: 0, lastChoice: null, burnedCount: 0 };
        var totalAct = th.eats + th.rejects;
        var eatRate = totalAct > 0 ? th.eats / totalAct : 0.52;

        // Decide dish tactically based on guest's previous reactions
        var spicyChance = 0.50;
        if (totalAct > 0) {
          if (eatRate >= 0.65) {
            // Greedy eater -> set a spicy trap!
            spicyChance = diff === 'hard' ? 0.78 : (diff === 'normal' ? 0.66 : 0.55);
          } else if (eatRate <= 0.35 || th.burnedCount > 0) {
            // Cautious/burned player -> serve sweet and try to scare them into rejecting (+10 Chef)
            spicyChance = diff === 'hard' ? 0.25 : (diff === 'normal' ? 0.35 : 0.45);
          }
        }
        // Keep a lively mix across guests if 3 guests
        if (guests.length >= 2 && i === guests.length - 1) {
          if (spicyCount === guests.length - 1) spicyChance = 0.20;
          if (sweetCount === guests.length - 1) spicyChance = 0.80;
        }

        var dish = randFloat() < spicyChance ? 'spicy' : 'sweet';
        if (dish === 'spicy') spicyCount++;
        else sweetCount++;

        // Choose bluff or honest emoji intentionally
        var doBluff = randFloat() < bluffProb;
        var emoji;
        if (dish === 'spicy') {
          if (doBluff) {
            // Intentionally fake friendly/angelic emoji on spicy plate
            emoji = randFloat() < 0.6 ? '😇' : '😋';
          } else {
            emoji = '😈';
          }
        } else {
          if (doBluff) {
            // Reverse psychology: evil emoji on sweet plate to induce reject (+10 Chef)
            emoji = '😈';
          } else {
            emoji = randFloat() < 0.65 ? '😋' : '😇';
          }
        }

        plates[g.id] = {
          dish: dish,
          emoji: emoji,
          plateStyle: i % 3
        };
      }
      return plates;
    }

    function buildDefaultHumanChefPlates(guests) {
      // Balanced randomized starting defaults so human Chef always has valid plates even if time expires
      var plates = {};
      var guaranteedSpicyIdx = guests.length > 0 ? Math.floor(randFloat() * guests.length) : -1;
      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var dish = (i === guaranteedSpicyIdx) ? 'spicy' : (randFloat() < 0.4 ? 'spicy' : 'sweet');
        var emoji = pickOne(EMOJIS);
        plates[g.id] = {
          dish: dish,
          emoji: emoji,
          plateStyle: i % 3
        };
      }
      return plates;
    }

    function computeBotTasterDecision(botPlayer, currentChefId, receivedEmoji) {
      // Strictly fair: uses ONLY bluffHistory[currentChefId] and receivedEmoji — NEVER peeks at dish!
      var diff = (botPlayer && botPlayer.difficulty) || 'normal';
      var bh = bluffHistory[currentChefId];
      var emoji = EMOJI_META[receivedEmoji] ? receivedEmoji : '😋';

      // Base spicy probability by emoji face value
      var baseSpicy = emoji === '😈' ? 0.66 : (emoji === '😇' ? 0.42 : 0.26);

      var pSpicy = baseSpicy;
      if (bh && bh.total > 0) {
        var weight = Math.min(0.72, bh.total * 0.16);
        var chefBluffRate = bh.bluffs / bh.total;
        var chefSpicyRate = bh.spicy / bh.total;

        // Combine overall chef bluff tendencies with emoji-specific history
        var impliedSpicy;
        if (emoji === '😈') {
          // High bluff rate means 😈 is often reverse-psychology SWEET
          impliedSpicy = clamp(1.0 - chefBluffRate * 0.85, 0.15, 0.85);
        } else {
          // High bluff rate means 😋 / 😇 is often a SPICY trap
          impliedSpicy = clamp(0.15 + chefBluffRate * 0.80, 0.15, 0.88);
        }

        var es = bh.emojiStats && bh.emojiStats[emoji];
        if (es && es.total >= 1) {
          var empEmojiSpicy = es.spicy / es.total;
          impliedSpicy = impliedSpicy * 0.45 + empEmojiSpicy * 0.55;
        }
        impliedSpicy = impliedSpicy * 0.78 + chefSpicyRate * 0.22;

        var historyTrust = diff === 'hard' ? weight : (diff === 'normal' ? weight * 0.7 : weight * 0.35);
        pSpicy = baseSpicy * (1 - historyTrust) + impliedSpicy * historyTrust;
      }

      // Expected values:
      // EV(eat) = (1 - p) * 20 + p * (-15) = 20 - 35p
      // EV(reject) = p * 12
      var evEat = 20 - 35 * pSpicy;
      var evReject = 12 * pSpicy;
      var evDiff = evEat - evReject; // positive favors eat

      // Probabilistic logistic policy scaled by difficulty
      var temp = diff === 'hard' ? 4.5 : (diff === 'normal' ? 8.0 : 14.0);
      var eatProb = 1 / (1 + Math.exp(-evDiff / temp));
      eatProb = clamp(eatProb, 0.12, 0.88);

      return randFloat() < eatProb ? 'eat' : 'reject';
    }

    // ---- Host Authoritative Sync & Private Distribution ----

    function buildPublicSnapshot() {
      var decidedIds = Object.keys(decidedMap);
      var repCopy = {};
      var rKeys = Object.keys(publicReputation);
      for (var i = 0; i < rKeys.length; i++) {
        var rk = rKeys[i];
        repCopy[rk] = {
          total: publicReputation[rk].total,
          bluffPct: publicReputation[rk].bluffPct
        };
      }
      return {
        type: 'public_sync',
        round: roundNum,
        phase: phase,
        phaseTimer: Number(phaseTimer.toFixed(2)),
        phaseDuration: phaseDuration,
        chefId: chefId,
        chefSubmitted: chefSubmitted,
        decidedIds: decidedIds,
        reputation: repCopy,
        revealResults: (phase === 'reveal' || phase === 'match_end') ? revealResults : null,
        lastRoundChefGain: (phase === 'reveal' || phase === 'match_end') ? lastRoundChefGain : 0,
        lastRoundDeltas: lastRoundDeltas
      };
    }

    function sendPrivatePayloadsForPhase(targetPhase) {
      if (!isHost) return;
      var guests = getGuestsForChef(chefId);

      // 1) Send private plate contents ONLY to the Chef
      api.sendPrivate(chefId, {
        role: 'chef',
        round: roundNum,
        phase: targetPhase,
        chefId: chefId,
        secretPlates: cloneSecretPlates(hostSecretPlates),
        locked: targetPhase !== 'prep' || chefSubmitted
      });

      // 2) Send ONLY plate appearance & bluff emoji to each Guest (NEVER dish!)
      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var plate = hostSecretPlates[g.id] || { emoji: '😋', plateStyle: i % 3 };
        api.sendPrivate(g.id, {
          role: 'taster',
          round: roundNum,
          phase: targetPhase,
          fromChef: chefId,
          emoji: targetPhase === 'prep' ? null : plate.emoji,
          plateStyle: plate.plateStyle
        });
      }
    }

    function beginRound(rNum) {
      roundNum = rNum;
      if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
      phase = 'prep';
      phaseDuration = PREP_DURATION;
      phaseTimer = PREP_DURATION;
      chefId = chefOrder[(rNum - 1) % chefOrder.length] || (players[0] ? players[0].id : localId);
      chefSubmitted = false;
      decidedMap = {};
      revealResults = null;
      lastRoundChefGain = 0;
      localChoice = null;
      prepEarlyTimer = 0;
      decideEarlyTimer = 0;
      revealAnim = 0;
      hostChoices = {};
      hostBotDecideTimes = {};
      hostPhaseElapsed = 0;
      hostBotChefDone = false;
      lastTickSec = -1;

      if (isHost) {
        var chefPlayer = getPlayerById(chefId);
        var guests = getGuestsForChef(chefId);

        if (chefPlayer && chefPlayer.isBot) {
          hostSecretPlates = computeBotChefPlates(chefPlayer, guests);
          hostBotChefReadyAt = 1.9 + randFloat() * 1.1; // realistic 1.9s..3.0s bot prep
        } else {
          hostSecretPlates = buildDefaultHumanChefPlates(guests);
          hostBotChefReadyAt = 99;
        }

        // Send private data ONCE per player at the start of every round
        sendPrivatePayloadsForPhase('prep');
        api.broadcastPublic(buildPublicSnapshot());
      }

      api.sfx.tap();
    }

    function enterDecidePhase() {
      if (!isHost) return;
      phase = 'decide';
      phaseDuration = DECIDE_DURATION;
      phaseTimer = DECIDE_DURATION;
      chefSubmitted = true;
      decidedMap = {};
      hostChoices = {};
      hostPhaseElapsed = 0;
      prepEarlyTimer = 0;
      decideEarlyTimer = 0;
      localChoice = null;
      lastTickSec = -1;

      // Schedule staggered bot taster decision times
      var guests = getGuestsForChef(chefId);
      hostBotDecideTimes = {};
      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        if (g.isBot) {
          hostBotDecideTimes[g.id] = 0.85 + randFloat() * 2.55;
        }
      }

      // Distribute Chef's private summary & each Taster's private emoji (NO dish leak!)
      sendPrivatePayloadsForPhase('decide');
      api.broadcastPublic(buildPublicSnapshot());
      api.sfx.start();
    }

    function enterRevealPhase() {
      if (!isHost) return;
      phase = 'reveal';
      phaseDuration = REVEAL_DURATION;
      phaseTimer = REVEAL_DURATION;
      revealAnim = 0;
      lastTickSec = -1;

      var guests = getGuestsForChef(chefId);
      var results = [];
      var chefTotalDelta = 0;
      var roundDeltas = {};
      var bh = bluffHistory[chefId];

      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var plate = hostSecretPlates[g.id] || { dish: 'sweet', emoji: '😋', plateStyle: i % 3 };
        var choice = hostChoices[g.id];
        var timedOut = false;
        if (!choice) {
          choice = 'eat';
          timedOut = true;
        }

        var guestDelta = 0;
        var chefDelta = 0;
        var tag = '';

        if (plate.dish === 'sweet' && choice === 'eat') {
          guestDelta = SCORE_EAT_SWEET;
          chefDelta = 0;
          tag = 'LEZZETLİ!';
        } else if (plate.dish === 'spicy' && choice === 'eat') {
          guestDelta = SCORE_EAT_SPICY;
          chefDelta = SCORE_CHEF_TRAP;
          tag = 'ZEHİRLENDİ!';
        } else if (plate.dish === 'spicy' && choice === 'reject') {
          guestDelta = SCORE_REJECT_SPICY;
          chefDelta = 0;
          tag = 'KURTULDU!';
        } else {
          guestDelta = SCORE_REJECT_SWEET;
          chefDelta = SCORE_CHEF_BLUFF;
          tag = 'BLÖF YUTTU!';
        }

        var deceptive = isDeceptiveBluff(plate.dish, plate.emoji);

        // Update scores
        if (guestDelta !== 0) api.addScore(g.id, guestDelta);
        chefTotalDelta += chefDelta;
        roundDeltas[g.id] = guestDelta;

        // Update historical bluff & taster records (used by smart bots in subsequent rounds)
        if (bh) {
          bh.total++;
          if (plate.dish === 'spicy') bh.spicy++;
          else bh.sweet++;
          if (deceptive) bh.bluffs++;
          if (bh.emojiStats && bh.emojiStats[plate.emoji]) {
            bh.emojiStats[plate.emoji].total++;
            if (plate.dish === 'spicy') bh.emojiStats[plate.emoji].spicy++;
          }
        }
        var th = tasterHistory[g.id];
        if (th) {
          if (choice === 'eat') th.eats++;
          else th.rejects++;
          th.lastChoice = choice;
          if (plate.dish === 'spicy' && choice === 'eat') th.burnedCount++;
        }

        results.push({
          guestId: g.id,
          dish: plate.dish,
          emoji: plate.emoji,
          deceptive: deceptive,
          choice: choice,
          timedOut: timedOut,
          guestDelta: guestDelta,
          chefDelta: chefDelta,
          tag: tag
        });
      }

      if (chefTotalDelta !== 0) {
        api.addScore(chefId, chefTotalDelta);
      }
      roundDeltas[chefId] = chefTotalDelta;

      // Update safe public reputation (past revealed rounds only)
      if (bh && bh.total > 0) {
        publicReputation[chefId] = {
          total: bh.total,
          bluffPct: Math.round((bh.bluffs / bh.total) * 100)
        };
      }

      revealResults = results;
      lastRoundChefGain = chefTotalDelta;
      lastRoundDeltas = roundDeltas;

      api.broadcastPublic(buildPublicSnapshot());
      triggerRevealFeedback();
    }

    function triggerRevealFeedback() {
      if (!revealResults || lastRevealedRound === roundNum) return;
      lastRevealedRound = roundNum;

      var myDelta = lastRoundDeltas[localId] || 0;
      var anySpicyEaten = false;

      var rowLayout = computeGuestRowLayout(revealResults.length, 136, 104, 6);
      for (var i = 0; i < revealResults.length; i++) {
        var r = revealResults[i];
        var cy = rowLayout[i] + 52;
        if (r.dish === 'spicy' && r.choice === 'eat') {
          anySpicyEaten = true;
          api.burst(130, cy, COL_PINK, 14);
          api.popup(280, cy - 8, '-15', COL_PINK);
        } else if (r.dish === 'sweet' && r.choice === 'eat') {
          api.burst(130, cy, COL_MINT, 12);
          api.popup(280, cy - 8, '+20', COL_MINT);
        } else if (r.dish === 'spicy' && r.choice === 'reject') {
          api.burst(130, cy, COL_CYAN, 10);
          api.popup(280, cy - 8, '+12', COL_CYAN);
        } else {
          api.burst(130, cy, COL_YELLOW, 8);
          api.popup(280, cy - 8, '0', COL_YELLOW);
        }
      }

      if (lastRoundChefGain > 0) {
        api.popup(180, 486, 'ŞEF +' + lastRoundChefGain, COL_YELLOW);
      }

      if (anySpicyEaten) {
        api.shake(8);
      }

      if (myDelta >= 15) {
        api.sfx.combo(2);
      } else if (myDelta > 0) {
        api.sfx.good();
      } else if (myDelta < 0) {
        api.sfx.bad();
        api.shake(10);
      } else {
        api.sfx.tap();
      }
    }

    function hostHandleChefUpdate(pid, guestId, dish, emoji) {
      if (!isHost || phase !== 'prep' || pid !== chefId || chefSubmitted) return;
      var plate = hostSecretPlates[guestId];
      if (!plate) return;
      if (dish === 'sweet' || dish === 'spicy') plate.dish = dish;
      if (emoji && EMOJI_META[emoji]) plate.emoji = emoji;

      // Echo updated secret ONLY back to the Chef
      api.sendPrivate(chefId, {
        role: 'chef',
        round: roundNum,
        phase: 'prep',
        chefId: chefId,
        secretPlates: cloneSecretPlates(hostSecretPlates),
        locked: false
      });
    }

    function hostHandleChefSubmit(pid, submittedPlates) {
      if (!isHost || phase !== 'prep' || pid !== chefId || chefSubmitted) return;
      if (submittedPlates && typeof submittedPlates === 'object') {
        var guests = getGuestsForChef(chefId);
        for (var i = 0; i < guests.length; i++) {
          var gid = guests[i].id;
          var sp = submittedPlates[gid];
          if (sp && hostSecretPlates[gid]) {
            if (sp.dish === 'sweet' || sp.dish === 'spicy') hostSecretPlates[gid].dish = sp.dish;
            if (sp.emoji && EMOJI_META[sp.emoji]) hostSecretPlates[gid].emoji = sp.emoji;
          }
        }
      }
      chefSubmitted = true;
      prepEarlyTimer = 0.7;
      api.sendPrivate(chefId, {
        role: 'chef',
        round: roundNum,
        phase: 'prep',
        chefId: chefId,
        secretPlates: cloneSecretPlates(hostSecretPlates),
        locked: true
      });
      api.broadcastPublic(buildPublicSnapshot());
    }

    function hostHandleTasterChoice(pid, choice) {
      if (!isHost || phase !== 'decide' || pid === chefId) return;
      if (choice !== 'eat' && choice !== 'reject') return;
      if (hostChoices[pid]) return; // already locked
      if (!getPlayerById(pid)) return;

      hostChoices[pid] = choice;
      decidedMap[pid] = true;
      api.broadcastPublic(buildPublicSnapshot());

      // Check if all guests have decided
      var guests = getGuestsForChef(chefId);
      var allDone = true;
      for (var i = 0; i < guests.length; i++) {
        if (!hostChoices[guests[i].id]) {
          allDone = false;
          break;
        }
      }
      if (allDone && decideEarlyTimer <= 0) {
        decideEarlyTimer = 0.7;
      }
    }

    // ---- Layout helper for 1..3 guest rows ----
    function computeGuestRowLayout(count, topY, rowH, gap) {
      var ys = [];
      if (count <= 0) return ys;
      var maxBlock = 3 * rowH + 2 * gap;
      var actualBlock = count * rowH + (count - 1) * gap;
      var offset = Math.round((maxBlock - actualBlock) / 2);
      for (var i = 0; i < count; i++) {
        ys.push(topY + offset + i * (rowH + gap));
      }
      return ys;
    }

    // ---- Local Player Action Helpers ----

    function localToggleDish(guestId) {
      if (phase !== 'prep' || !localSecret || localSecret.role !== 'chef' || localSecret.locked) return;
      var plate = localSecret.secretPlates && localSecret.secretPlates[guestId];
      if (!plate) return;
      var nextDish = plate.dish === 'sweet' ? 'spicy' : 'sweet';
      plate.dish = nextDish;
      api.sfx.tap();

      if (isHost) {
        hostHandleChefUpdate(localId, guestId, nextDish, plate.emoji);
      } else {
        api.sendAction({ type: 'chef_update', round: roundNum, guestId: guestId, dish: nextDish, emoji: plate.emoji });
      }
    }

    function localSelectEmoji(guestId, emoji) {
      if (phase !== 'prep' || !localSecret || localSecret.role !== 'chef' || localSecret.locked) return;
      var plate = localSecret.secretPlates && localSecret.secretPlates[guestId];
      if (!plate || !EMOJI_META[emoji]) return;
      plate.emoji = emoji;
      api.sfx.tap();

      if (isHost) {
        hostHandleChefUpdate(localId, guestId, plate.dish, emoji);
      } else {
        api.sendAction({ type: 'chef_update', round: roundNum, guestId: guestId, dish: plate.dish, emoji: emoji });
      }
    }

    function localChefSubmit() {
      if (phase !== 'prep' || !localSecret || localSecret.role !== 'chef' || localSecret.locked) return;
      localSecret.locked = true;
      api.sfx.good();
      api.burst(180, 476, COL_PURPLE, 14);
      api.popup(180, 460, 'SERVİS EDİLDİ!', COL_YELLOW);

      if (isHost) {
        hostHandleChefSubmit(localId, localSecret.secretPlates);
      } else {
        api.sendAction({
          type: 'chef_submit',
          round: roundNum,
          secretPlates: cloneSecretPlates(localSecret.secretPlates)
        });
      }
    }

    function localTasterChoose(choice) {
      if (phase !== 'decide' || !localSecret || localSecret.role !== 'taster') return;
      if (localChoice) return; // already locked
      localChoice = choice;
      decidedMap[localId] = true;
      api.sfx.tap();

      var bx = choice === 'eat' ? EAT_BTN.x + EAT_BTN.w / 2 : REJECT_BTN.x + REJECT_BTN.w / 2;
      var by = EAT_BTN.y + EAT_BTN.h / 2;
      api.burst(bx, by, choice === 'eat' ? COL_MINT : COL_PINK, 12);
      api.popup(bx, by - 24, choice === 'eat' ? 'YİYORSUN!' : 'REDDETTİN!', choice === 'eat' ? COL_MINT : COL_CYAN);

      if (isHost) {
        hostHandleTasterChoice(localId, choice);
      } else {
        api.sendAction({ type: 'taster_choice', round: roundNum, choice: choice });
      }
    }

    // ---- Rendering Sub-Components ----

    function renderTopBanner(ctx) {
      var borderCol = COL_PURPLE;
      var phaseTitle = 'SUŞİ BARI';
      var subtitle = 'HAZIRLAN — 4 TUR BLÖF BAŞLIYOR!';
      var chefP = getPlayerById(chefId);
      var chefName = shortName(chefP);
      var amChef = localSecret ? (localSecret.role === 'chef') : (chefId === localId);

      if (phase === 'prep') {
        borderCol = COL_PURPLE;
        phaseTitle = 'AŞAMA 1: HAZIRLIK';
        subtitle = amChef
          ? 'GİZLİCE TATLI/ACI SEÇ VE EMOJİ KOY!'
          : 'ŞEF ' + chefName + ' TABAKLARI HAZIRLIYOR...';
      } else if (phase === 'decide') {
        borderCol = COL_CYAN;
        phaseTitle = 'AŞAMA 2: KARAR ANI';
        subtitle = amChef
          ? 'MİSAFİRLER BLÖFÜNÜ ÇÖZMEYE ÇALIŞIYOR'
          : 'EMOJİYE BAK: YE (+20/-15) YA REDDET (+12)';
      } else if (phase === 'reveal') {
        borderCol = COL_YELLOW;
        phaseTitle = 'AŞAMA 3: AÇILIŞ!';
        subtitle = 'KAPAKLAR KALKTI — GERÇEK SUŞİLER AÇIK!';
      } else if (phase === 'match_end') {
        borderCol = COL_MINT;
        phaseTitle = 'SUŞİ BARI KAPANDI!';
        subtitle = '4 TUR TAMAMLANDI — SONUÇLAR HAZIR!';
      }

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, COL_PANEL, borderCol, COL_SHADOW);

      // Left round pill
      drawText(ctx, 'TUR ' + roundNum + '/' + TOTAL_ROUNDS, 20, 26, 11, COL_YELLOW, 'left', COL_SHADOW);

      // Center phase title
      drawText(ctx, phaseTitle, 180, 26, 13, borderCol, 'center', COL_SHADOW);

      // Right timer
      var tVal = Math.max(0, phaseTimer);
      var urgent = (phase === 'prep' || phase === 'decide') && tVal <= 1.5;
      var timerCol = urgent ? (Math.floor(animTime * 10) % 2 === 0 ? COL_PINK : COL_YELLOW) : COL_CYAN;
      var timerStr = (phase === 'preview' || phase === 'match_end') ? '--' : tVal.toFixed(1) + 's';
      drawText(ctx, timerStr, 340, 26, 12, timerCol, 'right', COL_SHADOW);

      // Subtitle
      drawText(ctx, subtitle, 180, 46, 10, COL_TEXT, 'center', COL_SHADOW);

      // Thin progress bar inside bottom border
      var ratio = phaseDuration > 0 ? clamp(phaseTimer / phaseDuration, 0, 1) : 1;
      ctx.fillStyle = '#090A16';
      ctx.fillRect(16, 59, 328, 4);
      ctx.fillStyle = urgent ? COL_PINK : borderCol;
      ctx.fillRect(16, 59, Math.round(328 * ratio), 4);
    }

    function renderChefStrip(ctx) {
      var chefP = getPlayerById(chefId);
      var amChef = localSecret ? (localSecret.role === 'chef') : (chefId === localId);
      drawBox(ctx, CHEF_BAR_X, CHEF_BAR_Y, CHEF_BAR_W, CHEF_BAR_H, COL_CARD, amChef ? COL_PURPLE : COL_BORDER, COL_SHADOW);

      // Chef avatar + hat
      if (chefP) {
        api.drawAvatar(ctx, chefP.avatarId, 18, 86, 32);
        drawPixelGrid(ctx, CHEF_HAT_ROWS, CHEF_HAT_PAL, 24, 75, 2);
      }

      // Chef name & historical bluff reputation
      drawText(ctx, 'ŞEF: ' + shortName(chefP), 58, 92, 12, COL_YELLOW, 'left', COL_SHADOW);

      var rep = publicReputation[chefId];
      var repText = (rep && rep.total > 0)
        ? ('BLÖF GEÇMİŞİ: %' + rep.bluffPct + ' (' + rep.total + ' TABAK)')
        : 'BLÖF GEÇMİŞİ: İLK SERVİS';
      var repCol = (rep && rep.total > 0 && rep.bluffPct >= 55) ? COL_PINK : COL_MUTED;
      drawText(ctx, repText, 58, 111, 9.5, repCol, 'left', COL_SHADOW);

      // Right GİZLİ EKRAN badge
      var badgeBorder = amChef ? COL_PURPLE : COL_CYAN;
      var badgeFill = amChef ? '#2A1447' : '#0E293B';
      drawBox(ctx, 232, 80, 112, 42, badgeFill, badgeBorder, null);
      drawText(ctx, 'GİZLİ EKRAN', 288, 93, 9, COL_YELLOW, 'center', COL_SHADOW);
      drawText(ctx, amChef ? 'ROL: ŞEF' : 'ROL: TADIMCI', 288, 109, 10, badgeBorder, 'center', COL_SHADOW);
    }

    function renderPreviewView(ctx) {
      drawBox(ctx, 10, 136, 340, 368, COL_CARD_DARK, COL_PURPLE, COL_SHADOW);
      drawText(ctx, 'ZEHİRLİ İKRAM — SUŞİ BARI', 180, 162, 14, COL_YELLOW, 'center', COL_SHADOW);
      drawText(ctx, 'TATLI MI, ZEHİRLİ ACI MI?', 180, 184, 11, COL_CYAN, 'center', COL_SHADOW);

      // Conveyor belt showcase
      ctx.fillStyle = '#0D0F20';
      ctx.fillRect(20, 238, 320, 62);
      ctx.fillStyle = '#252B52';
      ctx.fillRect(20, 238, 320, 4);
      ctx.fillRect(20, 296, 320, 4);

      // Animated conveyor stripes
      var beltOff = Math.floor(animTime * 36) % 24;
      ctx.fillStyle = '#191D38';
      for (var bx = 22 + beltOff; bx < 332; bx += 24) {
        ctx.fillRect(bx, 246, 10, 46);
      }

      // Three showcase plates: Sweet, Covered Cloche, Spicy
      drawSushiPlateBase(ctx, 76, 280, 74, COL_MINT);
      drawSweetSushi(ctx, 76, 266, 3, animTime);

      drawSushiPlateBase(ctx, 180, 280, 86, COL_PURPLE);
      drawClocheDome(ctx, 180, 280, 0.92, Math.sin(animTime * 4) * 3 + 3, COL_PURPLE, true);

      drawSushiPlateBase(ctx, 284, 280, 74, COL_PINK);
      drawSpicySushi(ctx, 284, 266, 3, animTime);

      drawText(ctx, 'TATLI +20', 76, 320, 11, COL_MINT, 'center', COL_SHADOW);
      drawText(ctx, 'BLÖF?!', 180, 320, 11, COL_YELLOW, 'center', COL_SHADOW);
      drawText(ctx, 'ACI -15', 284, 320, 11, COL_PINK, 'center', COL_SHADOW);

      // Rule summary strip
      drawBox(ctx, 22, 344, 316, 142, COL_PANEL, COL_BORDER, null);
      drawText(ctx, 'NASIL OYNANIR?', 180, 366, 12, COL_YELLOW, 'center', COL_SHADOW);
      drawText(ctx, '1. ŞEF GİZLİCE TATLI / ACI SEÇER', 180, 392, 10.5, COL_TEXT, 'center', COL_SHADOW);
      drawText(ctx, '2. ÜSTÜNE BLÖF EMOJİSİ (😋 😈 😇) KOYAR', 180, 414, 10.5, COL_CYAN, 'center', COL_SHADOW);
      drawText(ctx, '3. TADIMCILAR YE VEYA REDDET SEÇER', 180, 436, 10.5, COL_MINT, 'center', COL_SHADOW);
      drawText(ctx, '4. KAPAKLAR KALKAR, PUANLAR DAĞILIR!', 180, 458, 10.5, COL_PINK, 'center', COL_SHADOW);
    }

    function renderChefPrepView(ctx) {
      prepHitBoxes = [];
      var guests = getGuestsForChef(chefId);
      var plates = (localSecret && localSecret.secretPlates) || {};
      var rowYs = computeGuestRowLayout(guests.length, 136, 98, 6);

      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var ry = rowYs[i];
        var plate = plates[g.id] || { dish: 'sweet', emoji: '😋' };
        var isSpicy = plate.dish === 'spicy';

        drawBox(ctx, 10, ry, 340, 98, COL_CARD_DARK, isSpicy ? '#802242' : '#1E6654', COL_SHADOW);

        // Row labels (>=14px from card top)
        drawText(ctx, shortName(g), 54, ry + 15, 11, g.color || COL_TEXT, 'left', COL_SHADOW);
        drawText(ctx, 'GİZLİ SUŞİ', 146, ry + 15, 9, COL_MUTED, 'center', COL_SHADOW);
        drawText(ctx, 'BLÖF EMOJİSİ', 268, ry + 15, 9, COL_MUTED, 'center', COL_SHADOW);

        // Guest avatar + mini sushi preview
        api.drawAvatar(ctx, g.avatarId, 18, ry + 34, 34);
        if (isSpicy) {
          drawSpicySushi(ctx, 73, ry + 56, 2, animTime);
        } else {
          drawSweetSushi(ctx, 73, ry + 56, 2, animTime);
        }

        // Dish toggle button (92 x 58 >= 44x44)
        var dishBtn = { x: 98, y: ry + 30, w: 94, h: 58, kind: 'dish', guestId: g.id };
        prepHitBoxes.push(dishBtn);
        var dishPressed = pressedKey === ('dish:' + g.id);
        var dishFill = isSpicy ? '#401124' : '#0E382D';
        var dishBorder = dishPressed ? COL_YELLOW : (isSpicy ? COL_PINK : COL_MINT);
        drawBox(ctx, dishBtn.x, dishBtn.y, dishBtn.w, dishBtn.h, dishFill, dishBorder, COL_SHADOW);
        drawText(ctx, isSpicy ? 'ACI!' : 'TATLI', dishBtn.x + dishBtn.w / 2, dishBtn.y + 21, 14, isSpicy ? COL_PINK : COL_MINT, 'center', COL_SHADOW);
        drawText(ctx, isSpicy ? 'TUZAK -15' : 'ÖDÜL +20', dishBtn.x + dishBtn.w / 2, dishBtn.y + 42, 9.5, COL_TEXT, 'center', COL_SHADOW);

        // 3 Emoji selector buttons (44 x 58 >= 44x44)
        for (var e = 0; e < EMOJIS.length; e++) {
          var em = EMOJIS[e];
          var emMeta = EMOJI_META[em];
          var ex = 198 + e * 48;
          var eBtn = { x: ex, y: ry + 30, w: 44, h: 58, kind: 'emoji', guestId: g.id, emoji: em };
          prepHitBoxes.push(eBtn);

          var selected = plate.emoji === em;
          var eFill = selected ? emMeta.bg : '#15182E';
          var eBorder = selected ? COL_YELLOW : '#303766';
          drawBox(ctx, eBtn.x, eBtn.y, eBtn.w, eBtn.h, eFill, eBorder, selected ? COL_SHADOW : null);
          drawEmojiGlyph(ctx, em, eBtn.x + 22, eBtn.y + 22, 22);
          drawText(ctx, emMeta.label, eBtn.x + 22, eBtn.y + 44, 8, selected ? COL_YELLOW : COL_MUTED, 'center', COL_SHADOW);
        }
      }

      // Big Submit Button at bottom of playfield
      var locked = localSecret && localSecret.locked;
      var pulseBorder = Math.floor(animTime * 5) % 2 === 0 ? COL_YELLOW : COL_PURPLE;
      var subPressed = pressedKey === 'submit';
      drawBox(
        ctx,
        SUBMIT_BTN.x,
        SUBMIT_BTN.y + (subPressed ? 2 : 0),
        SUBMIT_BTN.w,
        SUBMIT_BTN.h,
        locked ? '#1E213D' : '#321659',
        locked ? COL_MINT : pulseBorder,
        COL_SHADOW
      );
      drawText(
        ctx,
        locked ? 'SERVİS HAZIR — BEKLENİYOR ✓' : 'KAPAKLARI KAPAT VE SERVİS ET!',
        SUBMIT_BTN.x + SUBMIT_BTN.w / 2,
        SUBMIT_BTN.y + SUBMIT_BTN.h / 2 + (subPressed ? 2 : 0),
        13,
        locked ? COL_MINT : COL_YELLOW,
        'center',
        COL_SHADOW
      );
    }

    function renderTasterPrepView(ctx) {
      var chefP = getPlayerById(chefId);
      drawBox(ctx, 10, 136, 340, 224, COL_CARD_DARK, COL_PURPLE, COL_SHADOW);

      drawText(ctx, 'ŞEF ' + shortName(chefP) + ' GİZLİCE HAZIRLIYOR', 180, 158, 12, COL_YELLOW, 'center', COL_SHADOW);

      // Animated conveyor belt with covered cloches
      ctx.fillStyle = '#0D0F20';
      ctx.fillRect(20, 206, 320, 74);
      ctx.fillStyle = '#2A315E';
      ctx.fillRect(20, 206, 320, 4);
      ctx.fillRect(20, 276, 320, 4);

      var beltOff = Math.floor(animTime * 48) % 28;
      ctx.fillStyle = '#181C38';
      for (var bx = 22 + beltOff; bx < 332; bx += 28) {
        ctx.fillRect(bx, 214, 12, 58);
      }

      // 3 bobbing cloches
      for (var c = 0; c < 3; c++) {
        var cx = 74 + c * 106;
        var bob = Math.sin(animTime * 4.5 + c * 1.4) * 3;
        drawSushiPlateBase(ctx, cx, 264, 78, COL_PURPLE);
        drawClocheDome(ctx, cx, 264, 0.85, Math.max(0, bob), COL_CYAN, true);
      }

      // Strategic tip based on Chef's past revealed bluff history
      var rep = publicReputation[chefId];
      var tipText = 'İPUCU: EMOJİLERE KÖRÜ KÖRÜNE GÜVENME!';
      var tipCol = COL_CYAN;
      if (rep && rep.total > 0) {
        if (rep.bluffPct >= 60) {
          tipText = 'DİKKAT! BU ŞEF %' + rep.bluffPct + ' BLÖF YAPTI!';
          tipCol = COL_PINK;
        } else if (rep.bluffPct <= 30) {
          tipText = 'BU ŞEF GENELDE DÜRÜST (%' + rep.bluffPct + ' BLÖF)';
          tipCol = COL_MINT;
        } else {
          tipText = 'DENGELİ ŞEF: %' + rep.bluffPct + ' BLÖF ORANI';
          tipCol = COL_YELLOW;
        }
      }
      drawText(ctx, tipText, 180, 310, 11, tipCol, 'center', COL_SHADOW);
      drawText(ctx, 'TABAĞIN BİRAZDAN ÖNÜNE GELECEK...', 180, 336, 10, COL_MUTED, 'center', COL_SHADOW);

      // Score cheat sheet panel
      drawBox(ctx, 10, 368, 340, 136, COL_PANEL, COL_BORDER, COL_SHADOW);
      drawText(ctx, 'PUAN KURALLARI', 180, 388, 12, COL_YELLOW, 'center', COL_SHADOW);

      var rules = [
        { x: 18, y: 404, title: 'TATLI + YE', sub: '+20 PUAN', col: COL_MINT, bg: '#0E332A' },
        { x: 184, y: 404, title: 'ACI + YE', sub: '-15 (ŞEF +15)', col: COL_PINK, bg: '#3B1122' },
        { x: 18, y: 452, title: 'ACI + REDDET', sub: '+12 PUAN', col: COL_CYAN, bg: '#0E2D3D' },
        { x: 184, y: 452, title: 'TATLI + REDDET', sub: '0 (ŞEF +10)', col: COL_YELLOW, bg: '#383010' }
      ];
      for (var r = 0; r < rules.length; r++) {
        var it = rules[r];
        drawBox(ctx, it.x, it.y, 158, 42, it.bg, it.col, null);
        drawText(ctx, it.title, it.x + 79, it.y + 15, 10, COL_TEXT, 'center', COL_SHADOW);
        drawText(ctx, it.sub, it.x + 79, it.y + 30, 10, it.col, 'center', COL_SHADOW);
      }
    }

    function renderTasterDecideView(ctx) {
      var guests = getGuestsForChef(chefId);
      var chefP = getPlayerById(chefId);

      // 1) Compact status bar showing who has locked in (never leaking choices!)
      var pillGap = 6;
      var count = Math.max(1, guests.length);
      var pillW = Math.floor((340 - (count - 1) * pillGap) / count);
      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var px = 10 + i * (pillW + pillGap);
        var done = !!decidedMap[g.id];
        var isMe = g.id === localId;
        drawBox(ctx, px, 134, pillW, 50, isMe ? '#1E2347' : COL_PANEL, done ? COL_MINT : (isMe ? COL_CYAN : COL_BORDER), null);
        api.drawAvatar(ctx, g.avatarId, px + 6, 147, 24);
        drawText(ctx, shortName(g), px + 36, 151, 9.5, isMe ? COL_YELLOW : COL_TEXT, 'left', COL_SHADOW);
        drawText(ctx, done ? 'KARAR ✓' : 'DÜŞÜNÜYOR', px + 36, 168, 8.5, done ? COL_MINT : COL_MUTED, 'left', COL_SHADOW);
      }

      // 2) Private Plate Showcase (GİZLİ EKRAN)
      var myEmoji = (localSecret && localSecret.emoji) ? localSecret.emoji : '😋';
      var emMeta = EMOJI_META[myEmoji] || EMOJI_META['😋'];

      drawBox(ctx, 10, 192, 340, 198, COL_CARD_DARK, COL_PURPLE, COL_SHADOW);
      drawText(ctx, 'GİZLİ EKRAN — SENİN TABAĞIN', 180, 210, 11.5, COL_PURPLE, 'center', COL_SHADOW);

      // Sushi bar wooden counter top inside card
      ctx.fillStyle = '#23274A';
      ctx.fillRect(16, 314, 328, 36);
      ctx.fillStyle = '#384073';
      ctx.fillRect(16, 314, 328, 4);

      // Covered silver cloche on left-center (contents strictly secret!)
      var bob = Math.sin(animTime * 4) * 2;
      drawSushiPlateBase(ctx, 114, 326, 120, emMeta.color);
      drawClocheDome(ctx, 114, 326, 1.26, 0 + Math.max(0, bob), emMeta.color, true);

      // Chef's Bluff Emoji Speech Bubble on right
      drawBox(ctx, 200, 228, 136, 106, emMeta.bg, emMeta.color, COL_SHADOW);
      // Speech tail pointing toward cloche
      ctx.fillStyle = emMeta.color;
      ctx.fillRect(192, 276, 8, 12);
      ctx.fillStyle = emMeta.bg;
      ctx.fillRect(195, 279, 6, 6);

      drawText(ctx, 'ŞEFİN EMOJİSİ', 268, 243, 9, COL_TEXT, 'center', COL_SHADOW);
      drawEmojiGlyph(ctx, myEmoji, 268, 278, 38);
      drawText(ctx, emMeta.label, 268, 314, 11, emMeta.color, 'center', COL_SHADOW);

      // Caption at bottom of private card
      drawText(
        ctx,
        'ŞEF ' + shortName(chefP) + ': "' + emMeta.hint + '"',
        180,
        372,
        10,
        COL_YELLOW,
        'center',
        COL_SHADOW
      );

      // 3) Big Mobile Touch Decision Buttons (YE! / REDDET!)
      var eatSelected = localChoice === 'eat';
      var rejSelected = localChoice === 'reject';
      var eatDim = rejSelected;
      var rejDim = eatSelected;

      // YE button
      var eatPress = pressedKey === 'eat' && !localChoice;
      drawBox(
        ctx,
        EAT_BTN.x,
        EAT_BTN.y + (eatPress ? 2 : 0),
        EAT_BTN.w,
        EAT_BTN.h,
        eatDim ? '#121526' : '#0E382D',
        eatSelected ? COL_YELLOW : (eatDim ? '#2C3252' : COL_MINT),
        COL_SHADOW
      );
      drawText(
        ctx,
        eatSelected ? 'YE! ✓' : 'YE!',
        EAT_BTN.x + EAT_BTN.w / 2,
        EAT_BTN.y + 34 + (eatPress ? 2 : 0),
        22,
        eatDim ? COL_MUTED : (eatSelected ? COL_YELLOW : COL_MINT),
        'center',
        COL_SHADOW
      );
      drawText(ctx, 'TATLI: +20', EAT_BTN.x + EAT_BTN.w / 2, EAT_BTN.y + 68, 11, eatDim ? COL_MUTED : COL_MINT, 'center', COL_SHADOW);
      drawText(ctx, 'ACI: -15', EAT_BTN.x + EAT_BTN.w / 2, EAT_BTN.y + 88, 11, eatDim ? COL_MUTED : COL_PINK, 'center', COL_SHADOW);

      // REDDET button
      var rejPress = pressedKey === 'reject' && !localChoice;
      drawBox(
        ctx,
        REJECT_BTN.x,
        REJECT_BTN.y + (rejPress ? 2 : 0),
        REJECT_BTN.w,
        REJECT_BTN.h,
        rejDim ? '#121526' : '#3B1124',
        rejSelected ? COL_YELLOW : (rejDim ? '#2C3252' : COL_PINK),
        COL_SHADOW
      );
      drawText(
        ctx,
        rejSelected ? 'REDDET ✓' : 'REDDET!',
        REJECT_BTN.x + REJECT_BTN.w / 2,
        REJECT_BTN.y + 34 + (rejPress ? 2 : 0),
        19,
        rejDim ? COL_MUTED : (rejSelected ? COL_YELLOW : COL_PINK),
        'center',
        COL_SHADOW
      );
      drawText(ctx, 'ACI: +12', REJECT_BTN.x + REJECT_BTN.w / 2, REJECT_BTN.y + 68, 11, rejDim ? COL_MUTED : COL_CYAN, 'center', COL_SHADOW);
      drawText(ctx, 'TATLI: 0', REJECT_BTN.x + REJECT_BTN.w / 2, REJECT_BTN.y + 88, 11, rejDim ? COL_MUTED : COL_YELLOW, 'center', COL_SHADOW);
    }

    function renderChefDecideView(ctx) {
      var guests = getGuestsForChef(chefId);
      var plates = (localSecret && localSecret.secretPlates) || {};
      var rowYs = computeGuestRowLayout(guests.length, 136, 104, 6);

      for (var i = 0; i < guests.length; i++) {
        var g = guests[i];
        var ry = rowYs[i];
        var plate = plates[g.id] || { dish: 'sweet', emoji: '😋' };
        var isSpicy = plate.dish === 'spicy';
        var done = !!decidedMap[g.id];
        var emMeta = EMOJI_META[plate.emoji] || EMOJI_META['😋'];

        drawBox(ctx, 10, ry, 340, 104, COL_CARD_DARK, done ? COL_MINT : COL_PURPLE, COL_SHADOW);

        // Guest avatar & name
        api.drawAvatar(ctx, g.avatarId, 20, ry + 18, 36);
        drawText(ctx, shortName(g), 38, ry + 72, 10.5, g.color || COL_TEXT, 'center', COL_SHADOW);

        // Chef's own secret dish (ONLY visible on Chef's private screen)
        drawBox(ctx, 74, ry + 14, 104, 76, isSpicy ? '#3B1122' : '#0E332A', isSpicy ? COL_PINK : COL_MINT, null);
        if (isSpicy) {
          drawSpicySushi(ctx, 126, ry + 42, 2.2, animTime);
        } else {
          drawSweetSushi(ctx, 126, ry + 42, 2.2, animTime);
        }
        drawText(ctx, isSpicy ? 'ACI (-15)' : 'TATLI (+20)', 126, ry + 74, 10, isSpicy ? COL_PINK : COL_MINT, 'center', COL_SHADOW);

        // Bluff emoji placed
        drawBox(ctx, 184, ry + 14, 58, 76, emMeta.bg, emMeta.color, null);
        drawEmojiGlyph(ctx, plate.emoji, 213, ry + 42, 26);
        drawText(ctx, emMeta.label, 213, ry + 74, 8.5, emMeta.color, 'center', COL_SHADOW);

        // Guest live decision status
        var dots = '.'.repeat(1 + (Math.floor(animTime * 3) % 3));
        drawBox(ctx, 248, ry + 14, 94, 76, done ? '#0E332A' : '#181B36', done ? COL_MINT : COL_BORDER, null);
        drawText(ctx, done ? 'KARAR' : 'DÜŞÜNÜYOR', 295, ry + 42, 10, done ? COL_MINT : COL_MUTED, 'center', COL_SHADOW);
        drawText(ctx, done ? 'VERDİ ✓' : dots, 295, ry + 64, 11, done ? COL_YELLOW : COL_CYAN, 'center', COL_SHADOW);
      }

      drawBox(ctx, 10, 468, 340, 36, COL_PANEL, COL_PURPLE, COL_SHADOW);
      drawText(ctx, 'GİZLİ ŞEF EKRANI: MİSAFİRLER KARAR VERİYOR', 180, 486, 10.5, COL_YELLOW, 'center', COL_SHADOW);
    }

    function renderRevealView(ctx) {
      var list = revealResults || [];
      var rowYs = computeGuestRowLayout(list.length, 136, 104, 6);
      var liftProgress = clamp(revealAnim / 0.50, 0, 1);
      var easeLift = 1 - Math.pow(1 - liftProgress, 3);

      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        var g = getPlayerById(r.guestId);
        var ry = rowYs[i];
        var isSpicy = r.dish === 'spicy';
        var positive = r.guestDelta > 0;
        var negative = r.guestDelta < 0;
        var cardBorder = negative ? COL_PINK : (positive ? COL_MINT : COL_YELLOW);

        drawBox(ctx, 10, ry, 340, 104, COL_CARD_DARK, cardBorder, COL_SHADOW);

        // Guest avatar & name
        if (g) {
          api.drawAvatar(ctx, g.avatarId, 20, ry + 16, 36);
          drawText(ctx, shortName(g), 38, ry + 70, 10.5, g.color || COL_TEXT, 'center', COL_SHADOW);
        }

        // Sushi plate reveal with animated rising cloche!
        drawSushiPlateBase(ctx, 118, ry + 68, 86, isSpicy ? COL_PINK : COL_MINT);
        if (isSpicy) {
          drawSpicySushi(ctx, 118, ry + 54, 2.5, animTime);
        } else {
          drawSweetSushi(ctx, 118, ry + 54, 2.5, animTime);
        }

        if (liftProgress < 0.98) {
          ctx.save();
          ctx.globalAlpha = 1 - easeLift;
          drawClocheDome(ctx, 118, ry + 68, 0.92, easeLift * 36, COL_PURPLE, false);
          ctx.restore();
        }

        drawText(ctx, isSpicy ? 'ACI SUŞİ' : 'TATLI SUŞİ', 118, ry + 90, 9.5, isSpicy ? COL_PINK : COL_MINT, 'center', COL_SHADOW);

        // Emoji + BLÖF indicator
        var emMeta = EMOJI_META[r.emoji] || EMOJI_META['😋'];
        drawBox(ctx, 174, ry + 16, 56, 72, emMeta.bg, r.deceptive ? COL_YELLOW : emMeta.color, null);
        drawEmojiGlyph(ctx, r.emoji, 202, ry + 42, 24);
        drawText(ctx, r.deceptive ? 'BLÖF!' : 'DÜRÜST', 202, ry + 72, 8.5, r.deceptive ? COL_YELLOW : COL_MINT, 'center', COL_SHADOW);

        // Choice + Score Outcome
        var choiceStr = r.choice === 'eat' ? 'YEDİ' : 'REDDETTİ';
        var deltaStr = r.guestDelta > 0 ? ('+' + r.guestDelta) : String(r.guestDelta);
        drawBox(ctx, 236, ry + 16, 106, 72, COL_PANEL, cardBorder, null);
        drawText(ctx, choiceStr, 289, ry + 32, 10, COL_TEXT, 'center', COL_SHADOW);
        drawText(ctx, deltaStr, 289, ry + 54, 18, cardBorder, 'center', COL_SHADOW);
        drawText(ctx, r.tag, 289, ry + 75, 8.5, cardBorder, 'center', COL_SHADOW);
      }

      // Bottom Chef Earnings Bar
      var chefP = getPlayerById(chefId);
      var chefGainStr = lastRoundChefGain > 0 ? ('+' + lastRoundChefGain + ' PUAN!') : '+0 PUAN';
      drawBox(ctx, 10, 468, 340, 36, lastRoundChefGain > 0 ? '#2D164D' : COL_PANEL, lastRoundChefGain > 0 ? COL_YELLOW : COL_BORDER, COL_SHADOW);
      drawText(
        ctx,
        'ŞEF ' + shortName(chefP) + ' KAZANCI: ' + chefGainStr,
        180,
        486,
        11.5,
        lastRoundChefGain > 0 ? COL_YELLOW : COL_MUTED,
        'center',
        COL_SHADOW
      );
    }

    function renderScoreboardCards(ctx) {
      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * 86;
        var p = players[i];

        if (!p) {
          drawBox(ctx, cx, SCORE_Y, SCORE_W, SCORE_H, '#101222', '#252A4A', COL_SHADOW);
          drawText(ctx, 'BOŞ', cx + SCORE_W / 2, SCORE_Y + SCORE_H / 2, 11, '#4A527A', 'center', COL_SHADOW);
          continue;
        }

        var isChef = p.id === chefId;
        var isMe = p.id === localId;
        var borderCol = isChef ? COL_PURPLE : (isMe ? COL_YELLOW : (p.color || COL_BORDER));
        var fillCol = isMe ? '#1F2345' : COL_CARD;

        drawBox(ctx, cx, SCORE_Y, SCORE_W, SCORE_H, fillCol, borderCol, COL_SHADOW);

        // Top tag inside card (y = 528 -> 14px from top border 514)
        var topLabel = isChef ? 'ŞEF' : (isMe ? 'SEN' : (p.isBot ? 'BOT' : 'OYUNCU'));
        var topCol = isChef ? COL_PURPLE : (isMe ? COL_YELLOW : COL_MUTED);
        if (phase === 'decide' && !isChef && decidedMap[p.id]) {
          topLabel = 'HAZIR ✓';
          topCol = COL_MINT;
        } else if (phase === 'reveal' && typeof lastRoundDeltas[p.id] === 'number') {
          var d = lastRoundDeltas[p.id];
          topLabel = d > 0 ? ('+' + d) : String(d);
          topCol = d > 0 ? COL_MINT : (d < 0 ? COL_PINK : COL_YELLOW);
        }
        drawText(ctx, topLabel, cx + SCORE_W / 2, SCORE_Y + 15, 10, topCol, 'center', COL_SHADOW);

        // Player Avatar (32x32 at y: 540..572)
        api.drawAvatar(ctx, p.avatarId, cx + 25, SCORE_Y + 26, 32);

        // Mini chef crown dot if Chef
        if (isChef) {
          ctx.fillStyle = COL_YELLOW;
          ctx.fillRect(cx + 62, SCORE_Y + 26, 8, 5);
          ctx.fillRect(cx + 62, SCORE_Y + 23, 2, 3);
          ctx.fillRect(cx + 65, SCORE_Y + 23, 2, 3);
          ctx.fillRect(cx + 68, SCORE_Y + 23, 2, 3);
        }

        // Player Name (truncated to 7 chars, y = 586)
        drawText(ctx, shortName(p), cx + SCORE_W / 2, SCORE_Y + 72, 10, COL_TEXT, 'center', COL_SHADOW);

        // Player Score (y = 608 -> 18px from bottom 626)
        drawText(ctx, String(p.score), cx + SCORE_W / 2, SCORE_Y + 94, 15, p.color || COL_YELLOW, 'center', COL_SHADOW);
      }
    }

    // ---- Public Instance Methods ----

    return {
      start: function () {
        if (destroyed) return;
        started = true;
        if (isHost) {
          chefOrder = buildChefRotation();
          beginRound(1);
        } else {
          // Guest waits for Host's initial onPublicData & onPrivateData
          roundNum = 1;
          phase = 'prep';
          phaseDuration = PREP_DURATION;
          phaseTimer = PREP_DURATION;
          if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
        }
      },

      update: function (dt, timeLeft) {
        if (destroyed || !started) return;
        animTime += dt;

        // Tick countdown SFX on last 2 seconds of active phases
        if ((phase === 'prep' && !chefSubmitted) || (phase === 'decide' && decideEarlyTimer <= 0)) {
          var ceilSec = Math.ceil(phaseTimer);
          if (ceilSec <= 2 && ceilSec >= 1 && ceilSec !== lastTickSec) {
            lastTickSec = ceilSec;
            api.sfx.tick();
          }
        }

        if (phase === 'reveal') {
          revealAnim += dt;
        }

        // Non-host smoothly interpolates phaseTimer locally between host syncs
        if (!isHost) {
          phaseTimer = Math.max(0, phaseTimer - dt);
          return;
        }

        // ---- Host Authoritative Simulation ----
        hostPhaseElapsed += dt;
        phaseTimer = Math.max(0, phaseTimer - dt);

        if (phase === 'prep') {
          var chefPlayer = getPlayerById(chefId);
          if (chefPlayer && chefPlayer.isBot && !hostBotChefDone && hostPhaseElapsed >= hostBotChefReadyAt) {
            hostBotChefDone = true;
            chefSubmitted = true;
            prepEarlyTimer = 0.7;
            api.broadcastPublic(buildPublicSnapshot());
          }
          if (prepEarlyTimer > 0) {
            prepEarlyTimer -= dt;
            if (prepEarlyTimer <= 0) {
              enterDecidePhase();
              return;
            }
          } else if (phaseTimer <= 0) {
            enterDecidePhase();
            return;
          }
        } else if (phase === 'decide') {
          // Process staggered bot taster decisions
          var guests = getGuestsForChef(chefId);
          for (var i = 0; i < guests.length; i++) {
            var g = guests[i];
            if (g.isBot && !hostChoices[g.id]) {
              var targetT = hostBotDecideTimes[g.id];
              if (typeof targetT === 'number' && hostPhaseElapsed >= targetT) {
                var plate = hostSecretPlates[g.id];
                var emojiSeen = plate ? plate.emoji : '😋';
                var botDecision = computeBotTasterDecision(g, chefId, emojiSeen);
                hostHandleTasterChoice(g.id, botDecision);
              }
            }
          }

          if (decideEarlyTimer > 0) {
            decideEarlyTimer -= dt;
            if (decideEarlyTimer <= 0) {
              enterRevealPhase();
              return;
            }
          } else if (phaseTimer <= 0) {
            enterRevealPhase();
            return;
          }
        } else if (phase === 'reveal') {
          if (phaseTimer <= 0) {
            if (roundNum < TOTAL_ROUNDS) {
              beginRound(roundNum + 1);
            } else {
              phase = 'match_end';
              phaseDuration = MATCH_END_DURATION;
              phaseTimer = MATCH_END_DURATION;
              api.broadcastPublic(buildPublicSnapshot());
              api.sfx.win();
            }
          }
        } else if (phase === 'match_end') {
          if (phaseTimer <= 0) {
            api.finish();
          }
        }
      },

      render: function (ctx) {
        if (destroyed) return;
        if (!started) {
          animTime += 0.016;
        }

        drawSushiBarBackdrop(ctx, animTime);
        renderTopBanner(ctx);
        renderChefStrip(ctx);

        var amChef = localSecret ? (localSecret.role === 'chef') : (chefId === localId);

        if (phase === 'preview') {
          renderPreviewView(ctx);
        } else if (phase === 'prep') {
          if (amChef) {
            renderChefPrepView(ctx);
          } else {
            renderTasterPrepView(ctx);
          }
        } else if (phase === 'decide') {
          if (amChef) {
            renderChefDecideView(ctx);
          } else {
            renderTasterDecideView(ctx);
          }
        } else if (phase === 'reveal' || phase === 'match_end') {
          renderRevealView(ctx);
        }

        renderScoreboardCards(ctx);
      },

      onPointerDown: function (x, y) {
        if (destroyed || !started) return;
        pressedKey = null;

        var amChef = localSecret ? (localSecret.role === 'chef') : (chefId === localId);

        if (phase === 'prep' && amChef && localSecret && !localSecret.locked) {
          // Check submit button first
          if (hitRect(x, y, SUBMIT_BTN)) {
            pressedKey = 'submit';
            localChefSubmit();
            return;
          }
          // Check dish / emoji controls
          for (var i = 0; i < prepHitBoxes.length; i++) {
            var hb = prepHitBoxes[i];
            if (hitRect(x, y, hb)) {
              if (hb.kind === 'dish') {
                pressedKey = 'dish:' + hb.guestId;
                localToggleDish(hb.guestId);
                api.burst(hb.x + hb.w / 2, hb.y + hb.h / 2, COL_YELLOW, 6);
              } else if (hb.kind === 'emoji') {
                pressedKey = 'emoji:' + hb.guestId + ':' + hb.emoji;
                localSelectEmoji(hb.guestId, hb.emoji);
                api.burst(hb.x + hb.w / 2, hb.y + hb.h / 2, COL_CYAN, 6);
              }
              return;
            }
          }
        } else if (phase === 'decide' && !amChef && !localChoice) {
          if (hitRect(x, y, EAT_BTN)) {
            pressedKey = 'eat';
            localTasterChoose('eat');
            return;
          }
          if (hitRect(x, y, REJECT_BTN)) {
            pressedKey = 'reject';
            localTasterChoose('reject');
            return;
          }
        }
      },

      onPointerMove: function () {
        // No drag gestures needed
      },

      onPointerUp: function () {
        pressedKey = null;
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || destroyed || !action || typeof action !== 'object') return;
        if (action.round && action.round !== roundNum) return;

        if (action.type === 'chef_update') {
          hostHandleChefUpdate(playerId, action.guestId, action.dish, action.emoji);
        } else if (action.type === 'chef_submit') {
          hostHandleChefSubmit(playerId, action.secretPlates);
        } else if (action.type === 'taster_choice') {
          hostHandleTasterChoice(playerId, action.choice);
        }
      },

      onPrivateData: function (payload) {
        if (destroyed || !payload || typeof payload !== 'object') return;
        if (payload.role === 'chef') {
          localSecret = {
            role: 'chef',
            round: payload.round || roundNum,
            phase: payload.phase || phase,
            chefId: payload.chefId || chefId,
            secretPlates: cloneSecretPlates(payload.secretPlates),
            locked: !!payload.locked
          };
        } else if (payload.role === 'taster') {
          localSecret = {
            role: 'taster',
            round: payload.round || roundNum,
            phase: payload.phase || phase,
            fromChef: payload.fromChef || chefId,
            emoji: payload.emoji || null,
            plateStyle: payload.plateStyle || 0
          };
        }
      },

      onPublicData: function (payload) {
        if (destroyed || isHost || !payload || typeof payload !== 'object') return;
        var prevPhase = phase;
        var prevRound = roundNum;

        if (typeof payload.round === 'number') roundNum = payload.round;
        if (payload.phase) phase = payload.phase;
        if (typeof payload.phaseTimer === 'number') phaseTimer = payload.phaseTimer;
        if (typeof payload.phaseDuration === 'number') phaseDuration = payload.phaseDuration;
        if (payload.chefId) chefId = payload.chefId;
        chefSubmitted = !!payload.chefSubmitted;

        decidedMap = {};
        if (Array.isArray(payload.decidedIds)) {
          for (var i = 0; i < payload.decidedIds.length; i++) {
            decidedMap[payload.decidedIds[i]] = true;
          }
        }
        if (payload.reputation && typeof payload.reputation === 'object') {
          publicReputation = payload.reputation;
        }
        if (payload.lastRoundDeltas && typeof payload.lastRoundDeltas === 'object') {
          lastRoundDeltas = payload.lastRoundDeltas;
        }
        if (typeof payload.lastRoundChefGain === 'number') {
          lastRoundChefGain = payload.lastRoundChefGain;
        }

        if (roundNum !== prevRound) {
          localChoice = null;
          revealResults = null;
          revealAnim = 0;
          if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
        }

        if (phase === 'decide' && prevPhase !== 'decide') {
          localChoice = null;
          api.sfx.start();
        }

        if ((phase === 'reveal' || phase === 'match_end') && Array.isArray(payload.revealResults)) {
          revealResults = payload.revealResults;
          if (prevPhase !== 'reveal' && phase === 'reveal') {
            revealAnim = 0;
            triggerRevealFeedback();
          }
        }

        if (phase === 'match_end' && prevPhase !== 'match_end') {
          api.sfx.win();
        }
      },

      onKeyDown: function (key) {
        if (destroyed || !started) return;
        var amChef = localSecret ? (localSecret.role === 'chef') : (chefId === localId);
        if (phase === 'decide' && !amChef && !localChoice) {
          if (key === 'ArrowLeft' || key === 'a' || key === 'A' || key === '1') {
            localTasterChoose('eat');
          } else if (key === 'ArrowRight' || key === 'd' || key === 'D' || key === '2') {
            localTasterChoose('reject');
          }
        } else if (phase === 'prep' && amChef && localSecret && !localSecret.locked) {
          if (key === ' ' || key === 'Enter') {
            localChefSubmit();
          }
        }
      },

      destroy: function () {
        destroyed = true;
        prepHitBoxes = [];
      }
    };
  }

  // Register Mini-Game #27
  if (window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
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
      create: createGame
    });
  }
})();
