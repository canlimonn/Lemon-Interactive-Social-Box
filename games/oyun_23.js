/* Lemon Interactive - Social Box
 * Mini Game 23: Curuk Sandik (Strateji - Iskele Muzayede & Risk-Odul)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'curuk-sandik';
  var GAME_NUMBER = '23';
  var GAME_TITLE = 'Çürük Sandık';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#FF9933';
  var GAME_RULE = 'Açık hazineye teklif artır, gizli lanet riskinden önce çekil!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Match parameters
  var TOTAL_ROUNDS = 5;
  var START_GOLD = 60;
  var BID_DURATION = 13.0;
  var OPENING_DURATION = 0.65;
  var REVEAL_DURATION = 3.2;
  var CLEAN_WIN_BONUS = 10;
  var FOLD_CAUTION_BONUS = 4;
  var MIN_EXTENSION_LEFT = 2.0;
  var MAX_EXTENSIONS_PER_ROUND = 2;
  var EXTENSION_STEP = 1.5;

  // Color palette (32-bit Modern Pixel Art)
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_CARD = '#1B1E38';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_RED = '#FF3366';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_TEXT = '#F4F6FF';
  var COL_MUTED = '#8A93B8';
  var COL_SHADOW = '#070812';
  var FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Layout bounds (strictly within x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 58;

  var STAGE_X = 12;
  var STAGE_Y = 74;
  var STAGE_W = 336;
  var STAGE_H = 282;

  var CTRL_X = 12;
  var CTRL_Y = 362;
  var CTRL_W = 336;
  var CTRL_H = 144;

  var BTN_Y = 406;
  var BTN_W = 102;
  var BTN_H = 88;
  var BTN_BID5 = { x: 20, y: BTN_Y, w: BTN_W, h: BTN_H };
  var BTN_BID15 = { x: 129, y: BTN_Y, w: BTN_W, h: BTN_H };
  var BTN_FOLD = { x: 238, y: BTN_Y, w: BTN_W, h: BTN_H };

  var SCORE_Y = 514;
  var SCORE_W = 82;
  var SCORE_H = 112;

  // Pixel Sprites
  var SPRITE_CHEST_CLOSED = [
    '..OOOOOOOOOOOO..',
    '.OYYYYYYYYYYYYO.',
    'OOBBBBBBBBBBBBOO',
    'OOBBHHHHHHHHBBOO',
    'OOBBBYYYYYYBBBOO',
    'OOBBBBBBBBBBBBOO',
    'OOOOOOOOOOOOOOOO',
    'OODDDDDDDDDDDDOO',
    'OODDDYYYYYYDDDOO',
    'OODDDYYOOYYDDDOO',
    'OODDDYYYYYYDDDOO',
    'OODDDDDDDDDDDDOO',
    'OODBBBBBBBBBBDOO',
    '.OOOOOOOOOOOOOO.'
  ];

  var SPRITE_CHEST_CLEAN = [
    '..OOOOOOOOOOOO..',
    '.OOBBBBBBBBBBOO.',
    'OOBBWWWWWWWWBBOO',
    'OOBWYYYYYYYYWBOO',
    'OOWYYWYYYYWYYWOO',
    'OOYWWYYYYYYWWYOO',
    'OOOOOOOOOOOOOOOO',
    'OODDDDDDDDDDDDOO',
    'OODDDYYYYYYDDDOO',
    'OODDDYYOOYYDDDOO',
    'OODDDYYYYYYDDDOO',
    'OODDDDDDDDDDDDOO',
    'OODBBBBBBBBBBDOO',
    '.OOOOOOOOOOOOOO.'
  ];

  var SPRITE_CHEST_CURSED = [
    '..OOOOOOOOOOOO..',
    '.OOPPPPPPPPPPOO.',
    'OOPPGGPPPPGGPPOO',
    'OOPGRRPPPPRRGPOO',
    'OOGPPPPPPPPPPGOO',
    'OOPPGRRRRRRGPPOO',
    'OOOOOOOOOOOOOOOO',
    'OODDDDDDDDDDDDOO',
    'OODDDPPPPPPDDDOO',
    'OODDDPPRRPPDDDOO',
    'OODDDPPPPPPDDDOO',
    'OODDDDDDDDDDDDOO',
    'OODGGGGGGGGGGDOO',
    '.OOOOOOOOOOOOOO.'
  ];

  var SPRITE_SKULL = [
    '..OOOOOO..',
    '.OWWWWWWO.',
    'OWWWWWWWO.',
    'OWOOWWOOWO',
    'OWOOWWOOWO',
    'OWWWWWWWWO',
    '.OWWOOOWO.',
    '..OWOWOW..',
    '..OOOOOO..'
  ];

  var SPRITE_COIN = [
    '.OOOO.',
    'OYYYYO',
    'OYWWYO',
    'OYWYYO',
    'OYYYYO',
    '.OOOO.'
  ];

  var SPRITE_GAVEL = [
    '..OOOOOO....',
    '.OYYYYYYO...',
    'OBBBBBBBBO..',
    'OBBHHHHBBO..',
    '.OYYYYYYO...',
    '....OOBBO...',
    '.....OOBBO..',
    '......OOBBO.',
    '.......OOBO.',
    '........OO..'
  ];

  var SPRITE_PALETTE = {
    O: '#080912',
    Y: '#FFE600',
    W: '#FFF9D6',
    H: '#D48A45',
    B: '#9E5824',
    D: '#633312',
    P: '#B366FF',
    R: '#FF3366',
    G: '#38E07B'
  };

  function getLB() {
    return window.LemonBox || {};
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var ix = Math.round(x);
    var iy = Math.round(y);
    var iw = Math.round(w);
    var ih = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(ix + 2, iy + 2, iw, ih);
    }
    ctx.fillStyle = fill || COL_CARD;
    ctx.fillRect(ix, iy, iw, ih);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(ix + 1, iy + 1, iw - 2, ih - 2);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size || 12) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || COL_TEXT;
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawSprite(ctx, rows, x, y, scale, paletteOverride) {
    var pal = paletteOverride || SPRITE_PALETTE;
    var s = Math.max(1, Math.round(scale));
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var line = rows[r];
      for (var c = 0; c < line.length; c++) {
        var ch = line.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function hitTest(rx, ry, rect) {
    return rx >= rect.x && rx <= rect.x + rect.w && ry >= rect.y && ry <= rect.y + rect.h;
  }

  function clamp(val, lo, hi) {
    return val < lo ? lo : (val > hi ? hi : val);
  }

  function randRange(rng, lo, hi) {
    return lo + rng() * (hi - lo);
  }

  function pickOne(rng, arr) {
    return arr[Math.floor(rng() * arr.length) % arr.length];
  }

  function generateChests(rng) {
    // 5 varied dock chests spanning safe value, tense mid-risk, and tempting traps
    var templates = [
      { tOpts: [25, 30, 35], rOpts: [20, 25], pOpts: [30, 35] },
      { tOpts: [35, 40, 45], rOpts: [30, 35, 40], pOpts: [35, 40] },
      { tOpts: [45, 50, 55], rOpts: [40, 45, 50], pOpts: [35, 40, 45] },
      { tOpts: [50, 55, 60], rOpts: [55, 60, 65], pOpts: [40, 45, 50] },
      { tOpts: [55, 60, 65], rOpts: [35, 45, 55, 65], pOpts: [35, 45, 50] }
    ];

    // Shuffle middle 3 templates for variety while keeping round 1 welcoming and round 5 exciting
    var mid = [templates[1], templates[2], templates[3]];
    for (var i = mid.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = mid[i];
      mid[i] = mid[j];
      mid[j] = tmp;
    }
    var ordered = [templates[0], mid[0], mid[1], mid[2], templates[4]];

    var list = [];
    for (var k = 0; k < TOTAL_ROUNDS; k++) {
      var tpl = ordered[k];
      var treasure = pickOne(rng, tpl.tOpts);
      var riskPct = pickOne(rng, tpl.rOpts);
      var penalty = pickOne(rng, tpl.pOpts);
      var risk = riskPct / 100;
      var isCursed = rng() < risk;
      list.push({
        treasure: treasure,
        riskPct: riskPct,
        risk: risk,
        penalty: penalty,
        isCursed: isCursed
      });
    }
    return list;
  }

  function createGame(api) {
    var players = (api.players || []).slice(0, 4);
    var isHost = !!api.isHost;
    var localId = api.localPlayerId;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    // Player lookup and runtime mirrors
    var playerMap = {};
    var scores = {};
    var folded = {};
    var roundDeltas = {};
    var botTimers = {};
    var botIntents = {};
    var playerCardFlash = {};

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      playerMap[p.id] = p;
      scores[p.id] = START_GOLD;
      folded[p.id] = false;
      roundDeltas[p.id] = null;
      botTimers[p.id] = 0.8 + i * 0.25;
      botIntents[p.id] = { noise: 0 };
      playerCardFlash[p.id] = 0;
    }

    // Generate all 5 chests on host (client also creates placeholder for pre-start preview)
    var chests = generateChests(rng);

    // Core match state
    var started = false;
    var ended = false;
    var destroyed = false;
    var roundIndex = 0; // 0..4
    var phase = 'BIDDING'; // 'BIDDING' | 'OPENING' | 'REVEAL' | 'DONE'
    var roundTimer = BID_DURATION;
    var roundExtensions = 0;
    var currentBid = 0;
    var leaderId = null;
    var lastLog = 'SANDIK İSKELEDE! TEKLİF VER YA DA ÇEKİL';
    var lastLogColor = COL_CYAN;
    var revealedPenalty = 0;
    var revealedCursed = false;
    var revealHeadline = '';
    var revealSubline = '';
    var revealColor = COL_YELLOW;

    // Active chest view (safe for both host & client)
    var activeChest = {
      treasure: chests[0].treasure,
      riskPct: chests[0].riskPct,
      risk: chests[0].risk,
      penalty: chests[0].penalty,
      isCursed: chests[0].isCursed
    };

    // Visual animation state
    var animTime = 0;
    var gavelAnim = 0; // 0..1 swing animation
    var chestShake = 0;
    var flashAlpha = 0;
    var flashColor = COL_YELLOW;
    var pressedBtn = null; // 'bid5' | 'bid15' | 'fold' | null
    var pressTimer = 0;
    var syncTimer = 0;
    var lastSyncSeq = 0;
    var syncSeq = 0;
    var prevTickSec = -1;

    // Ambient dock particles (stars, mist wisps, floating sparkles)
    var stars = [];
    for (var s = 0; s < 22; s++) {
      stars.push({
        x: 18 + Math.floor(rng() * 324),
        y: 80 + Math.floor(rng() * 78),
        phase: rng() * Math.PI * 2,
        big: rng() < 0.28
      });
    }
    var mistParticles = [];
    for (var m = 0; m < 12; m++) {
      mistParticles.push({
        x: 148 + rng() * 64,
        y: 190 + rng() * 44,
        vy: 14 + rng() * 18,
        vx: (rng() - 0.5) * 14,
        life: rng(),
        size: rng() < 0.5 ? 3 : 4
      });
    }

    function getPlayer(pid) {
      return playerMap[pid] || null;
    }

    function getPlayerColor(pid) {
      var p = getPlayer(pid);
      if (p && p.color) return p.color;
      for (var idx = 0; idx < players.length; idx++) {
        if (players[idx].id === pid) return FALLBACK_COLORS[idx % 4];
      }
      return COL_YELLOW;
    }

    function getPlayerCardCenter(pid) {
      for (var idx = 0; idx < players.length; idx++) {
        if (players[idx].id === pid) {
          return { x: 10 + idx * 86 + SCORE_W / 2, y: SCORE_Y + 42 };
        }
      }
      return { x: 180, y: 550 };
    }

    function getScore(pid) {
      return scores[pid] != null ? scores[pid] : 0;
    }

    function setPlayerScore(pid, val) {
      var clamped = Math.max(0, Math.round(val));
      scores[pid] = clamped;
      if (typeof api.setScore === 'function') {
        api.setScore(pid, clamped);
      }
    }

    function countActivePlayers() {
      var count = 0;
      for (var idx = 0; idx < players.length; idx++) {
        if (!folded[players[idx].id]) count++;
      }
      return count;
    }

    function broadcastState(forceSeq) {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      if (forceSeq) syncSeq++;
      var payload = {
        seq: syncSeq,
        roundIndex: roundIndex,
        phase: phase,
        roundTimer: Number(roundTimer.toFixed(2)),
        currentBid: currentBid,
        leaderId: leaderId,
        treasure: activeChest.treasure,
        riskPct: activeChest.riskPct,
        lastLog: lastLog,
        lastLogColor: lastLogColor,
        scores: {},
        folded: {},
        roundDeltas: {},
        revealOpen: phase === 'REVEAL' || phase === 'DONE',
        revealedCursed: (phase === 'REVEAL' || phase === 'DONE') ? revealedCursed : false,
        revealedPenalty: (phase === 'REVEAL' || phase === 'DONE') ? revealedPenalty : 0,
        revealHeadline: revealHeadline,
        revealSubline: revealSubline,
        revealColor: revealColor
      };
      for (var idx = 0; idx < players.length; idx++) {
        var pid = players[idx].id;
        payload.scores[pid] = getScore(pid);
        payload.folded[pid] = !!folded[pid];
        payload.roundDeltas[pid] = roundDeltas[pid];
      }
      api.broadcastPublic(payload);
    }

    function setupRound(idx) {
      roundIndex = idx;
      if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundIndex + 1, TOTAL_ROUNDS);
      phase = 'BIDDING';
      roundTimer = BID_DURATION;
      roundExtensions = 0;
      currentBid = 0;
      leaderId = null;
      prevTickSec = -1;
      revealedCursed = false;
      revealedPenalty = 0;
      revealHeadline = '';
      revealSubline = '';
      revealColor = COL_YELLOW;

      var src = chests[idx] || chests[0];
      activeChest = {
        treasure: src.treasure,
        riskPct: src.riskPct,
        risk: src.risk,
        penalty: src.penalty,
        isCursed: src.isCursed
      };

      lastLog = 'TUR ' + (idx + 1) + ': +' + activeChest.treasure + ' ALTIN | RİSK %' + activeChest.riskPct;
      lastLogColor = activeChest.riskPct >= 50 ? COL_ORANGE : COL_CYAN;

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        folded[p.id] = false;
        roundDeltas[p.id] = null;
        // Stagger initial bot thinking time so human gets a fair look
        var diff = p.difficulty || 'normal';
        var baseDelay = diff === 'easy' ? randRange(rng, 0.45, 1.05)
          : (diff === 'hard' ? randRange(rng, 0.55, 1.15) : randRange(rng, 0.65, 1.35));
        botTimers[p.id] = baseDelay;
        botIntents[p.id] = {
          noise: randRange(rng, -5, 5),
          aggro: rng()
        };
      }

      if (started && api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
      broadcastState(true);
    }

    function canPlayerBid(pid, addAmount) {
      if (!started || ended || phase !== 'BIDDING') return false;
      if (folded[pid]) return false;
      if (leaderId === pid) return false;
      var nextBid = currentBid + addAmount;
      return getScore(pid) >= nextBid;
    }

    function canPlayerFold(pid) {
      if (!started || ended || phase !== 'BIDDING') return false;
      if (folded[pid]) return false;
      if (leaderId === pid) return false;
      return true;
    }

    function beginOpening() {
      if (phase !== 'BIDDING') return;
      phase = 'OPENING';
      roundTimer = OPENING_DURATION;
      gavelAnim = 1.0;
      chestShake = 1.0;
      if (leaderId) {
        var lp = getPlayer(leaderId);
        var lname = lp ? lp.name.slice(0, 7).toUpperCase() : 'OYUNCU';
        lastLog = 'SATILDI! ' + lname + ' (' + currentBid + ' ALTIN)';
        lastLogColor = COL_YELLOW;
      } else {
        lastLog = 'SATILMADI! SANDIK KONTROL EDİLİYOR...';
        lastLogColor = COL_MUTED;
      }
      if (api.sfx && typeof api.sfx.tap === 'function') {
        api.sfx.tap();
      }
      broadcastState(true);
    }

    function resolveChest() {
      phase = 'REVEAL';
      roundTimer = REVEAL_DURATION;
      revealedCursed = !!activeChest.isCursed;
      revealedPenalty = activeChest.penalty;

      var i, p, pid, delta;
      for (i = 0; i < players.length; i++) {
        roundDeltas[players[i].id] = 0;
      }

      var cautionCount = 0;

      if (leaderId) {
        var winner = getPlayer(leaderId);
        var wname = winner ? winner.name.slice(0, 7).toUpperCase() : 'OYUNCU';
        var wCard = getPlayerCardCenter(leaderId);

        if (!revealedCursed) {
          // Clean chest: (Treasure - Bid) + 10 bonus
          delta = (activeChest.treasure - currentBid) + CLEAN_WIN_BONUS;
          roundDeltas[leaderId] = delta;
          setPlayerScore(leaderId, getScore(leaderId) + delta);
          playerCardFlash[leaderId] = 1.0;

          revealHeadline = 'TEMİZ HAZİNE! +' + activeChest.treasure;
          revealSubline = wname + ': ' + (delta >= 0 ? '+' : '') + delta + ' (KÂR +10 BONUS)';
          revealColor = COL_GREEN;
          lastLog = wname + ' SANDIĞI AÇTI: ' + (delta >= 0 ? '+' : '') + delta + ' ALTIN!';
          lastLogColor = COL_GREEN;
          flashColor = COL_GREEN;
          flashAlpha = 0.28;

          if (api.burst) {
            api.burst(180, 206, COL_YELLOW, 22);
            api.burst(180, 206, COL_GREEN, 14);
          }
          if (api.popup) {
            api.popup(180, 174, (delta >= 0 ? '+' : '') + delta + ' ALTIN', COL_GREEN);
            api.popup(wCard.x, wCard.y - 12, (delta >= 0 ? '+' : '') + delta, COL_YELLOW);
          }
          if (api.sfx) {
            if (winner && winner.isLocal && typeof api.sfx.win === 'function') {
              api.sfx.win();
            } else if (typeof api.sfx.good === 'function') {
              api.sfx.good();
            }
          }
        } else {
          // Cursed chest: bid burns AND curse penalty deducts points!
          delta = -(currentBid + revealedPenalty);
          var prevScore = getScore(leaderId);
          var nextScore = Math.max(0, prevScore + delta);
          var actualDelta = nextScore - prevScore;
          roundDeltas[leaderId] = actualDelta;
          setPlayerScore(leaderId, nextScore);
          playerCardFlash[leaderId] = 1.0;

          // Folded players earn +4 caution bonus
          for (i = 0; i < players.length; i++) {
            p = players[i];
            pid = p.id;
            if (folded[pid]) {
              roundDeltas[pid] = FOLD_CAUTION_BONUS;
              setPlayerScore(pid, getScore(pid) + FOLD_CAUTION_BONUS);
              playerCardFlash[pid] = 0.85;
              cautionCount++;
              var cPos = getPlayerCardCenter(pid);
              if (api.popup) {
                api.popup(cPos.x, cPos.y - 12, '+4 TEMKİN', COL_CYAN);
              }
            }
          }

          revealHeadline = 'ÇÜRÜK LANET! -' + revealedPenalty + ' CEZA';
          revealSubline = wname + ' ' + actualDelta + (cautionCount > 0 ? ' | ÇEKİLEN +4' : ' ALTIN YANDI!');
          revealColor = COL_RED;
          lastLog = wname + ' LANETLENDİ! (' + actualDelta + ')';
          lastLogColor = COL_RED;
          flashColor = COL_RED;
          flashAlpha = 0.36;

          if (api.shake) api.shake(10);
          if (api.burst) {
            api.burst(180, 206, COL_PURPLE, 22);
            api.burst(180, 206, COL_RED, 16);
          }
          if (api.popup) {
            api.popup(180, 172, 'LANET! ' + actualDelta, COL_RED);
            api.popup(wCard.x, wCard.y - 12, String(actualDelta), COL_RED);
          }
          if (api.sfx && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        }
      } else {
        // Nobody bid (all folded or timer ran out with 0 bids)
        if (revealedCursed) {
          for (i = 0; i < players.length; i++) {
            p = players[i];
            pid = p.id;
            if (folded[pid]) {
              roundDeltas[pid] = FOLD_CAUTION_BONUS;
              setPlayerScore(pid, getScore(pid) + FOLD_CAUTION_BONUS);
              playerCardFlash[pid] = 0.85;
              cautionCount++;
              var fpPos = getPlayerCardCenter(pid);
              if (api.popup) {
                api.popup(fpPos.x, fpPos.y - 12, '+4 TEMKİN', COL_CYAN);
              }
            }
          }
          revealHeadline = 'LANETLİYMİŞ! (-' + revealedPenalty + ')';
          revealSubline = cautionCount > 0 ? 'ÇEKİLENLERE +4 TEMKİN BONUSU!' : 'KİMSE TEKLİF VERMEDİ';
          revealColor = COL_PURPLE;
          lastLog = 'AKILLI KAÇIŞ! ÇEKİLENLER +4 ALDI';
          lastLogColor = COL_CYAN;
          flashColor = COL_PURPLE;
          flashAlpha = 0.22;
          if (api.burst) api.burst(180, 206, COL_PURPLE, 16);
          if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
        } else {
          revealHeadline = 'TEMİZMİŞ! (+' + activeChest.treasure + ')';
          revealSubline = 'KİMSE ALMADI — KAÇAN FIRSAT!';
          revealColor = COL_YELLOW;
          lastLog = 'SANDIK TEMİZDİ AMA KİMSE TEKLİF VERMEDİ!';
          lastLogColor = COL_YELLOW;
          if (api.burst) api.burst(180, 206, COL_YELLOW, 12);
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        }
      }

      broadcastState(true);
    }

    function checkEarlyRoundEnd() {
      if (phase !== 'BIDDING') return;
      var activeCount = countActivePlayers();
      if (activeCount === 0) {
        beginOpening();
        return;
      }
      if (activeCount === 1 && leaderId !== null && !folded[leaderId]) {
        beginOpening();
        return;
      }
      // Check if leader exists and NO other active player can afford even +5
      if (leaderId !== null) {
        var anyChallenger = false;
        for (var i = 0; i < players.length; i++) {
          var pid = players[i].id;
          if (pid === leaderId || folded[pid]) continue;
          if (getScore(pid) >= currentBid + 5) {
            anyChallenger = true;
            break;
          }
        }
        if (!anyChallenger && roundTimer > 1.2) {
          roundTimer = 1.2;
        }
      }
    }

    function applyAction(pid, action) {
      if (!isHost || !started || ended || phase !== 'BIDDING') return;
      if (!action || !playerMap[pid]) return;

      var p = playerMap[pid];
      var pname = p.name.slice(0, 7).toUpperCase();

      if (action.type === 'BID') {
        var amt = action.amount === 15 ? 15 : 5;
        if (!canPlayerBid(pid, amt)) return;
        currentBid += amt;
        leaderId = pid;
        gavelAnim = 0.85;
        playerCardFlash[pid] = 0.7;

        // Anti-snipe bump (capped by MAX_EXTENSIONS_PER_ROUND)
        if (roundTimer < MIN_EXTENSION_LEFT && roundExtensions < MAX_EXTENSIONS_PER_ROUND) {
          roundTimer = Math.min(BID_DURATION, roundTimer + EXTENSION_STEP);
          roundExtensions++;
        }

        lastLog = pname + ' +' + amt + ' ARTIRDI -> ' + currentBid + ' ALTIN';
        lastLogColor = amt === 15 ? COL_ORANGE : COL_GREEN;

        if (api.burst) {
          api.burst(180, 268, amt === 15 ? COL_ORANGE : COL_YELLOW, amt === 15 ? 12 : 7);
        }
        if (api.popup) {
          api.popup(180, 250, '+' + amt + ' -> ' + currentBid, amt === 15 ? COL_ORANGE : COL_YELLOW);
        }
        if (api.sfx) {
          if (amt === 15 && typeof api.sfx.combo === 'function') {
            api.sfx.combo(2);
          } else if (typeof api.sfx.tap === 'function') {
            api.sfx.tap();
          }
        }

        // Nudge bots to react naturally to the new bid
        for (var i = 0; i < players.length; i++) {
          var bp = players[i];
          if (bp.isBot && !folded[bp.id] && bp.id !== pid) {
            var react = bp.difficulty === 'easy' ? randRange(rng, 0.45, 0.95)
              : (bp.difficulty === 'hard' ? randRange(rng, 0.50, 1.05) : randRange(rng, 0.60, 1.25));
            botTimers[bp.id] = Math.min(botTimers[bp.id] || 1.2, react);
          }
        }

        checkEarlyRoundEnd();
        broadcastState(true);
      } else if (action.type === 'FOLD') {
        if (!canPlayerFold(pid)) return;
        folded[pid] = true;
        playerCardFlash[pid] = 0.55;
        lastLog = pname + ' ÇEKİLDİ (GÜVENLİ)';
        lastLogColor = COL_MUTED;

        var cPos = getPlayerCardCenter(pid);
        if (api.popup) {
          api.popup(cPos.x, cPos.y - 10, 'ÇEKİLDİ', COL_MUTED);
        }
        if (api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }

        checkEarlyRoundEnd();
        broadcastState(true);
      }
    }

    function updateBots(dt) {
      if (!isHost || phase !== 'BIDDING') return;

      // Determine leader score to measure comeback risk tolerance
      var topScore = 0;
      for (var s = 0; s < players.length; s++) {
        var sc = getScore(players[s].id);
        if (sc > topScore) topScore = sc;
      }

      // Exact EV formula from specification: EV = (1 - risk) * hazine - risk * ceza
      var risk = activeChest.risk;
      var treasure = activeChest.treasure;
      var penalty = activeChest.penalty;
      var trueEV = (1 - risk) * treasure - risk * penalty;

      for (var i = 0; i < players.length; i++) {
        var bot = players[i];
        if (!bot.isBot) continue;
        var bidId = bot.id;
        if (folded[bidId] || leaderId === bidId) continue;

        botTimers[bidId] -= dt;
        if (botTimers[bidId] > 0) continue;

        var myGold = getScore(bidId);
        var behind = Math.max(0, topScore - myGold);
        var behindBoost = behind > 0 ? Math.min(10, behind * 0.22) : 0;
        var diff = bot.difficulty || 'normal';
        var intent = botIntents[bidId] || { noise: 0, aggro: 0.5 };

        var next5 = currentBid + 5;
        var next15 = currentBid + 15;

        // If bot cannot even afford +5, fold cleanly
        if (myGold < next5) {
          applyAction(bidId, { type: 'FOLD' });
          continue;
        }

        if (diff === 'hard') {
          // Hard bot: immediately folds on high risk; only bids when nextBid < EV * 0.85 (+ small comeback allowance if behind)
          var highRiskCutoff = 0.50 + (behind >= 22 ? 0.06 : 0);
          var maxBidHard = trueEV * 0.85 + (behind >= 15 ? behindBoost * 0.35 : 0);

          if (risk >= highRiskCutoff || trueEV <= 4) {
            applyAction(bidId, { type: 'FOLD' });
            continue;
          }
          if (next15 < trueEV * 0.60 && myGold >= next15 && rng() < 0.32) {
            applyAction(bidId, { type: 'BID', amount: 15 });
          } else if (next5 < maxBidHard && myGold >= next5) {
            applyAction(bidId, { type: 'BID', amount: 5 });
          } else {
            applyAction(bidId, { type: 'FOLD' });
          }
        } else if (diff === 'easy') {
          // Easy bot: hasty bidder, underestimates curse risk and sometimes falls into curses
          var naiveEV = (1 - risk * 0.62) * treasure - risk * 0.52 * penalty;
          var maxBidEasy = naiveEV * 1.05 + 6 + intent.noise + behindBoost * 0.65;

          if (risk >= 0.64 && behind < 10 && rng() < 0.35) {
            applyAction(bidId, { type: 'FOLD' });
            continue;
          }
          if (next15 <= maxBidEasy - 4 && myGold >= next15 && (treasure >= 45 || intent.aggro > 0.55) && rng() < 0.45) {
            applyAction(bidId, { type: 'BID', amount: 15 });
          } else if (next5 <= maxBidEasy && myGold >= next5) {
            applyAction(bidId, { type: 'BID', amount: 5 });
          } else if (rng() < 0.65) {
            applyAction(bidId, { type: 'FOLD' });
          }
        } else {
          // Normal bot: uses EV with moderate noise & comeback risk tolerance
          var normalRiskCutoff = 0.58 + (behind >= 18 ? 0.06 : 0);
          var maxBidNormal = trueEV * 0.96 + 3 + intent.noise * 0.6 + behindBoost * 0.5;

          if (risk >= normalRiskCutoff && behind < 25) {
            applyAction(bidId, { type: 'FOLD' });
            continue;
          }
          if (next15 < maxBidNormal - 6 && myGold >= next15 && rng() < 0.25) {
            applyAction(bidId, { type: 'BID', amount: 15 });
          } else if (next5 <= maxBidNormal && myGold >= next5) {
            applyAction(bidId, { type: 'BID', amount: 5 });
          } else {
            applyAction(bidId, { type: 'FOLD' });
          }
        }

        // Schedule next check in case bot stayed active
        botTimers[bidId] = diff === 'easy' ? randRange(rng, 0.55, 1.15)
          : (diff === 'hard' ? randRange(rng, 0.65, 1.20) : randRange(rng, 0.70, 1.35));
      }
    }

    function sendOrApplyLocal(action) {
      if (!started || ended || phase !== 'BIDDING') return;
      if (action.type === 'BID' && !canPlayerBid(localId, action.amount)) {
        if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        return;
      }
      if (action.type === 'FOLD' && !canPlayerFold(localId)) {
        if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        return;
      }

      if (isHost) {
        applyAction(localId, action);
      } else if (typeof api.sendAction === 'function') {
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
        api.sendAction(action);
      }
    }

    function triggerButton(btnKey) {
      pressedBtn = btnKey;
      pressTimer = 0.14;
      if (btnKey === 'bid5') {
        sendOrApplyLocal({ type: 'BID', amount: 5 });
      } else if (btnKey === 'bid15') {
        sendOrApplyLocal({ type: 'BID', amount: 15 });
      } else if (btnKey === 'fold') {
        sendOrApplyLocal({ type: 'FOLD' });
      }
    }

    // Lifecycle methods
    function start() {
      started = true;
      ended = false;
      for (var i = 0; i < players.length; i++) {
        setPlayerScore(players[i].id, START_GOLD);
      }
      if (isHost) {
        setupRound(0);
      } else {
        phase = 'BIDDING';
        roundTimer = BID_DURATION;
      }
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.1, Math.max(0, dt || 0));
      animTime += safeDt;

      if (gavelAnim > 0) gavelAnim = Math.max(0, gavelAnim - safeDt * 3.2);
      if (chestShake > 0) chestShake = Math.max(0, chestShake - safeDt * 2.0);
      if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - safeDt * 1.4);
      if (pressTimer > 0) {
        pressTimer -= safeDt;
        if (pressTimer <= 0) pressedBtn = null;
      }

      for (var f = 0; f < players.length; f++) {
        var pid = players[f].id;
        if (playerCardFlash[pid] > 0) {
          playerCardFlash[pid] = Math.max(0, playerCardFlash[pid] - safeDt * 1.8);
        }
      }

      // Update ambient mist particles above chest
      for (var m = 0; m < mistParticles.length; m++) {
        var mp = mistParticles[m];
        mp.y -= mp.vy * safeDt;
        mp.x += mp.vx * safeDt;
        mp.life -= safeDt * 0.65;
        if (mp.life <= 0) {
          mp.x = 148 + rng() * 64;
          mp.y = 222 + rng() * 14;
          mp.vy = 14 + rng() * 20;
          mp.vx = (rng() - 0.5) * 16;
          mp.life = 0.7 + rng() * 0.5;
        }
      }

      if (!started || ended) return;

      if (isHost) {
        // Emergency finalize if global 50s clock is about to hit 0
        if (typeof timeLeft === 'number' && timeLeft <= 0.12 && phase !== 'DONE') {
          if (phase === 'BIDDING' || phase === 'OPENING') {
            resolveChest();
          }
          phase = 'DONE';
          ended = true;
          broadcastState(true);
          if (typeof api.finish === 'function') api.finish();
          return;
        }

        roundTimer -= safeDt;

        if (phase === 'BIDDING') {
          var wholeSec = Math.ceil(roundTimer);
          if (wholeSec <= 3 && wholeSec >= 1 && wholeSec !== prevTickSec) {
            prevTickSec = wholeSec;
            if (api.sfx && typeof api.sfx.tick === 'function') api.sfx.tick();
          }
          updateBots(safeDt);
          if (roundTimer <= 0) {
            roundTimer = 0;
            beginOpening();
          }
        } else if (phase === 'OPENING') {
          chestShake = 1.0;
          if (roundTimer <= 0) {
            resolveChest();
          }
        } else if (phase === 'REVEAL') {
          if (roundTimer <= 0) {
            if (roundIndex + 1 < TOTAL_ROUNDS) {
              setupRound(roundIndex + 1);
            } else {
              phase = 'DONE';
              ended = true;
              broadcastState(true);
              if (typeof api.finish === 'function') api.finish();
            }
          }
        }

        // Periodic light timer sync for online clients
        syncTimer += safeDt;
        if (syncTimer >= 0.22) {
          syncTimer = 0;
          broadcastState(false);
        }
      } else {
        // Client smooth timer interpolation
        if (phase === 'BIDDING' || phase === 'OPENING' || phase === 'REVEAL') {
          roundTimer = Math.max(0, roundTimer - safeDt);
          if (phase === 'OPENING') chestShake = 1.0;
        }
      }
    }

    // Input handlers
    function onPointerDown(x, y, playerId) {
      if (playerId && playerId !== localId) return;
      if (!started || ended || phase !== 'BIDDING') return;
      if (hitTest(x, y, BTN_BID5)) {
        triggerButton('bid5');
      } else if (hitTest(x, y, BTN_BID15)) {
        triggerButton('bid15');
      } else if (hitTest(x, y, BTN_FOLD)) {
        triggerButton('fold');
      }
    }

    function onPointerMove(x, y, playerId) {
      void x;
      void y;
      void playerId;
    }

    function onPointerUp(x, y, playerId) {
      void x;
      void y;
      void playerId;
    }

    function onKeyDown(key) {
      if (!started || ended || phase !== 'BIDDING') return;
      var k = String(key || '').toLowerCase();
      if (k === '1' || k === 'a' || k === 'arrowleft') {
        triggerButton('bid5');
      } else if (k === '2' || k === 'w' || k === 'arrowup') {
        triggerButton('bid15');
      } else if (k === '3' || k === 'd' || k === 'arrowright' || k === ' ' || k === 'escape') {
        triggerButton('fold');
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost) return;
      applyAction(playerId, action);
    }

    function onPrivateData(payload) {
      void payload;
    }

    function onPublicData(payload) {
      if (isHost || !payload) return;
      var prevPhase = phase;
      var prevBid = currentBid;

      if (typeof payload.seq === 'number' && payload.seq < lastSyncSeq) return;
      if (typeof payload.seq === 'number') lastSyncSeq = payload.seq;

      if (typeof payload.roundIndex === 'number') {
        roundIndex = payload.roundIndex;
        if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundIndex + 1, TOTAL_ROUNDS);
      }
      if (payload.phase) phase = payload.phase;
      if (typeof payload.roundTimer === 'number') roundTimer = payload.roundTimer;
      if (typeof payload.currentBid === 'number') currentBid = payload.currentBid;
      leaderId = payload.leaderId || null;

      if (typeof payload.treasure === 'number') activeChest.treasure = payload.treasure;
      if (typeof payload.riskPct === 'number') {
        activeChest.riskPct = payload.riskPct;
        activeChest.risk = payload.riskPct / 100;
      }
      if (payload.lastLog) lastLog = payload.lastLog;
      if (payload.lastLogColor) lastLogColor = payload.lastLogColor;

      if (payload.scores) {
        for (var i = 0; i < players.length; i++) {
          var pid = players[i].id;
          if (typeof payload.scores[pid] === 'number') {
            setPlayerScore(pid, payload.scores[pid]);
          }
        }
      }
      if (payload.folded) {
        for (var j = 0; j < players.length; j++) {
          var fpid = players[j].id;
          folded[fpid] = !!payload.folded[fpid];
        }
      }
      if (payload.roundDeltas) {
        for (var k = 0; k < players.length; k++) {
          var dpid = players[k].id;
          roundDeltas[dpid] = payload.roundDeltas[dpid];
        }
      }

      if (payload.revealOpen) {
        revealedCursed = !!payload.revealedCursed;
        revealedPenalty = payload.revealedPenalty || 0;
        revealHeadline = payload.revealHeadline || '';
        revealSubline = payload.revealSubline || '';
        revealColor = payload.revealColor || COL_YELLOW;
      } else {
        revealedCursed = false;
        revealedPenalty = 0;
      }

      // Trigger client-side visual & audio feedback on transitions
      if (currentBid > prevBid && phase === 'BIDDING') {
        gavelAnim = 0.85;
        if (leaderId) playerCardFlash[leaderId] = 0.7;
        if (api.burst) api.burst(180, 268, COL_YELLOW, 9);
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      }
      if (prevPhase !== 'OPENING' && phase === 'OPENING') {
        gavelAnim = 1.0;
        chestShake = 1.0;
        if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      }
      if (prevPhase !== 'REVEAL' && phase === 'REVEAL') {
        if (revealedCursed) {
          flashColor = COL_RED;
          flashAlpha = 0.34;
          if (api.shake) api.shake(10);
          if (api.burst) {
            api.burst(180, 206, COL_PURPLE, 20);
            api.burst(180, 206, COL_RED, 14);
          }
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        } else {
          flashColor = COL_GREEN;
          flashAlpha = 0.25;
          if (api.burst) {
            api.burst(180, 206, COL_YELLOW, 20);
            api.burst(180, 206, COL_GREEN, 12);
          }
          if (api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
        }
      }
    }

    function destroy() {
      destroyed = true;
      ended = true;
    }

    // ==================== RENDER HELPERS ====================

    function renderTopBanner(ctx) {
      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, COL_CARD, COL_ORANGE, COL_SHADOW);

      // Left round badge
      drawBox(ctx, TOP_X + 8, TOP_Y + 8, 96, 42, COL_PANEL, '#3B4270', null);
      drawText(ctx, 'TUR ' + (roundIndex + 1) + '/' + TOTAL_ROUNDS, TOP_X + 56, TOP_Y + 23, 12, COL_YELLOW, 'center', COL_SHADOW);

      var phaseLabel = 'MÜZAYEDE';
      var phaseCol = COL_CYAN;
      if (phase === 'OPENING') {
        phaseLabel = 'AÇILIYOR!';
        phaseCol = COL_ORANGE;
      } else if (phase === 'REVEAL' || phase === 'DONE') {
        phaseLabel = revealedCursed ? 'LANETLİ!' : 'TEMİZ!';
        phaseCol = revealedCursed ? COL_RED : COL_GREEN;
      }
      drawText(ctx, phaseLabel, TOP_X + 56, TOP_Y + 40, 9.5, phaseCol, 'center', COL_SHADOW);

      // Right timer bar + status prompt
      var barX = TOP_X + 114;
      var barY = TOP_Y + 12;
      var barW = 166;
      var barH = 16;
      var maxDur = phase === 'BIDDING' ? BID_DURATION : (phase === 'OPENING' ? OPENING_DURATION : REVEAL_DURATION);
      var ratio = clamp(roundTimer / Math.max(0.1, maxDur), 0, 1);

      ctx.fillStyle = COL_BG;
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = '#333A63';
      ctx.lineWidth = 2;
      ctx.strokeRect(barX + 1, barY + 1, barW - 2, barH - 2);

      var fillCol = phase === 'BIDDING'
        ? (ratio > 0.35 ? COL_CYAN : (ratio > 0.18 ? COL_ORANGE : COL_RED))
        : (phase === 'OPENING' ? COL_ORANGE : (revealedCursed ? COL_RED : COL_GREEN));
      var fillW = Math.max(0, Math.round((barW - 4) * ratio));
      ctx.fillStyle = fillCol;
      ctx.fillRect(barX + 2, barY + 2, fillW, barH - 4);
      // Crisp top highlight strip on progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(barX + 2, barY + 2, fillW, 3);

      drawText(ctx, roundTimer.toFixed(1) + 's', TOP_X + 310, TOP_Y + 20, 12, fillCol, 'center', COL_SHADOW);

      // Sub-instruction line for local player
      var hint = 'ARTIR YA DA RİSKTEN ÇEKİL!';
      var hintCol = COL_TEXT;
      if (phase === 'OPENING') {
        hint = 'SANDIK KİLİDİ KIRILIYOR...';
        hintCol = COL_YELLOW;
      } else if (phase === 'REVEAL' || phase === 'DONE') {
        hint = roundIndex + 1 < TOTAL_ROUNDS ? 'SONRAKİ SANDIK İSKELEDE...' : 'MÜZAYEDE TAMAMLANDI!';
        hintCol = COL_CYAN;
      } else if (folded[localId]) {
        hint = 'GÜVENLİ ÇEKİLDİN (LANETTE +4)';
        hintCol = COL_CYAN;
      } else if (leaderId === localId) {
        hint = 'EN YÜKSEK TEKLİF SENDE!';
        hintCol = COL_GREEN;
      }
      drawText(ctx, hint, TOP_X + 220, TOP_Y + 46, 9.5, hintCol, 'center', COL_SHADOW);
    }

    function renderDockScene(ctx) {
      drawBox(ctx, STAGE_X, STAGE_Y, STAGE_W, STAGE_H, COL_PANEL, '#3B4270', COL_SHADOW);

      var ix = STAGE_X + 2;
      var iy = STAGE_Y + 2;
      var iw = STAGE_W - 4;

      // 1. Midnight Harbor Sky (y: 76..182)
      ctx.fillStyle = '#0D1024';
      ctx.fillRect(ix, iy, iw, 106);
      ctx.fillStyle = '#131836';
      ctx.fillRect(ix, iy + 54, iw, 52);

      // Twinkling pixel stars
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        var tw = 0.45 + 0.55 * Math.sin(animTime * 2.8 + st.phase);
        ctx.fillStyle = tw > 0.72 ? '#FFE600' : '#7E8EC4';
        var sz = st.big && tw > 0.8 ? 3 : 2;
        ctx.fillRect(st.x, st.y, sz, sz);
      }

      // Distant pier silhouette & lighthouse beacon
      ctx.fillStyle = '#0B0E20';
      ctx.fillRect(ix + 10, iy + 84, 58, 22);
      ctx.fillRect(ix + 22, iy + 68, 12, 18);
      ctx.fillRect(ix + 272, iy + 86, 52, 20);
      var beaconGlow = 0.5 + 0.5 * Math.sin(animTime * 4.0);
      ctx.fillStyle = beaconGlow > 0.5 ? '#FFE600' : '#FF9933';
      ctx.fillRect(ix + 26, iy + 70, 4, 4);

      // 2. Harbor Water with animated pixel waves (y: 182..230)
      ctx.fillStyle = '#0B203B';
      ctx.fillRect(ix, STAGE_Y + 108, iw, 48);
      ctx.fillStyle = '#102D52';
      ctx.fillRect(ix, STAGE_Y + 114, iw, 14);
      ctx.fillStyle = '#0D2647';
      ctx.fillRect(ix, STAGE_Y + 132, iw, 16);

      // Animated pixel wave glints
      var waveShift = Math.floor(animTime * 22) % 32;
      ctx.fillStyle = '#00F0FF';
      for (var wx = ix + 6; wx < ix + iw - 14; wx += 32) {
        var gx = ix + ((wx - ix + waveShift) % (iw - 14));
        ctx.fillRect(gx, STAGE_Y + 116, 10, 2);
        var gx2 = ix + ((wx - ix + 16 + (32 - waveShift)) % (iw - 14));
        ctx.fillRect(gx2, STAGE_Y + 134, 8, 2);
      }

      // 3. Wooden Dock / Pier Deck (y: 230..354)
      ctx.fillStyle = '#3B2212';
      ctx.fillRect(ix, STAGE_Y + 156, iw, 122);

      // Pier planks with crisp horizontal seams
      for (var py = 0; py < 5; py++) {
        var plankY = STAGE_Y + 158 + py * 14;
        ctx.fillStyle = py % 2 === 0 ? '#5C351B' : '#4E2C15';
        ctx.fillRect(ix, plankY, iw, 12);
        ctx.fillStyle = '#2B170B';
        ctx.fillRect(ix, plankY + 12, iw, 2);
        // Plank nails
        ctx.fillStyle = '#241309';
        ctx.fillRect(ix + 16, plankY + 4, 3, 3);
        ctx.fillRect(ix + iw - 20, plankY + 4, 3, 3);
      }

      // Left and right wooden dock posts with warm flickering lanterns
      var postPositions = [ix + 10, ix + iw - 24];
      for (var pp = 0; pp < postPositions.length; pp++) {
        var px = postPositions[pp];
        ctx.fillStyle = '#2B170B';
        ctx.fillRect(px - 1, STAGE_Y + 126, 16, 78);
        ctx.fillStyle = '#6E3F1E';
        ctx.fillRect(px + 1, STAGE_Y + 128, 12, 74);
        ctx.fillStyle = '#8F562C';
        ctx.fillRect(px + 2, STAGE_Y + 128, 3, 74);
        // Rope coil on post
        ctx.fillStyle = '#D9A760';
        ctx.fillRect(px, STAGE_Y + 146, 14, 4);
        ctx.fillRect(px, STAGE_Y + 152, 14, 4);
        // Hanging lantern
        var lx = pp === 0 ? px + 14 : px - 10;
        var ly = STAGE_Y + 132;
        var lPulse = 0.65 + 0.35 * Math.sin(animTime * 6.5 + pp * 2.1);
        ctx.fillStyle = '#1B1E38';
        ctx.fillRect(lx, ly, 10, 14);
        ctx.fillStyle = lPulse > 0.75 ? '#FFE600' : '#FF9933';
        ctx.fillRect(lx + 2, ly + 3, 6, 8);
        ctx.fillStyle = 'rgba(255, 180, 50, ' + (0.14 * lPulse).toFixed(2) + ')';
        ctx.fillRect(lx - 6, ly - 4, 22, 22);
      }

      // Dark bottom apron inside stage for bid strip & ticker
      ctx.fillStyle = '#14172B';
      ctx.fillRect(ix, STAGE_Y + 186, iw, 92);
      ctx.fillStyle = '#FF9933';
      ctx.fillRect(ix, STAGE_Y + 186, iw, 2);

      // 4. Top Info Badges inside stage (Open Treasure & Hidden Curse Risk Bar)
      // Left: Open Treasure Badge
      drawBox(ctx, 20, 82, 148, 44, 'rgba(18, 19, 36, 0.94)', COL_YELLOW, COL_SHADOW);
      drawText(ctx, 'AÇIK HAZİNE', 94, 95, 9, COL_MUTED, 'center', COL_SHADOW);
      drawSprite(ctx, SPRITE_COIN, 36, 105, 2);
      drawText(ctx, '+' + activeChest.treasure + ' ALTIN', 102, 113, 13, COL_YELLOW, 'center', COL_SHADOW);

      // Right: Curse Risk Indicator Badge
      var riskCol = activeChest.riskPct >= 55 ? COL_RED : (activeChest.riskPct >= 35 ? COL_ORANGE : COL_GREEN);
      drawBox(ctx, 192, 82, 148, 44, 'rgba(18, 19, 36, 0.94)', riskCol, COL_SHADOW);
      drawSprite(ctx, SPRITE_SKULL, 200, 88, 1.5);
      drawText(ctx, 'LANET RİSKİ %' + activeChest.riskPct, 276, 95, 9.5, riskCol, 'center', COL_SHADOW);

      // Segmented pixel skull risk bar (10 segments)
      var segX = 202;
      var segY = 107;
      var litSegs = Math.round(activeChest.riskPct / 10);
      for (var sg = 0; sg < 10; sg++) {
        var isLit = sg < litSegs;
        ctx.fillStyle = isLit ? (sg >= 5 ? COL_RED : (sg >= 3 ? COL_ORANGE : COL_YELLOW)) : '#24294A';
        ctx.fillRect(segX + sg * 13, segY, 10, 10);
        if (isLit) {
          ctx.fillStyle = 'rgba(255,255,255,0.3)';
          ctx.fillRect(segX + sg * 13, segY, 10, 2);
        }
      }

      // Penalty Mystery Pill (y: 132..152)
      var penText = 'GİZLİ LANET CEZASI: -30..-50';
      var penCol = '#D4A8FF';
      var penBorder = '#593A8A';
      if (phase === 'REVEAL' || phase === 'DONE') {
        if (revealedCursed) {
          penText = 'ÇÜRÜK SANDIK! CEZA: -' + revealedPenalty;
          penCol = COL_RED;
          penBorder = COL_RED;
        } else {
          penText = 'TEMİZ SANDIK! KAZANANA +10 BONUS';
          penCol = COL_GREEN;
          penBorder = COL_GREEN;
        }
      }
      drawBox(ctx, 56, 132, 248, 22, 'rgba(18, 19, 36, 0.9)', penBorder, null);
      drawText(ctx, penText, 180, 143, 9.5, penCol, 'center', COL_SHADOW);

      // 5. Centerpiece Auction Pedestal & 32-bit Pixel Chest
      var shakeX = 0;
      var shakeY = 0;
      if (phase === 'OPENING' || chestShake > 0) {
        var amp = phase === 'OPENING' ? 5 : 3 * chestShake;
        shakeX = Math.round(Math.sin(animTime * 55) * amp);
        shakeY = Math.round(Math.cos(animTime * 48) * amp * 0.6);
      } else if (phase === 'BIDDING' && activeChest.riskPct >= 50) {
        // Subtle eerie jitter on high-risk chests
        if (Math.sin(animTime * 9) > 0.85) {
          shakeX = Math.round(Math.sin(animTime * 45) * 1.5);
        }
      }

      // Chest pedestal shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(130, 238, 100, 10);
      ctx.fillStyle = '#2B170B';
      ctx.fillRect(136, 234, 88, 6);

      // Ambient mist/glow behind chest
      var auraCol = (phase === 'REVEAL' || phase === 'DONE')
        ? (revealedCursed ? 'rgba(179,102,255,0.28)' : 'rgba(255,230,0,0.24)')
        : (activeChest.riskPct >= 50 ? 'rgba(179,102,255,0.20)' : 'rgba(255,153,51,0.16)');
      ctx.fillStyle = auraCol;
      ctx.fillRect(134 + shakeX, 166 + shakeY, 92, 72);

      // Rising curse mist or treasure glints
      for (var mpIdx = 0; mpIdx < mistParticles.length; mpIdx++) {
        var pt = mistParticles[mpIdx];
        var showMist = (phase === 'REVEAL' && revealedCursed) || (phase !== 'REVEAL' && activeChest.riskPct >= 30);
        if (!showMist && mpIdx % 2 === 0) continue;
        ctx.fillStyle = (phase === 'REVEAL' && !revealedCursed)
          ? COL_YELLOW
          : (activeChest.riskPct >= 45 || (phase === 'REVEAL' && revealedCursed) ? COL_PURPLE : '#7CF7FF');
        ctx.globalAlpha = clamp(pt.life, 0, 0.85);
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        ctx.globalAlpha = 1;
      }

      // Draw Chest Sprite (16x14 at scale 5 -> 80x70, centered at x=140, y=168)
      var chestSprite = SPRITE_CHEST_CLOSED;
      if (phase === 'REVEAL' || phase === 'DONE') {
        chestSprite = revealedCursed ? SPRITE_CHEST_CURSED : SPRITE_CHEST_CLEAN;
      }
      var bobY = phase === 'BIDDING' ? Math.round(Math.sin(animTime * 3.5) * 1.5) : 0;
      drawSprite(ctx, chestSprite, 140 + shakeX, 166 + bobY + shakeY, 5);

      // Rising pixel skull or gold coin badge on REVEAL
      if (phase === 'REVEAL' || phase === 'DONE') {
        var floatOff = Math.round(Math.sin(animTime * 6) * 3);
        if (revealedCursed) {
          drawSprite(ctx, SPRITE_SKULL, 165, 152 + floatOff, 3);
        } else {
          drawSprite(ctx, SPRITE_COIN, 171, 152 + floatOff, 3);
        }
      }

      // Auction Gavel on right side of chest (swings on bid & hammer)
      ctx.save();
      var gxPivot = 266;
      var gyPivot = 224;
      ctx.translate(gxPivot, gyPivot);
      var gavelAngle = gavelAnim > 0 ? (-0.75 * Math.sin(gavelAnim * Math.PI)) : 0.15;
      ctx.rotate(gavelAngle);
      drawSprite(ctx, SPRITE_GAVEL, -20, -28, 3);
      ctx.restore();

      // 6. Current Highest Bid Strip (y: 266..306)
      var bidBoxBorder = leaderId ? getPlayerColor(leaderId) : '#3D4675';
      drawBox(ctx, 22, 266, 316, 40, COL_CARD, bidBoxBorder, COL_SHADOW);

      if (leaderId && getPlayer(leaderId)) {
        var lp = getPlayer(leaderId);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, lp.avatarId, 30, 274, 24);
        }
        drawText(ctx, 'EN YÜKSEK TEKLİF', 62, 278, 8.5, COL_MUTED, 'left', COL_SHADOW);
        drawText(ctx, lp.name.slice(0, 7).toUpperCase(), 62, 294, 12, getPlayerColor(leaderId), 'left', COL_SHADOW);
        drawSprite(ctx, SPRITE_COIN, 232, 280, 2);
        drawText(ctx, currentBid + ' ALTIN', 328, 287, 14, COL_YELLOW, 'right', COL_SHADOW);
      } else {
        drawText(ctx, 'HENÜZ TEKLİF YOK — İLK TEKLİFİ VER!', 180, 286, 10.5, COL_TEXT, 'center', COL_SHADOW);
      }

      // 7. Live Ticker / Reveal Breakdown Strip (y: 312..348)
      var tickBorder = (phase === 'REVEAL' || phase === 'DONE') ? revealColor : '#2C3359';
      drawBox(ctx, 22, 312, 316, 36, '#0E1020', tickBorder, null);
      if (phase === 'REVEAL' || phase === 'DONE') {
        drawText(ctx, revealHeadline, 180, 323, 10.5, revealColor, 'center', COL_SHADOW);
        drawText(ctx, revealSubline, 180, 338, 9, COL_TEXT, 'center', COL_SHADOW);
      } else {
        var actCount = countActivePlayers();
        drawText(ctx, lastLog, 144, 330, 9.5, lastLogColor, 'center', COL_SHADOW);
        drawBox(ctx, 266, 318, 66, 24, '#1B1E38', '#3B4270', null);
        drawText(ctx, actCount + ' AKTİF', 299, 330, 9.5, COL_CYAN, 'center', COL_SHADOW);
      }
    }

    function renderActionButton(ctx, rect, title, sub1, sub2, fill, border, enabled, isPressed) {
      var dy = isPressed && enabled ? 3 : 0;
      var actualFill = enabled ? fill : '#16182B';
      var actualBorder = enabled ? border : '#2D3252';
      var shadow = enabled && !isPressed ? COL_SHADOW : null;

      drawBox(ctx, rect.x, rect.y + dy, rect.w, rect.h, actualFill, actualBorder, shadow);

      if (enabled) {
        // Crisp pixel top gloss strip
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(rect.x + 4, rect.y + dy + 4, rect.w - 8, 6);
      }

      var cx = rect.x + rect.w / 2;
      drawText(ctx, title, cx, rect.y + dy + 28, title.length <= 3 ? 21 : 15, enabled ? border : '#596182', 'center', COL_SHADOW);
      drawText(ctx, sub1, cx, rect.y + dy + 52, 10.5, enabled ? COL_TEXT : '#4D5475', 'center', COL_SHADOW);
      drawText(ctx, sub2, cx, rect.y + dy + 72, 9, enabled ? COL_YELLOW : '#414766', 'center', COL_SHADOW);
    }

    function renderControlPanel(ctx) {
      drawBox(ctx, CTRL_X, CTRL_Y, CTRL_W, CTRL_H, COL_PANEL, '#3B4270', COL_SHADOW);

      var myGold = getScore(localId);
      var myFolded = !!folded[localId];
      var myLeading = leaderId === localId;

      // Top status strip inside control panel (y: 368..398)
      drawBox(ctx, 20, 370, 320, 28, COL_CARD, '#2E355E', null);
      drawSprite(ctx, SPRITE_COIN, 28, 378, 2);
      drawText(ctx, 'ALTININ: ' + myGold, 94, 384, 10.5, COL_YELLOW, 'center', COL_SHADOW);

      var rightInfo = 'TEMİZ KÂR: +' + (activeChest.treasure - (currentBid + 5) + CLEAN_WIN_BONUS);
      var rightCol = COL_GREEN;
      if (myFolded) {
        rightInfo = 'ÇEKİLDİN (LANETTE +4)';
        rightCol = COL_CYAN;
      } else if (myLeading) {
        rightInfo = 'LİDERSİN (' + currentBid + ' ALTIN)';
        rightCol = COL_YELLOW;
      } else if (activeChest.treasure - (currentBid + 5) + CLEAN_WIN_BONUS <= 0) {
        rightInfo = 'TEKLİF ÇOK YÜKSEK!';
        rightCol = COL_RED;
      }
      drawText(ctx, rightInfo, 244, 384, 9.5, rightCol, 'center', COL_SHADOW);

      // 3 Big Touch Buttons
      var can5 = canPlayerBid(localId, 5);
      var can15 = canPlayerBid(localId, 15);
      var canF = canPlayerFold(localId);

      var sub5 = myLeading ? 'SEN LİDERSİN' : (myFolded ? 'ÇEKİLDİN' : (myGold < currentBid + 5 ? 'YETERSİZ' : '-> ' + (currentBid + 5) + ' ALTIN'));
      var sub15 = myLeading ? 'SEN LİDERSİN' : (myFolded ? 'ÇEKİLDİN' : (myGold < currentBid + 15 ? 'YETERSİZ' : '-> ' + (currentBid + 15) + ' ALTIN'));
      var subF = myFolded ? 'GÜVENLİDESİN' : (myLeading ? 'LİDER ÇEKİLEMEZ' : 'LANETTE +4');

      renderActionButton(
        ctx,
        BTN_BID5,
        '+5',
        'ARTIR',
        sub5,
        '#123328',
        COL_GREEN,
        can5,
        pressedBtn === 'bid5'
      );

      renderActionButton(
        ctx,
        BTN_BID15,
        '+15',
        'ARTIR',
        sub15,
        '#382110',
        COL_ORANGE,
        can15,
        pressedBtn === 'bid15'
      );

      renderActionButton(
        ctx,
        BTN_FOLD,
        'ÇEKİL',
        'GÜVENLİ',
        subF,
        '#331325',
        COL_RED,
        canF,
        pressedBtn === 'fold'
      );
    }

    function renderScoreboard(ctx) {
      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * 86;
        var cy = SCORE_Y;
        var p = players[i];

        if (!p) {
          drawBox(ctx, cx, cy, SCORE_W, SCORE_H, '#101222', '#232845', COL_SHADOW);
          drawText(ctx, 'BOŞ', cx + SCORE_W / 2, cy + SCORE_H / 2, 11, '#3D446B', 'center', COL_SHADOW);
          continue;
        }

        var pid = p.id;
        var isLead = leaderId === pid;
        var isFolded = !!folded[pid];
        var isLocal = pid === localId;
        var pCol = getPlayerColor(pid);
        var flash = playerCardFlash[pid] || 0;

        var cardFill = isFolded ? '#131526' : COL_CARD;
        if (flash > 0.1) {
          cardFill = isLead ? '#2D2A1A' : '#252B4D';
        }
        var cardBorder = isLead ? COL_YELLOW : (isFolded ? '#42496B' : (isLocal ? COL_CYAN : pCol));

        drawBox(ctx, cx, cy, SCORE_W, SCORE_H, cardFill, cardBorder, COL_SHADOW);

        // Top badge text (y = 527 -> 13px from top 514)
        var tagText = isLead ? 'LİDER' : (isFolded ? 'ÇEKİLDİ' : (isLocal ? 'SEN' : 'AKTİF'));
        var tagCol = isLead ? COL_YELLOW : (isFolded ? COL_MUTED : (isLocal ? COL_CYAN : COL_GREEN));
        drawText(ctx, tagText, cx + SCORE_W / 2, cy + 13, 9, tagCol, 'center', COL_SHADOW);

        // Avatar (28x28 centered at y = 539..567)
        if (typeof api.drawAvatar === 'function') {
          ctx.save();
          if (isFolded) ctx.globalAlpha = 0.55;
          api.drawAvatar(ctx, p.avatarId, cx + Math.round((SCORE_W - 28) / 2), cy + 24, 28);
          ctx.restore();
        }

        // Player Name truncated to 7 chars (y = 579)
        drawText(ctx, p.name.slice(0, 7), cx + SCORE_W / 2, cy + 65, 9.5, isFolded ? COL_MUTED : COL_TEXT, 'center', COL_SHADOW);

        // Gold / Score (y = 596)
        drawText(ctx, String(getScore(pid)), cx + SCORE_W / 2, cy + 82, 14, COL_YELLOW, 'center', COL_SHADOW);

        // Bottom live status / delta line (y = 613 -> 13px from bottom 626)
        var bottomText = '';
        var bottomCol = COL_MUTED;
        if ((phase === 'REVEAL' || phase === 'DONE') && roundDeltas[pid] !== null && roundDeltas[pid] !== 0) {
          var d = roundDeltas[pid];
          bottomText = (d > 0 ? '+' : '') + d;
          bottomCol = d > 0 ? (d === FOLD_CAUTION_BONUS ? COL_CYAN : COL_GREEN) : COL_RED;
        } else if (isLead && currentBid > 0) {
          bottomText = 'TEKLİF:' + currentBid;
          bottomCol = COL_ORANGE;
        } else if (isFolded) {
          bottomText = 'GÜVENLİ';
          bottomCol = '#687199';
        } else {
          bottomText = 'ALTIN';
          bottomCol = '#687199';
        }
        drawText(ctx, bottomText, cx + SCORE_W / 2, cy + 99, 8.5, bottomCol, 'center', COL_SHADOW);
      }
    }

    function render(ctx) {
      if (!ctx) return;

      // Crisp dark background
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      renderTopBanner(ctx);
      renderDockScene(ctx);
      renderControlPanel(ctx);
      renderScoreboard(ctx);

      // Brief colored feedback flash on chest reveal
      if (flashAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = flashColor;
        ctx.globalAlpha = flashAlpha;
        ctx.fillRect(STAGE_X + 2, STAGE_Y + 2, STAGE_W - 4, STAGE_H - 4);
        ctx.restore();
      }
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
      turnBased: true,
      totalRounds: 5,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
