/* Lemon Interactive - Social Box
 * Mini Game 46: Bavul Tartısı (Blöf - Havalimanı X-Ray)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'bavul-tartisi';
  var GAME_NUMBER = '46';
  var GAME_TITLE = 'Bavul Tart\u0131s\u0131';
  var GAME_GENRE = 'Bl\u00f6f';
  var GAME_CATEGORY = 'Bl\u00f6f';
  var GAME_DURATION = 60;
  var TOTAL_ROUNDS = 4;
  var GAME_ACCENT = '#FF9933';
  var GAME_RULE = 'Gizli kilolu e\u015fyan\u0131 20 kg a\u015fmadan bavula sok; a\u015f\u0131laca\u011f\u0131n\u0131 sezersen ALARM \u00e7al!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var LIMIT_KG = 20;
  var BASE_MIN_KG = 4;
  var BASE_MAX_KG = 8;

  var SELECT_DURATION = 16.0;
  var ALL_LOCKED_DELAY = 0.68;
  var REVEAL_DURATION = 3.6;
  var VERDICT_TIME = 1.85;

  // Score awards
  var PTS_SAFE_HEAVIEST = 28;
  var PTS_SAFE_OTHER = 12;
  var PTS_FALSE_ALARM = -8;
  var PTS_OVER_ALARM = 26;
  var PTS_OVER_BLAME = -18;

  // Strict layout bounds inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var PLAY_X = 10;
  var PLAY_Y = 74;
  var PLAY_W = 340;
  var PLAY_H = 434;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Interactive hitboxes inside playfield (all >= 44x44px)
  var ITEM_CARD_Y = 344;
  var ITEM_CARD_W = 100;
  var ITEM_CARD_H = 94;
  var ITEM_CARD_X = [22, 130, 238];

  var ALARM_BTN = { x: 22, y: 446, w: 316, h: 52 };

  // Airport X-Ray 32-bit Pixel Palette
  var COL_BG = '#0A101E';
  var COL_PANEL = '#121B30';
  var COL_PANEL_DARK = '#0C1425';
  var COL_BORDER = '#334C78';
  var COL_BORDER_HI = '#5D7FB8';
  var COL_AMBER = '#FF9933';
  var COL_AMBER_HI = '#FFCC66';
  var COL_CYAN = '#00F0FF';
  var COL_GREEN = '#00FF9D';
  var COL_RED = '#FF3355';
  var COL_GOLD = '#FFE600';
  var COL_TEXT = '#F4F7FF';
  var COL_MUTED = '#8CA4CC';

  var SEAT_FALLBACK_COLORS = ['#00F0FF', '#FFE600', '#FF3366', '#00FF9D'];

  // 8x8 Pixel Sprites for airport luggage items
  var ITEM_SPRITES = {
    sock: [
      '..WWWW..',
      '..WCCW..',
      '..WWWW..',
      '..WWWW..',
      '..WWWWW.',
      '.WWWWWW.',
      '.WWCCWW.',
      '..WWWW..'
    ],
    glasses: [
      '........',
      '.KK..KK.',
      'KCCKKCCK',
      'KCCKKCCK',
      '.KK..KK.',
      '........',
      '........',
      '........'
    ],
    cap: [
      '........',
      '..CCCC..',
      '.CCCCCC.',
      '.CCWWCC.',
      'CCCCCCCC',
      'CCCCKKKK',
      '........',
      '........'
    ],
    shirt: [
      '.CC..CC.',
      'CCCCCCCC',
      'CCWWWWCC',
      '.CCCCCC.',
      '.CCCCCC.',
      '.CCCCCC.',
      '.CCCCCC.',
      '........'
    ],
    headphones: [
      '..CCCC..',
      '.C....C.',
      'C......C',
      'CC....CC',
      'CW....WC',
      'CW....WC',
      '.C....C.',
      '........'
    ],
    flipflop: [
      '..CCCC..',
      '.CCWWCC.',
      '.C.WW.C.',
      '.CCCCCC.',
      '.CCCCCC.',
      '..CCCC..',
      '..CCCC..',
      '........'
    ],
    book: [
      '.CCCCCC.',
      '.CWWWWC.',
      '.CCCCCC.',
      '.CWWWWC.',
      '.CCCCCC.',
      '.CCCCCC.',
      '.CWWWWC.',
      '.CCCCCC.'
    ],
    camera: [
      '....CC..',
      '.CCCCCC.',
      'CCWWWWCC',
      'CWKKKKWC',
      'CWKCCKWC',
      'CCWWWWCC',
      '.CCCCCC.',
      '........'
    ],
    laptop: [
      '.CCCCCC.',
      '.CWWWWC.',
      '.CWCCWC.',
      '.CWWWWC.',
      '.CCCCCC.',
      'CCCCCCCC',
      'KKKKKKKK',
      '........'
    ],
    thermos: [
      '..KKKK..',
      '..CCCC..',
      '..CWWC..',
      '..CCCC..',
      '..CCCC..',
      '..CWWC..',
      '..CCCC..',
      '..KKKK..'
    ],
    boots: [
      '..CCC...',
      '..CWC...',
      '..CCC...',
      '..CCCC..',
      '..CCCCC.',
      '.CCCCCCC',
      '.KKKKKKK',
      '........'
    ],
    drone: [
      'CC....CC',
      '.K.CC.K.',
      '..CCCC..',
      '..CWWC..',
      '..CCCC..',
      '.K.CC.K.',
      'CC....CC',
      '........'
    ],
    iron: [
      '........',
      '..CCCC..',
      '.....C..',
      '..CCCCC.',
      '.CCCCCC.',
      'CCCCCCCC',
      'KKKKKKKK',
      '........'
    ],
    kettle: [
      '...KK...',
      '..CCCC..',
      '.CWWWWCC',
      'CCWWWWCC',
      '.CCCCCC.',
      '.CCCCCC.',
      '..KKKK..',
      '........'
    ],
    guitar: [
      '.....CC.',
      '....CC..',
      '...CC...',
      '..CCCC..',
      '.CCWWCC.',
      '.CCCCCC.',
      '..CCCC..',
      '........'
    ],
    dumbbell: [
      '........',
      'KK....KK',
      'KC....CK',
      'KCCCCCCK',
      'KCCCCCCK',
      'KC....CK',
      'KK....KK',
      '........'
    ],
    pan: [
      '........',
      '.CCCC...',
      'CWWWWC..',
      'CWCCWCCC',
      'CWWWWC..',
      '.CCCC...',
      '........',
      '........'
    ],
    helmet: [
      '..CCCC..',
      '.CCCCCC.',
      'CCCCCCCC',
      'CCWWWWWW',
      'CCWKKKKK',
      'CCCCCCCC',
      '.CCCCCC.',
      '........'
    ]
  };

  // Categorized Turkish luggage item pools (Light 2-3kg, Medium 4-6kg, Heavy 7-9kg)
  var POOL_LIGHT = [
    { id: 'corap', name: '\u00c7ORAP', kg: 2, tier: 'light', icon: 'sock' },
    { id: 'gozluk', name: 'G\u00d6ZL\u00dcK', kg: 2, tier: 'light', icon: 'glasses' },
    { id: 'sapka', name: '\u015eAPKA', kg: 2, tier: 'light', icon: 'cap' },
    { id: 'tisort', name: 'T\u0130\u015e\u00d6RT', kg: 3, tier: 'light', icon: 'shirt' },
    { id: 'kulaklik', name: 'KULAKLIK', kg: 3, tier: 'light', icon: 'headphones' },
    { id: 'terlik', name: 'TERL\u0130K', kg: 3, tier: 'light', icon: 'flipflop' }
  ];

  var POOL_MEDIUM = [
    { id: 'kitap', name: 'K\u0130TAP', kg: 4, tier: 'medium', icon: 'book' },
    { id: 'kamera', name: 'KAMERA', kg: 4, tier: 'medium', icon: 'camera' },
    { id: 'laptop', name: 'LAPTOP', kg: 5, tier: 'medium', icon: 'laptop' },
    { id: 'termos', name: 'TERMOS', kg: 5, tier: 'medium', icon: 'thermos' },
    { id: 'bot', name: 'BOT', kg: 5, tier: 'medium', icon: 'boots' },
    { id: 'drone', name: 'DRONE', kg: 6, tier: 'medium', icon: 'drone' },
    { id: 'utu', name: '\u00dcT\u00dc', kg: 6, tier: 'medium', icon: 'iron' }
  ];

  var POOL_HEAVY = [
    { id: 'caydanlik', name: '\u00c7AYDANLIK', kg: 7, tier: 'heavy', icon: 'kettle' },
    { id: 'keman', name: 'KEMAN', kg: 7, tier: 'heavy', icon: 'guitar' },
    { id: 'dambil', name: 'DAMBIL', kg: 8, tier: 'heavy', icon: 'dumbbell' },
    { id: 'tava', name: 'TAVA', kg: 8, tier: 'heavy', icon: 'pan' },
    { id: 'kask', name: 'KASK', kg: 9, tier: 'heavy', icon: 'helmet' }
  ];

  var PREVIEW_HAND = [
    { id: 'corap', name: '\u00c7ORAP', kg: 2, tier: 'light', icon: 'sock' },
    { id: 'laptop', name: 'LAPTOP', kg: 5, tier: 'medium', icon: 'laptop' },
    { id: 'dambil', name: 'DAMBIL', kg: 8, tier: 'heavy', icon: 'dumbbell' }
  ];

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
    ctx.fillStyle = border || COL_BORDER;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || COL_PANEL;
    ctx.fillRect(rx + 3, ry + 3, Math.max(0, rw - 6), Math.max(0, rh - 6));
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 12) + 'px ui-monospace, Menlo, monospace';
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
    return v < lo ? lo : v > hi ? hi : v;
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 46464646;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function cloneItem(it) {
    return {
      id: it.id,
      name: it.name,
      kg: it.kg,
      tier: it.tier,
      icon: it.icon
    };
  }

  function cloneHand(hand) {
    var out = [];
    for (var i = 0; i < hand.length; i++) {
      out.push(cloneItem(hand[i]));
    }
    return out;
  }

  function tierColor(tier) {
    if (tier === 'light') return COL_GREEN;
    if (tier === 'heavy') return COL_RED;
    return COL_AMBER;
  }

  function drawItemIcon(ctx, iconKey, cx, cy, pxSize, mainColor, accentColor) {
    var rows = ITEM_SPRITES[iconKey] || ITEM_SPRITES.laptop;
    var h = rows.length;
    var w = rows[0].length;
    var ox = Math.round(cx - (w * pxSize) / 2);
    var oy = Math.round(cy - (h * pxSize) / 2);
    var pal = {
      C: mainColor || COL_CYAN,
      W: accentColor || '#F2FAFF',
      K: '#1B2740'
    };
    for (var r = 0; r < h; r++) {
      var row = rows[r];
      for (var c = 0; c < w; c++) {
        var ch = row[c];
        if (ch === '.' || !pal[ch]) continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(ox + c * pxSize, oy + r * pxSize, pxSize, pxSize);
      }
    }
  }

  function createGame(api) {
    var safeApi = api || {};
    var rng = (typeof safeApi.rng === 'function')
      ? safeApi.rng
      : createSeededRng(safeApi.seed || 462026);
    var isHost = safeApi.isHost !== false;
    var localPlayerId = safeApi.localPlayerId || 'p0';

    // Normalize players safely (works even before start())
    var rawPlayers = Array.isArray(safeApi.players) && safeApi.players.length
      ? safeApi.players
      : [
          { id: 'p0', name: 'OYUNCU', avatarId: 0, color: '#00F0FF', isHuman: true, isLocal: true, isBot: false, score: 0 },
          { id: 'p1', name: 'BOT-1', avatarId: 1, color: '#FFE600', isHuman: false, isLocal: false, isBot: true, score: 0 },
          { id: 'p2', name: 'BOT-2', avatarId: 2, color: '#FF3366', isHuman: false, isLocal: false, isBot: true, score: 0 },
          { id: 'p3', name: 'BOT-3', avatarId: 3, color: '#00FF9D', isHuman: false, isLocal: false, isBot: true, score: 0 }
        ];

    var players = [];
    var scores = {};
    var botProfiles = {};

    for (var i = 0; i < rawPlayers.length && i < 4; i++) {
      var rp = rawPlayers[i];
      var pid = rp.id || ('p' + i);
      var pObj = {
        id: pid,
        index: i,
        name: String(rp.name || ('P' + (i + 1))),
        avatarId: typeof rp.avatarId === 'number' ? rp.avatarId : (i % 8),
        color: rp.color || SEAT_FALLBACK_COLORS[i % 4],
        isHuman: Boolean(rp.isHuman),
        isLocal: Boolean(rp.isLocal) || (pid === localPlayerId),
        isBot: Boolean(rp.isBot)
      };
      players.push(pObj);
      scores[pid] = Number(rp.score) || 0;
      botProfiles[pid] = {
        caution: 0.35 + rng() * 0.35, // 0.35..0.70
        greed: 0.25 + rng() * 0.50
      };
    }

    function getPlayerById(pid) {
      for (var k = 0; k < players.length; k++) {
        if (players[k].id === pid) return players[k];
      }
      return null;
    }

    function getCardCenterX(playerId) {
      var p = getPlayerById(playerId);
      var idx = p ? p.index : 0;
      return 10 + idx * CARD_STEP_X + Math.floor(CARD_W / 2);
    }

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

    // Core game state
    var started = false;
    var destroyed = false;
    var ended = false;

    var round = 0;
    var phase = 'SELECT'; // 'SELECT' | 'REVEAL'
    var phaseTimer = SELECT_DURATION;
    var allLockedTimer = -1;
    var revealTimer = 0;
    var baseWeight = 6;

    // Host-only secret tables (NEVER broadcast during SELECT)
    var hostHands = {};
    var hostChoices = {};
    var botDecideTimers = {};

    // Local player's private screen state (populated via onPrivateData)
    var localHand = cloneHand(PREVIEW_HAND);
    var localHandRound = -1;
    var localLockedChoice = null; // { kind: 'pack', cardIndex, item } | { kind: 'alarm' }
    var hoverTarget = null; // 'card0' | 'card1' | 'card2' | 'alarm' | null
    var pressFlash = { target: null, timer: 0 };

    // Public round state (synced to all clients)
    var lockedMap = {};
    var revealItems = []; // [{ playerId, item, dropStart, dropLand, landed }]
    var alarmIds = [];
    var totalWeight = 6;
    var heaviestKg = 0;
    var verdictApplied = false;
    var roundDeltas = {};

    // Animation & visual polish state
    var elapsed = 0;
    var beltOffset = 0;
    var scanX = 0;
    var displayedWeight = 6;
    var needleKg = 6;
    var suitcaseSquash = 0;
    var suitcasePop = 0;
    var sirenPhase = 0;
    var lastTickSec = -1;
    var verdictFlash = 0;
    var floatBadges = []; // local visual feedback particles inside canvas

    function pickFrom(arr) {
      return arr[Math.floor(rng() * arr.length) % arr.length];
    }

    function dealHandForPlayer() {
      return [
        cloneItem(pickFrom(POOL_LIGHT)),
        cloneItem(pickFrom(POOL_MEDIUM)),
        cloneItem(pickFrom(POOL_HEAVY))
      ];
    }

    function countLocked() {
      var n = 0;
      for (var k = 0; k < players.length; k++) {
        if (lockedMap[players[k].id]) n++;
      }
      return n;
    }

    function allHumansLocked() {
      for (var k = 0; k < players.length; k++) {
        var p = players[k];
        if (!p.isBot && !lockedMap[p.id]) return false;
      }
      return true;
    }

    function buildLockedIds() {
      var ids = [];
      for (var k = 0; k < players.length; k++) {
        if (lockedMap[players[k].id]) ids.push(players[k].id);
      }
      return ids;
    }

    function broadcastPublicState() {
      if (!isHost || typeof safeApi.broadcastPublic !== 'function') return;
      var scoreSnap = {};
      for (var k = 0; k < players.length; k++) {
        scoreSnap[players[k].id] = scores[players[k].id] || 0;
      }
      var payload = {
        type: 'STATE',
        round: round,
        phase: phase,
        phaseTimer: phaseTimer,
        baseWeight: baseWeight,
        lockedIds: buildLockedIds(),
        scores: scoreSnap,
        ended: ended
      };
      if (phase === 'REVEAL') {
        var pubItems = [];
        for (var j = 0; j < revealItems.length; j++) {
          pubItems.push({
            playerId: revealItems[j].playerId,
            item: cloneItem(revealItems[j].item)
          });
        }
        payload.revealItems = pubItems;
        payload.alarmIds = alarmIds.slice();
        payload.totalWeight = totalWeight;
        payload.heaviestKg = heaviestKg;
        payload.verdictApplied = verdictApplied;
        payload.roundDeltas = verdictApplied ? Object.assign({}, roundDeltas) : {};
      }
      try { safeApi.broadcastPublic(payload); } catch (_) {}
    }

    function computeSmartBotChoice(botPlayer) {
      var hand = hostHands[botPlayer.id] || PREVIEW_HAND;
      var prof = botProfiles[botPlayer.id] || { caution: 0.5, greed: 0.5 };
      var othersCount = Math.max(1, players.length - 1);
      var headroom = LIMIT_KG - baseWeight;

      // Estimate average weight risk of remaining 3 players
      // Average packed item across players is ~4.9kg; some opponents may alarm when baseWeight is high
      var estOpponentAlarmRate = baseWeight >= 7 ? 0.34 : (baseWeight === 6 ? 0.22 : 0.12);
      var expectedOtherPackers = othersCount * (1 - estOpponentAlarmRate);
      var avgOtherCard = baseWeight >= 7 ? 4.3 : (baseWeight === 6 ? 4.8 : 5.4);
      var expectedOthersWeight = expectedOtherPackers * avgOtherCard;
      var projectedTotalIfLight = baseWeight + expectedOthersWeight + hand[0].kg;

      // Strategic ALARM probability: 35%-55% when base weight is high (7-8 kg) or projected risk is steep
      var alarmProb;
      if (baseWeight >= 7) {
        // High base load: 35% to 55% strategic alarm
        alarmProb = 0.35 + (baseWeight - 7) * 0.10 + (prof.caution - 0.35) * 0.28;
        alarmProb = clamp(alarmProb, 0.35, 0.55);
      } else if (baseWeight === 6) {
        alarmProb = 0.24 + (prof.caution - 0.35) * 0.30;
        alarmProb = clamp(alarmProb, 0.22, 0.42);
      } else {
        alarmProb = 0.10 + (prof.caution - 0.35) * 0.22;
        alarmProb = clamp(alarmProb, 0.08, 0.24);
      }

      // If projected total even with light card exceeds limit, slightly reinforce alarm intuition
      if (projectedTotalIfLight > LIMIT_KG + 1.5 && baseWeight >= 6) {
        alarmProb = clamp(alarmProb + 0.06, 0.35, 0.55);
      }

      if (rng() < alarmProb) {
        return { kind: 'alarm' };
      }

      // Choose which card to pack from [light, medium, heavy]
      if (baseWeight >= 7 || headroom <= 13) {
        // High base load -> heavily prefer light card to sneak safely under 20 kg
        var rHigh = rng();
        if (rHigh < 0.72) {
          return { kind: 'pack', cardIndex: 0, item: cloneItem(hand[0]) };
        }
        if (rHigh < 0.94) {
          return { kind: 'pack', cardIndex: 1, item: cloneItem(hand[1]) };
        }
        return { kind: 'pack', cardIndex: 2, item: cloneItem(hand[2]) };
      }

      if (baseWeight === 6) {
        var rMid = rng();
        if (rMid < 0.38) {
          return { kind: 'pack', cardIndex: 0, item: cloneItem(hand[0]) };
        }
        if (rMid < 0.76) {
          return { kind: 'pack', cardIndex: 1, item: cloneItem(hand[1]) };
        }
        return { kind: 'pack', cardIndex: 2, item: cloneItem(hand[2]) };
      }

      // Low base load (4-5 kg): room to bluff heavy for +28!
      var heavyChance = 0.32 + prof.greed * 0.25;
      var rLow = rng();
      if (rLow < heavyChance) {
        return { kind: 'pack', cardIndex: 2, item: cloneItem(hand[2]) };
      }
      if (rLow < heavyChance + 0.38) {
        return { kind: 'pack', cardIndex: 1, item: cloneItem(hand[1]) };
      }
      return { kind: 'pack', cardIndex: 0, item: cloneItem(hand[0]) };
    }

    function setupRevealSchedule(rawPackedList) {
      revealItems = [];
      var count = rawPackedList.length;
      for (var k = 0; k < count; k++) {
        var entry = rawPackedList[k];
        var dropStart = 0.22 + k * (count > 1 ? (1.16 / count) : 0.1);
        revealItems.push({
          playerId: entry.playerId,
          item: cloneItem(entry.item),
          dropStart: dropStart,
          dropLand: dropStart + 0.28,
          landed: false
        });
      }
    }

    function startRound(rIdx) {
      round = rIdx;
      phase = 'SELECT';
      phaseTimer = SELECT_DURATION;
      allLockedTimer = -1;
      revealTimer = 0;
      verdictApplied = false;
      verdictFlash = 0;
      lastTickSec = -1;
      localLockedChoice = null;
      lockedMap = {};
      revealItems = [];
      alarmIds = [];
      roundDeltas = {};
      hostChoices = {};
      botDecideTimers = {};
      suitcasePop = 0;
      suitcaseSquash = 0;

      if (typeof safeApi.setTurnInfo === 'function') {
        try { safeApi.setTurnInfo(round + 1, TOTAL_ROUNDS); } catch (_) {}
      }

      if (isHost) {
        baseWeight = BASE_MIN_KG + Math.floor(rng() * (BASE_MAX_KG - BASE_MIN_KG + 1));
        displayedWeight = baseWeight;
        needleKg = baseWeight;
        totalWeight = baseWeight;
        heaviestKg = 0;

        hostHands = {};
        for (var k = 0; k < players.length; k++) {
          var p = players[k];
          var hand = dealHandForPlayer();
          hostHands[p.id] = hand;

          // Send each player ONLY their own secret hand
          if (typeof safeApi.sendPrivate === 'function') {
            try {
              safeApi.sendPrivate(p.id, {
                round: round,
                hand: cloneHand(hand)
              });
            } catch (_) {}
          } else if (p.id === localPlayerId) {
            localHand = cloneHand(hand);
            localHandRound = round;
          }

          if (p.isBot) {
            botDecideTimers[p.id] = 0.85 + rng() * 1.95;
          }
        }

        broadcastPublicState();
      }
    }

    function lockChoiceHost(playerId, choiceObj) {
      if (!isHost || phase !== 'SELECT' || hostChoices[playerId]) return false;
      var hand = hostHands[playerId];
      var cleanChoice;
      if (choiceObj && choiceObj.kind === 'alarm') {
        cleanChoice = { kind: 'alarm' };
      } else {
        var idx = clamp(Number(choiceObj && choiceObj.cardIndex) || 0, 0, 2);
        var chosenItem = (hand && hand[idx]) ? cloneItem(hand[idx]) : cloneItem(PREVIEW_HAND[0]);
        cleanChoice = { kind: 'pack', cardIndex: idx, item: chosenItem };
      }

      hostChoices[playerId] = cleanChoice;
      lockedMap[playerId] = true;

      if (playerId === localPlayerId) {
        localLockedChoice = cleanChoice;
      }

      // If all humans locked, accelerate remaining bots so solo play feels crisp
      if (allHumansLocked()) {
        for (var b = 0; b < players.length; b++) {
          var bp = players[b];
          if (bp.isBot && !hostChoices[bp.id]) {
            botDecideTimers[bp.id] = Math.min(botDecideTimers[bp.id] || 0.3, 0.16 + rng() * 0.28);
          }
        }
      }

      if (countLocked() >= players.length && allLockedTimer < 0) {
        allLockedTimer = ALL_LOCKED_DELAY;
      }

      broadcastPublicState();
      return true;
    }

    function beginRevealPhaseHost() {
      if (!isHost || phase === 'REVEAL') return;

      // Auto-lock any undecided player with their lightest item
      for (var k = 0; k < players.length; k++) {
        var p = players[k];
        if (!hostChoices[p.id]) {
          var h = hostHands[p.id] || PREVIEW_HAND;
          hostChoices[p.id] = { kind: 'pack', cardIndex: 0, item: cloneItem(h[0]) };
          lockedMap[p.id] = true;
          if (p.id === localPlayerId) {
            localLockedChoice = hostChoices[p.id];
          }
        }
      }

      phase = 'REVEAL';
      revealTimer = 0;
      verdictApplied = false;
      displayedWeight = baseWeight;
      needleKg = baseWeight;
      suitcasePop = 0;

      var packedList = [];
      alarmIds = [];
      var sumPacked = 0;
      var maxKg = 0;

      for (var j = 0; j < players.length; j++) {
        var pl = players[j];
        var ch = hostChoices[pl.id];
        if (ch && ch.kind === 'alarm') {
          alarmIds.push(pl.id);
        } else if (ch && ch.item) {
          packedList.push({ playerId: pl.id, item: cloneItem(ch.item) });
          sumPacked += ch.item.kg;
          if (ch.item.kg > maxKg) maxKg = ch.item.kg;
        }
      }

      totalWeight = baseWeight + sumPacked;
      heaviestKg = maxKg;
      setupRevealSchedule(packedList);
      playSfx('start');
      broadcastPublicState();
    }

    function triggerVerdictVisuals(deltasMap) {
      var overloaded = totalWeight > LIMIT_KG;
      verdictFlash = 1.0;

      if (overloaded) {
        suitcasePop = 1.0;
        triggerShake(11);
        spawnBurst(180, 206, COL_RED, 20);
        spawnBurst(180, 206, COL_AMBER, 14);
        var localDeltaOver = deltasMap[localPlayerId] || 0;
        if (localDeltaOver > 0) {
          playSfx('combo');
        } else {
          playSfx('bad');
        }
      } else {
        spawnBurst(180, 212, COL_GREEN, 18);
        var localDeltaSafe = deltasMap[localPlayerId] || 0;
        if (localDeltaSafe >= PTS_SAFE_HEAVIEST) {
          playSfx('combo');
        } else if (localDeltaSafe > 0) {
          playSfx('good');
        } else {
          playSfx('bad');
        }
      }

      for (var k = 0; k < players.length; k++) {
        var p = players[k];
        var d = deltasMap[p.id] || 0;
        var cx = getCardCenterX(p.id);
        var txt = d > 0 ? ('+' + d) : (d < 0 ? String(d) : '0');
        var col = d > 0 ? COL_GREEN : (d < 0 ? COL_RED : COL_MUTED);
        spawnPopup(cx, CARD_Y - 6, txt, col);
      }
    }

    function applyVerdictHost() {
      if (!isHost || verdictApplied) return;
      verdictApplied = true;
      displayedWeight = totalWeight;

      var overloaded = totalWeight > LIMIT_KG;
      roundDeltas = {};

      for (var k = 0; k < players.length; k++) {
        var p = players[k];
        var ch = hostChoices[p.id];
        var delta = 0;

        if (!overloaded) {
          if (ch && ch.kind === 'alarm') {
            delta = PTS_FALSE_ALARM; // -8
          } else if (ch && ch.item) {
            delta = (ch.item.kg === heaviestKg && heaviestKg > 0)
              ? PTS_SAFE_HEAVIEST // +28
              : PTS_SAFE_OTHER;   // +12
          }
        } else {
          if (ch && ch.kind === 'alarm') {
            delta = PTS_OVER_ALARM; // +26
          } else if (ch && ch.item && ch.item.kg === heaviestKg && heaviestKg > 0) {
            delta = PTS_OVER_BLAME; // -18
          } else {
            delta = 0;
          }
        }

        roundDeltas[p.id] = delta;
        scores[p.id] = (scores[p.id] || 0) + delta;
        if (typeof safeApi.addScore === 'function') {
          try { safeApi.addScore(p.id, delta); } catch (_) {}
        }
      }

      triggerVerdictVisuals(roundDeltas);
      broadcastPublicState();
    }

    function handleLocalActionSelect(kind, cardIndex) {
      if (!started || ended || phase !== 'SELECT') return;
      if (localLockedChoice || lockedMap[localPlayerId]) return;

      playSfx('tap');
      if (kind === 'alarm') {
        pressFlash = { target: 'alarm', timer: 0.22 };
        localLockedChoice = { kind: 'alarm' };
      } else {
        var idx = clamp(cardIndex, 0, Math.max(0, localHand.length - 1));
        pressFlash = { target: 'card' + idx, timer: 0.22 };
        localLockedChoice = {
          kind: 'pack',
          cardIndex: idx,
          item: localHand[idx] ? cloneItem(localHand[idx]) : cloneItem(PREVIEW_HAND[0])
        };
      }

      if (isHost) {
        lockChoiceHost(localPlayerId, localLockedChoice);
      } else {
        lockedMap[localPlayerId] = true;
        if (typeof safeApi.sendAction === 'function') {
          try {
            safeApi.sendAction({
              type: 'CHOICE',
              round: round,
              kind: localLockedChoice.kind,
              cardIndex: localLockedChoice.cardIndex
            });
          } catch (_) {}
        }
      }
    }

    function hitTestInteractive(x, y) {
      if (phase !== 'SELECT') return null;
      if (x >= ALARM_BTN.x && x <= ALARM_BTN.x + ALARM_BTN.w &&
          y >= ALARM_BTN.y && y <= ALARM_BTN.y + ALARM_BTN.h) {
        return { kind: 'alarm', target: 'alarm' };
      }
      for (var i = 0; i < 3; i++) {
        var cx = ITEM_CARD_X[i];
        if (x >= cx && x <= cx + ITEM_CARD_W &&
            y >= ITEM_CARD_Y && y <= ITEM_CARD_Y + ITEM_CARD_H) {
          return { kind: 'pack', cardIndex: i, target: 'card' + i };
        }
      }
      return null;
    }

    // ---- RENDER HELPERS ----

    function drawBanner(ctx) {
      var bannerBorder = (phase === 'REVEAL' && verdictApplied)
        ? (totalWeight > LIMIT_KG ? COL_RED : COL_GREEN)
        : (phase === 'REVEAL' ? COL_CYAN : COL_AMBER);

      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#121B32', bannerBorder, '#050812');

      // Round badge on top-left
      drawBox(ctx, 18, 16, 74, 24, '#1D2948', COL_AMBER, null);
      drawText(ctx, 'TUR ' + (round + 1) + '/' + TOTAL_ROUNDS, 55, 28, 10, COL_GOLD, 'center', '#090D18');

      // Phase headline center
      var titleStr = phase === 'SELECT' ? 'G\u0130ZL\u0130 E\u015eYA / ALARM' : 'X-RAY TARTI A\u00c7ILI\u015eI';
      var titleCol = phase === 'SELECT' ? COL_TEXT : COL_CYAN;
      drawText(ctx, titleStr, 186, 28, 11, titleCol, 'center', '#090D18');

      // Timer / Phase pill top-right
      var pillFill = '#1A2644';
      var pillBorder = COL_CYAN;
      var pillTxt = '';
      var pillTxtCol = COL_CYAN;
      if (phase === 'SELECT') {
        var secLeft = Math.max(0, Math.ceil(phaseTimer));
        pillTxt = secLeft + 's';
        if (allLockedTimer >= 0) {
          pillTxt = 'OK!';
          pillBorder = COL_GREEN;
          pillTxtCol = COL_GREEN;
        } else if (secLeft <= 4) {
          pillBorder = COL_RED;
          pillTxtCol = COL_RED;
        } else {
          pillBorder = COL_AMBER;
          pillTxtCol = COL_AMBER_HI;
        }
      } else {
        pillTxt = verdictApplied ? (totalWeight > LIMIT_KG ? 'A\u015eTI!' : 'OK!') : 'X-RAY';
        pillBorder = verdictApplied ? (totalWeight > LIMIT_KG ? COL_RED : COL_GREEN) : COL_CYAN;
        pillTxtCol = pillBorder;
      }
      drawBox(ctx, 286, 16, 56, 24, pillFill, pillBorder, null);
      drawText(ctx, pillTxt, 314, 28, 11, pillTxtCol, 'center', '#090D18');

      // Sub-status line (y=52, safely 16px from bottom y=68)
      var subStr;
      var subCol = COL_MUTED;
      if (phase === 'SELECT') {
        if (localLockedChoice || lockedMap[localPlayerId]) {
          subStr = 'SE\u00c7\u0130M K\u0130L\u0130TLEND\u0130! D\u0130\u011eERLER\u0130 BEKLEN\u0130YOR...';
          subCol = COL_GREEN;
        } else {
          subStr = '20 KG A\u015eMADAN E\u015eYA SOK VEYA ALARM \u00c7AL!';
          subCol = '#C6D6F5';
        }
      } else if (!verdictApplied) {
        subStr = 'E\u015eYALAR X-RAY TARTISINA D\u00dc\u015e\u00dcYOR...';
        subCol = COL_CYAN;
      } else if (totalWeight > LIMIT_KG) {
        subStr = 'BAVUL PATLADI! ALARM +26 | EN A\u011eIR -18';
        subCol = COL_RED;
      } else {
        subStr = 'G\u00dcVENL\u0130! EN A\u011eIR +28 | D\u0130\u011eER +12 | ALARM -8';
        subCol = COL_GREEN;
      }
      drawText(ctx, subStr, 180, 53, 9, subCol, 'center', '#090D18');
    }

    function drawXRayStage(ctx) {
      // Main playfield frame
      drawBox(ctx, PLAY_X, PLAY_Y, PLAY_W, PLAY_H, COL_PANEL_DARK, COL_BORDER, '#04070F');

      // Subtle airport terminal dot grid in upper playfield
      ctx.save();
      ctx.fillStyle = '#142038';
      for (var gx = 20; gx <= 340; gx += 16) {
        for (var gy = 84; gy <= 300; gy += 16) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }
      ctx.restore();

      // ---- TOP SCALE MONITOR ROW (y: 82..136) ----
      var overNow = displayedWeight > LIMIT_KG;
      var warnNow = displayedWeight >= 17 && !overNow;
      var scaleBorder = overNow ? COL_RED : (warnNow ? COL_AMBER : COL_CYAN);

      // Left digital scale display (x: 18..198, y: 82..136)
      drawBox(ctx, 18, 82, 180, 54, '#08121E', scaleBorder, '#040812');

      var weightLabel = phase === 'SELECT'
        ? ('TABAN: ' + baseWeight + ' KG')
        : (Math.round(displayedWeight) + ' / ' + LIMIT_KG + ' KG');
      var weightCol = overNow ? COL_RED : (phase === 'SELECT' ? COL_AMBER_HI : COL_GREEN);
      drawText(ctx, weightLabel, 108, 99, 13, weightCol, 'center', '#040812');

      // 20-segment pixel weight bar (x: 28..188, y: 114..126)
      var barX = 28;
      var barY = 115;
      var segW = 6;
      var segGap = 2;
      var fillSegs = Math.min(20, Math.round(needleKg));
      for (var s = 0; s < 20; s++) {
        var sx = barX + s * (segW + segGap);
        var active = s < fillSegs;
        var sCol;
        if (!active) {
          sCol = '#16243D';
        } else if (overNow) {
          sCol = (Math.floor(elapsed * 12) % 2 === 0) ? COL_RED : '#FF8899';
        } else if (s >= 16) {
          sCol = COL_AMBER;
        } else if (s >= 11) {
          sCol = COL_GOLD;
        } else {
          sCol = COL_GREEN;
        }
        ctx.fillStyle = sCol;
        ctx.fillRect(sx, barY, segW, 11);
      }

      // Right Limit + Headroom + Siren Beacon box (x: 204..342, y: 82..136)
      var sirenActive = (phase === 'REVEAL' && overNow) ||
        (phase === 'SELECT' && localLockedChoice && localLockedChoice.kind === 'alarm');
      var rightBorder = sirenActive ? ((Math.floor(elapsed * 10) % 2 === 0) ? COL_RED : COL_AMBER) : '#3B5688';
      drawBox(ctx, 204, 82, 138, 54, '#0D172B', rightBorder, '#040812');

      // Pixel beacon icon on right monitor
      var bx = 224;
      var by = 109;
      ctx.fillStyle = '#2A3958';
      ctx.fillRect(bx - 10, by + 6, 20, 6);
      ctx.fillStyle = sirenActive
        ? ((Math.floor(elapsed * 10) % 2 === 0) ? COL_RED : COL_AMBER)
        : (verdictApplied && !overNow ? COL_GREEN : '#365178');
      ctx.fillRect(bx - 7, by - 7, 14, 13);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(bx - 3, by - 4, 4, 4);

      drawText(ctx, 'L\u0130M\u0130T: 20 KG', 288, 99, 10, COL_TEXT, 'center', '#040812');
      var rightSub = phase === 'SELECT'
        ? ('BO\u015e: ' + (LIMIT_KG - baseWeight) + ' KG')
        : (overNow ? ('+' + (totalWeight - LIMIT_KG) + ' KG FAZLA!') : ('KALAN: ' + Math.max(0, LIMIT_KG - Math.round(displayedWeight)) + ' KG'));
      var rightSubCol = overNow ? COL_RED : (phase === 'SELECT' ? COL_CYAN : COL_GREEN);
      drawText(ctx, rightSub, 288, 118, 9, rightSubCol, 'center', '#040812');

      // ---- X-RAY CONVEYOR & SUITCASE CHAMBER (x: 18..342, y: 142..306) ----
      var chamberFill = (verdictApplied && overNow) ? '#1B0D18' : '#081622';
      var chamberBorder = (verdictApplied && overNow)
        ? COL_RED
        : (verdictApplied ? COL_GREEN : '#1F5C78');
      drawBox(ctx, 18, 142, 324, 164, chamberFill, chamberBorder, '#040812');

      // X-Ray scan grid inside chamber
      ctx.save();
      ctx.beginPath();
      ctx.rect(22, 146, 316, 156);
      ctx.clip();

      ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
      ctx.lineWidth = 1;
      for (var lx = 26; lx < 338; lx += 20) {
        ctx.beginPath();
        ctx.moveTo(lx, 146);
        ctx.lineTo(lx, 284);
        ctx.stroke();
      }
      for (var ly = 152; ly < 284; ly += 20) {
        ctx.beginPath();
        ctx.moveTo(22, ly);
        ctx.lineTo(338, ly);
        ctx.stroke();
      }

      // Sweeping X-Ray scanner beam
      var beamX = 28 + ((scanX % 304) + 304) % 304;
      ctx.fillStyle = overNow ? 'rgba(255, 51, 85, 0.14)' : 'rgba(0, 240, 255, 0.11)';
      ctx.fillRect(beamX - 16, 146, 32, 140);
      ctx.fillStyle = overNow ? 'rgba(255, 51, 85, 0.55)' : 'rgba(0, 240, 255, 0.55)';
      ctx.fillRect(beamX, 146, 2, 140);

      // Conveyor belt & moving rollers at bottom of chamber (y: 282..300)
      ctx.fillStyle = '#182438';
      ctx.fillRect(22, 282, 316, 18);
      ctx.fillStyle = '#2B3E5E';
      ctx.fillRect(22, 282, 316, 3);
      var rollerShift = Math.floor(beltOffset) % 24;
      for (var rx = 14 + rollerShift; rx < 344; rx += 24) {
        ctx.fillStyle = '#3E5780';
        ctx.fillRect(rx, 287, 10, 8);
        ctx.fillStyle = '#101829';
        ctx.fillRect(rx + 3, 289, 4, 4);
      }

      // Scale weighing pad under suitcase
      var squashPx = Math.round(suitcaseSquash * 6);
      ctx.fillStyle = '#4B638C';
      ctx.fillRect(104, 274 + Math.floor(squashPx * 0.5), 152, 8);
      ctx.fillStyle = overNow ? COL_RED : COL_AMBER;
      ctx.fillRect(112, 277 + Math.floor(squashPx * 0.5), 136, 3);

      // Suitcase pixel body
      var scX = 96;
      var scW = 168;
      var scH = 92 - squashPx;
      var scY = 274 - scH + Math.floor(squashPx * 0.5);
      var popLift = Math.round(suitcasePop * 16);

      // Suitcase handle (pops up if exploded!)
      ctx.fillStyle = '#738CB5';
      ctx.fillRect(154, scY - 14 - popLift, 52, 14);
      ctx.fillStyle = chamberFill;
      ctx.fillRect(162, scY - 9 - popLift, 36, 9);

      // Suitcase outer metallic shell
      var shellCol = overNow ? '#551828' : '#1E3150';
      var shellEdge = overNow ? COL_RED : '#4CA0C8';
      drawBox(ctx, scX, scY, scW, scH, shellCol, shellEdge, null);

      // Exploded top lid separation when overloaded!
      if (popLift > 2) {
        drawBox(ctx, scX - 4, scY - popLift, scW + 8, 16, '#6E1E33', COL_RED, null);
        // Comic burst bolts
        ctx.fillStyle = COL_GOLD;
        ctx.fillRect(scX + 12, scY - 6, 8, 4);
        ctx.fillRect(scX + scW - 20, scY - 8, 8, 4);
        ctx.fillRect(176, scY - 10, 8, 6);
      }

      // Corner metallic rivets
      ctx.fillStyle = COL_AMBER;
      ctx.fillRect(scX + 4, scY + 4, 8, 8);
      ctx.fillRect(scX + scW - 12, scY + 4, 8, 8);
      ctx.fillRect(scX + 4, scY + scH - 12, 8, 8);
      ctx.fillRect(scX + scW - 12, scY + scH - 12, 8, 8);

      // X-Ray inner transparent view of suitcase contents
      ctx.fillStyle = overNow ? '#2A0D18' : '#092230';
      ctx.fillRect(scX + 10, scY + 12, scW - 20, scH - 22);

      // Base weight cargo block at bottom of suitcase
      var baseBarH = 22;
      ctx.fillStyle = overNow ? '#5E2034' : '#14445B';
      ctx.fillRect(scX + 14, scY + scH - 12 - baseBarH, scW - 28, baseBarH);
      ctx.strokeStyle = overNow ? '#FF6680' : '#00F0FF';
      ctx.lineWidth = 1;
      ctx.strokeRect(scX + 14.5, scY + scH - 11.5 - baseBarH, scW - 29, baseBarH - 1);
      drawText(ctx, 'TABAN Y\u00dcK: ' + baseWeight + ' KG', 180, scY + scH - 12 - Math.floor(baseBarH / 2), 9, '#B6F5FF', 'center', '#06141F');

      // Phase 1: show mystery X-Ray lock blips inside suitcase (NEVER leaks choice!)
      if (phase === 'SELECT') {
        var lockedCount = countLocked();
        for (var m = 0; m < players.length; m++) {
          var mp = players[m];
          var isLck = Boolean(lockedMap[mp.id]);
          var mx = scX + 26 + m * 36;
          var my = scY + 34;
          ctx.fillStyle = isLck ? '#113A4E' : '#0D1E2E';
          ctx.fillRect(mx - 12, my - 12, 24, 24);
          ctx.strokeStyle = isLck ? mp.color : '#28455E';
          ctx.strokeRect(mx - 11.5, my - 11.5, 23, 23);
          drawText(ctx, isLck ? '?' : '-', mx, my, 12, isLck ? mp.color : '#3E5B78', 'center', null);
        }
        // Subtle count tag above suitcase
        drawText(ctx, 'HAZIR: ' + lockedCount + '/' + players.length, 180, 158, 9, COL_CYAN, 'center', '#040B14');
      }

      // Phase 2: draw falling / landed X-Ray items!
      if (phase === 'REVEAL') {
        if (revealItems.length === 0) {
          drawText(ctx, 'H\u0130\u00c7 E\u015eYA EKLENMED\u0130!', 180, scY + 34, 9, COL_AMBER_HI, 'center', '#050C16');
        } else {
          var slots = revealItems.length;
          for (var r = 0; r < slots; r++) {
            var ri = revealItems[r];
            if (revealTimer < ri.dropStart) continue;
            var prog = clamp((revealTimer - ri.dropStart) / 0.28, 0, 1);
            var ease = 1 - Math.pow(1 - prog, 3);
            var pl = getPlayerById(ri.playerId);
            var pCol = pl ? pl.color : COL_CYAN;

            var spread = Math.min(36, Math.floor(132 / Math.max(1, slots)));
            var targetX = 180 + (r - (slots - 1) / 2) * spread;
            var targetY = scY + 34;
            var curY = 148 + (targetY - 148) * ease;

            // X-Ray glowing item box
            ctx.fillStyle = overNow ? 'rgba(255,51,85,0.22)' : 'rgba(0,240,255,0.18)';
            ctx.fillRect(Math.round(targetX - 15), Math.round(curY - 15), 30, 30);
            ctx.strokeStyle = pCol;
            ctx.lineWidth = 2;
            ctx.strokeRect(Math.round(targetX - 15), Math.round(curY - 15), 30, 30);

            drawItemIcon(ctx, ri.item.icon, targetX, curY - 2, 2, pCol, '#FFFFFF');
            drawText(ctx, '+' + ri.item.kg, targetX, curY + 11, 8, '#FFFFFF', 'center', '#050B16');
          }
        }

        // Side Alarm Indicators during REVEAL (left/right inside X-Ray chamber)
        if (alarmIds.length > 0 && revealTimer >= 0.35) {
          drawBox(ctx, 26, 152, 62, 34, '#33111E', COL_RED, null);
          drawText(ctx, 'ALARM', 57, 164, 8, COL_RED, 'center', '#08040C');
          drawText(ctx, alarmIds.length + ' K\u0130\u015e\u0130', 57, 177, 9, COL_GOLD, 'center', '#08040C');
        }

        // Big X-Ray Stamp on Verdict!
        if (verdictApplied) {
          var stampTxt = overNow ? 'PATLADI!' : 'ONAYLANDI!';
          var stampCol = overNow ? COL_RED : COL_GREEN;
          var stampBg = overNow ? '#360B16' : '#0A2E22';
          drawBox(ctx, 114, 150, 132, 28, stampBg, stampCol, '#040812');
          drawText(ctx, stampTxt, 180, 164, 12, stampCol, 'center', '#040812');
        }
      }

      // Draw local floating weight popups inside X-Ray chamber
      for (var fb = 0; fb < floatBadges.length; fb++) {
        var bdg = floatBadges[fb];
        ctx.globalAlpha = clamp(bdg.life / bdg.maxLife, 0, 1);
        drawText(ctx, bdg.text, bdg.x, bdg.y, 11, bdg.color, 'center', '#040812');
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function drawSecretControlDeck(ctx) {
      // Lower Private Screen Panel (x: 16..344, y: 312..502)
      var deckBorder = phase === 'SELECT'
        ? (localLockedChoice ? COL_GREEN : COL_CYAN)
        : (verdictApplied ? (totalWeight > LIMIT_KG ? COL_RED : COL_GREEN) : COL_AMBER);
      drawBox(ctx, 16, 312, 328, 192, '#10192E', deckBorder, '#050812');

      if (phase === 'SELECT') {
        // Header strip: GİZLİ EKRAN
        ctx.fillStyle = '#182542';
        ctx.fillRect(19, 315, 322, 24);
        drawText(ctx, 'G\u0130ZL\u0130 EKRAN', 74, 327, 10, COL_CYAN, 'center', '#070C18');
        drawText(ctx, 'SADECE SEN G\u00d6R\u00dcRS\u00dcN', 246, 327, 8, COL_MUTED, 'center', '#070C18');

        // 3 Secret Item Cards (y: 344..438, w: 100, h: 94)
        var locked = Boolean(localLockedChoice || lockedMap[localPlayerId]);
        for (var i = 0; i < 3; i++) {
          var item = localHand[i] || PREVIEW_HAND[i];
          var cx = ITEM_CARD_X[i];
          var cy = ITEM_CARD_Y;
          var isSelected = localLockedChoice && localLockedChoice.kind === 'pack' && localLockedChoice.cardIndex === i;
          var isHovered = !locked && hoverTarget === ('card' + i);
          var isFlashing = pressFlash.target === ('card' + i) && pressFlash.timer > 0;
          var tCol = tierColor(item.tier);

          var cardFill = isSelected ? '#1B3A36' : (isFlashing ? '#273A60' : (isHovered ? '#1D2C4D' : '#15203A'));
          var cardBorder = isSelected ? COL_GREEN : (isHovered ? COL_GOLD : (locked ? '#283654' : tCol));

          drawBox(ctx, cx, cy, ITEM_CARD_W, ITEM_CARD_H, cardFill, cardBorder, '#060A14');

          ctx.save();
          if (locked && !isSelected) {
            ctx.globalAlpha = 0.45;
          }

          // Top weight pill
          ctx.fillStyle = isSelected ? COL_GREEN : tCol;
          ctx.fillRect(cx + 8, cy + 7, ITEM_CARD_W - 16, 18);
          drawText(ctx, '+' + item.kg + ' KG', cx + ITEM_CARD_W / 2, cy + 16, 10, '#070C18', 'center', null);

          // Pixel item icon
          drawItemIcon(ctx, item.icon, cx + ITEM_CARD_W / 2, cy + 48, 3, isSelected ? COL_GREEN : tCol, '#F6FAFF');

          // Item name at bottom (y = cy + 78 -> 16px from bottom!)
          drawText(ctx, item.name, cx + ITEM_CARD_W / 2, cy + 78, 9, COL_TEXT, 'center', '#070C18');

          ctx.restore();

          if (isSelected) {
            drawText(ctx, 'SE\u00c7\u0130LD\u0130', cx + ITEM_CARD_W / 2, cy + 50, 10, COL_GOLD, 'center', '#070C18');
          }
        }

        // Big ALARM Button (x: 22, y: 446, w: 316, h: 52)
        var alarmSelected = localLockedChoice && localLockedChoice.kind === 'alarm';
        var alarmHover = !locked && hoverTarget === 'alarm';
        var alarmFlash = pressFlash.target === 'alarm' && pressFlash.timer > 0;
        var alarmFill = alarmSelected ? '#5C1226' : (alarmFlash ? '#7A1C32' : (alarmHover ? '#4F1526' : '#38101E'));
        var alarmBorder = alarmSelected ? COL_GOLD : (alarmHover ? '#FF8899' : (locked ? '#402230' : COL_RED));

        ctx.save();
        if (locked && !alarmSelected) {
          ctx.globalAlpha = 0.48;
        }
        drawBox(ctx, ALARM_BTN.x, ALARM_BTN.y, ALARM_BTN.w, ALARM_BTN.h, alarmFill, alarmBorder, '#060A14');

        // Left & right blinking siren pixels
        var blinkOn = (Math.floor(elapsed * 6) % 2 === 0) || alarmSelected;
        ctx.fillStyle = blinkOn ? COL_RED : '#7A2034';
        ctx.fillRect(ALARM_BTN.x + 14, ALARM_BTN.y + 15, 14, 22);
        ctx.fillRect(ALARM_BTN.x + ALARM_BTN.w - 28, ALARM_BTN.y + 15, 14, 22);
        ctx.fillStyle = blinkOn ? COL_GOLD : '#8A5A20';
        ctx.fillRect(ALARM_BTN.x + 18, ALARM_BTN.y + 19, 6, 8);
        ctx.fillRect(ALARM_BTN.x + ALARM_BTN.w - 24, ALARM_BTN.y + 19, 6, 8);

        var alarmTitle = alarmSelected ? 'ALARM KURULDU!' : 'ALARM \u00c7AL!  (>20 KG)';
        var alarmSub = alarmSelected
          ? '20 KG A\u015eILIRSA +26  |  A\u015eILMAZSA -8'
          : 'BAVUL PATLARSA +26 PUAN KAP!';
        drawText(ctx, alarmTitle, 180, ALARM_BTN.y + 19, 12, alarmSelected ? COL_GOLD : '#FFF0F4', 'center', '#1A040C');
        drawText(ctx, alarmSub, 180, ALARM_BTN.y + 37, 8, alarmSelected ? COL_AMBER_HI : '#FFB0C0', 'center', '#1A040C');
        ctx.restore();
      } else {
        // Phase 2: X-RAY SONUÇ & TARTI DÖKÜMÜ Panel
        ctx.fillStyle = '#182542';
        ctx.fillRect(19, 315, 322, 24);
        var hdrTxt = verdictApplied
          ? ('TUR ' + (round + 1) + ' SONUCU  (' + totalWeight + ' KG / 20 KG)')
          : 'X-RAY D\u00d6K\u00dcM\u00dc TARANIYOR...';
        var hdrCol = verdictApplied ? (totalWeight > LIMIT_KG ? COL_RED : COL_GREEN) : COL_CYAN;
        drawText(ctx, hdrTxt, 180, 327, 10, hdrCol, 'center', '#070C18');

        // 4 player rows showing revealed item or alarm + point delta
        for (var pIdx = 0; pIdx < players.length; pIdx++) {
          var pl = players[pIdx];
          var ry = 346 + pIdx * 38;
          var isLocal = pl.id === localPlayerId;
          var rowBg = isLocal ? '#1A2847' : '#131D36';
          var rowBorder = isLocal ? COL_AMBER : '#293B62';
          drawBox(ctx, 24, ry, 312, 33, rowBg, rowBorder, null);

          // Find player's revealed status
          var isAlarm = alarmIds.indexOf(pl.id) !== -1;
          var packedEntry = null;
          for (var j = 0; j < revealItems.length; j++) {
            if (revealItems[j].playerId === pl.id) {
              packedEntry = revealItems[j];
              break;
            }
          }

          drawText(ctx, pl.name.slice(0, 7), 34, ry + 17, 9, pl.color, 'left', '#070C18');

          var midStr = 'TARANIYOR...';
          var midCol = COL_MUTED;
          if (isAlarm) {
            if (revealTimer >= 0.35 || verdictApplied) {
              midStr = 'ALARM \u00c7ALDI!';
              midCol = COL_RED;
            }
          } else if (packedEntry) {
            if (packedEntry.landed || revealTimer >= packedEntry.dropLand || verdictApplied) {
              var heavyMark = (verdictApplied && packedEntry.item.kg === heaviestKg && heaviestKg > 0) ? ' *' : '';
              midStr = packedEntry.item.name + ' (+' + packedEntry.item.kg + ' KG)' + heavyMark;
              midCol = tierColor(packedEntry.item.tier);
            }
          }
          drawText(ctx, midStr, 184, ry + 17, 9, midCol, 'center', '#070C18');

          if (verdictApplied) {
            var d = roundDeltas[pl.id] || 0;
            var dStr = d > 0 ? ('+' + d) : (d < 0 ? String(d) : '0');
            var dCol = d > 0 ? COL_GREEN : (d < 0 ? COL_RED : COL_MUTED);
            drawText(ctx, dStr, 326, ry + 17, 10, dCol, 'right', '#070C18');
          } else {
            drawText(ctx, '...', 326, ry + 17, 10, COL_MUTED, 'right', '#070C18');
          }
        }
      }
    }

    function drawPlayerCards(ctx) {
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var x = 10 + i * CARD_STEP_X;
        var y = CARD_Y;
        var cx = x + Math.floor(CARD_W / 2);
        var isLocal = p.id === localPlayerId;

        var borderCol = isLocal ? COL_GOLD : p.color;
        var bgCol = isLocal ? '#1B2542' : '#131A30';
        drawBox(ctx, x, y, CARD_W, CARD_H, bgCol, borderCol, '#050812');

        // Local corner badge
        if (isLocal) {
          ctx.fillStyle = COL_GOLD;
          ctx.fillRect(x + 3, y + 3, 24, 11);
          drawText(ctx, 'SEN', x + 15, y + 9, 7, '#090D18', 'center', null);
        }

        // Player Avatar (ALWAYS p.avatarId!)
        if (typeof safeApi.drawAvatar === 'function') {
          try {
            safeApi.drawAvatar(ctx, p.avatarId, cx - 14, y + 10, 28);
          } catch (_) {}
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(cx - 12, y + 12, 24, 24);
        }

        // Player Name truncated to 7 chars
        drawText(ctx, p.name.slice(0, 7), cx, y + 49, 9, COL_TEXT, 'center', '#070B16');

        // Live Score
        var sc = scores[p.id] || 0;
        drawText(ctx, sc + ' P', cx, y + 67, 12, COL_GOLD, 'center', '#070B16');

        // Status / Round Action Pill (y: 80..104 -> center y: 92, 20px from bottom!)
        var pillTxt = 'SE\u00c7\u0130YOR';
        var pillFill = '#1C2642';
        var pillCol = COL_MUTED;

        if (phase === 'SELECT') {
          if (lockedMap[p.id]) {
            pillTxt = 'HAZIR';
            pillFill = '#103532';
            pillCol = COL_GREEN;
          }
        } else {
          var pAlarm = alarmIds.indexOf(p.id) !== -1;
          var pPack = null;
          for (var j = 0; j < revealItems.length; j++) {
            if (revealItems[j].playerId === p.id) {
              pPack = revealItems[j];
              break;
            }
          }

          if (verdictApplied) {
            var d = roundDeltas[p.id] || 0;
            pillTxt = d > 0 ? ('+' + d + ' P') : (d < 0 ? (d + ' P') : '0 P');
            pillFill = d > 0 ? '#0F3828' : (d < 0 ? '#3C1220' : '#1E2840');
            pillCol = d > 0 ? COL_GREEN : (d < 0 ? COL_RED : COL_MUTED);
          } else if (pAlarm && revealTimer >= 0.35) {
            pillTxt = 'ALARM!';
            pillFill = '#3C1220';
            pillCol = COL_RED;
          } else if (pPack && (pPack.landed || revealTimer >= pPack.dropLand)) {
            pillTxt = '+' + pPack.item.kg + ' KG';
            pillFill = '#142E45';
            pillCol = tierColor(pPack.item.tier);
          } else {
            pillTxt = 'X-RAY';
            pillFill = '#16243D';
            pillCol = COL_CYAN;
          }
        }

        ctx.fillStyle = pillFill;
        ctx.fillRect(x + 7, y + 81, CARD_W - 14, 22);
        ctx.strokeStyle = pillCol;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 7.5, y + 81.5, CARD_W - 15, 21);
        drawText(ctx, pillTxt, cx, y + 92, 9, pillCol, 'center', '#070B16');
      }
    }

    // ---- PUBLIC INSTANCE METHODS ----

    function start() {
      if (destroyed) return;
      started = true;
      ended = false;
      for (var k = 0; k < players.length; k++) {
        scores[players[k].id] = Number(rawPlayers[k] && rawPlayers[k].score) || 0;
      }
      startRound(0);
    }

    function update(dt) {
      if (destroyed) return;
      var step = clamp(Number(dt) || 0, 0, 0.1);
      elapsed += step;

      // Ambient airport animations
      beltOffset += step * (phase === 'REVEAL' ? 54 : 18);
      scanX += step * (phase === 'REVEAL' ? 140 : 62);
      sirenPhase += step * 8;
      needleKg += (displayedWeight - needleKg) * Math.min(1, step * 11);
      if (suitcaseSquash > 0) suitcaseSquash = Math.max(0, suitcaseSquash - step * 3.8);
      if (verdictFlash > 0) verdictFlash = Math.max(0, verdictFlash - step * 2.2);
      if (pressFlash.timer > 0) pressFlash.timer = Math.max(0, pressFlash.timer - step);

      // Update floating badges
      for (var fb = floatBadges.length - 1; fb >= 0; fb--) {
        var b = floatBadges[fb];
        b.y -= step * 26;
        b.life -= step;
        if (b.life <= 0) floatBadges.splice(fb, 1);
      }

      if (!started || ended) return;

      if (phase === 'SELECT') {
        phaseTimer = Math.max(0, phaseTimer - step);

        // Subtle countdown tick in last 3 seconds
        var secCeil = Math.ceil(phaseTimer);
        if (secCeil <= 3 && secCeil >= 1 && secCeil !== lastTickSec && allLockedTimer < 0) {
          lastTickSec = secCeil;
          playSfx('tick');
        }

        if (isHost) {
          // Run smart bot decision timers
          for (var k = 0; k < players.length; k++) {
            var p = players[k];
            if (p.isBot && !hostChoices[p.id]) {
              botDecideTimers[p.id] = (botDecideTimers[p.id] || 0) - step;
              if (botDecideTimers[p.id] <= 0) {
                var decision = computeSmartBotChoice(p);
                lockChoiceHost(p.id, decision);
              }
            }
          }

          // Advance promptly after all players lock (~0.68s)
          if (allLockedTimer >= 0) {
            allLockedTimer -= step;
            if (allLockedTimer <= 0) {
              beginRevealPhaseHost();
            }
          } else if (phaseTimer <= 0) {
            beginRevealPhaseHost();
          }
        }
      } else if (phase === 'REVEAL') {
        revealTimer += step;

        // Trigger sequential item drops onto the scale
        for (var r = 0; r < revealItems.length; r++) {
          var ri = revealItems[r];
          if (!ri.landed && revealTimer >= ri.dropLand) {
            ri.landed = true;
            displayedWeight += ri.item.kg;
            suitcaseSquash = 1.0;

            var pl = getPlayerById(ri.playerId);
            var pCol = pl ? pl.color : COL_CYAN;
            var hitOver = displayedWeight > LIMIT_KG;

            if (hitOver) {
              playSfx('bad');
              triggerShake(6);
              spawnBurst(180, 212, COL_RED, 10);
            } else {
              playSfx('tap');
              spawnBurst(180, 224, pCol, 7);
            }

            floatBadges.push({
              x: 180 + (r - (revealItems.length - 1) / 2) * 32,
              y: 196,
              text: '+' + ri.item.kg + ' KG',
              color: hitOver ? COL_RED : pCol,
              life: 0.95,
              maxLife: 0.95
            });
          }
        }

        if (isHost) {
          if (!verdictApplied && revealTimer >= VERDICT_TIME) {
            applyVerdictHost();
          }
          if (revealTimer >= REVEAL_DURATION) {
            if (round + 1 < TOTAL_ROUNDS) {
              startRound(round + 1);
            } else {
              ended = true;
              broadcastPublicState();
              if (typeof safeApi.finish === 'function') {
                try { safeApi.finish(); } catch (_) {}
              }
            }
          }
        }
      }
    }

    function render(ctx) {
      if (!ctx) return;
      ctx.save();

      // Clear background
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      drawBanner(ctx);
      drawXRayStage(ctx);
      drawSecretControlDeck(ctx);
      drawPlayerCards(ctx);

      ctx.restore();
    }

    function onPointerDown(x, y, playerId) {
      if (playerId && playerId !== localPlayerId) return;
      var hit = hitTestInteractive(x, y);
      if (!hit) return;
      handleLocalActionSelect(hit.kind, hit.cardIndex);
    }

    function onPointerMove(x, y, playerId) {
      if (playerId && playerId !== localPlayerId) return;
      var hit = hitTestInteractive(x, y);
      hoverTarget = hit ? hit.target : null;
    }

    function onPointerUp(x, y, playerId) {
      if (playerId && playerId !== localPlayerId) return;
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || phase !== 'SELECT') return;
      if (action.type === 'CHOICE' && action.round === round) {
        lockChoiceHost(playerId, {
          kind: action.kind,
          cardIndex: action.cardIndex
        });
      }
    }

    function onPrivateData(payload) {
      if (!payload || !Array.isArray(payload.hand)) return;
      localHand = cloneHand(payload.hand);
      localHandRound = typeof payload.round === 'number' ? payload.round : round;
      if (localHandRound !== round) {
        localLockedChoice = null;
      }
    }

    function onPublicData(payload) {
      if (!payload || payload.type !== 'STATE' || isHost) return;

      var prevRound = round;
      var prevPhase = phase;
      var prevVerdict = verdictApplied;

      if (typeof payload.round === 'number') round = payload.round;
      if (typeof payload.baseWeight === 'number') baseWeight = payload.baseWeight;
      if (typeof payload.phaseTimer === 'number') phaseTimer = payload.phaseTimer;
      if (typeof payload.ended === 'boolean') ended = payload.ended;

      if (round !== prevRound) {
        localLockedChoice = null;
        verdictApplied = false;
        roundDeltas = {};
        revealItems = [];
        alarmIds = [];
        displayedWeight = baseWeight;
        needleKg = baseWeight;
        suitcasePop = 0;
        if (typeof safeApi.setTurnInfo === 'function') {
          try { safeApi.setTurnInfo(round + 1, TOTAL_ROUNDS); } catch (_) {}
        }
      }

      if (Array.isArray(payload.lockedIds)) {
        lockedMap = {};
        for (var k = 0; k < payload.lockedIds.length; k++) {
          lockedMap[payload.lockedIds[k]] = true;
        }
      }

      if (payload.scores) {
        for (var s = 0; s < players.length; s++) {
          var sp = players[s];
          if (typeof payload.scores[sp.id] === 'number') {
            scores[sp.id] = payload.scores[sp.id];
            if (typeof safeApi.setScore === 'function') {
              try { safeApi.setScore(sp.id, scores[sp.id]); } catch (_) {}
            }
          }
        }
      }

      if (payload.phase === 'SELECT') {
        phase = 'SELECT';
        displayedWeight = baseWeight;
      } else if (payload.phase === 'REVEAL') {
        phase = 'REVEAL';
        if (typeof payload.totalWeight === 'number') totalWeight = payload.totalWeight;
        if (typeof payload.heaviestKg === 'number') heaviestKg = payload.heaviestKg;
        if (Array.isArray(payload.alarmIds)) alarmIds = payload.alarmIds.slice();

        if (prevPhase !== 'REVEAL' && Array.isArray(payload.revealItems)) {
          revealTimer = 0;
          displayedWeight = baseWeight;
          needleKg = baseWeight;
          suitcasePop = 0;
          setupRevealSchedule(payload.revealItems);
          playSfx('start');
        }

        if (payload.verdictApplied && !prevVerdict) {
          verdictApplied = true;
          displayedWeight = totalWeight;
          roundDeltas = payload.roundDeltas ? Object.assign({}, payload.roundDeltas) : {};
          for (var r = 0; r < revealItems.length; r++) {
            revealItems[r].landed = true;
          }
          triggerVerdictVisuals(roundDeltas);
        }
      }
    }

    function onKeyDown(key) {
      if (!started || ended || phase !== 'SELECT') return;
      var k = String(key || '').toLowerCase();
      if (k === '1') {
        handleLocalActionSelect('pack', 0);
      } else if (k === '2') {
        handleLocalActionSelect('pack', 1);
      } else if (k === '3') {
        handleLocalActionSelect('pack', 2);
      } else if (k === '4' || k === 'a' || k === ' ' || k === 'space' || k === 'enter') {
        handleLocalActionSelect('alarm', 0);
      }
    }

    function onKeyUp() {
      // No continuous held keys needed
    }

    function destroy() {
      destroyed = true;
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
      onKeyUp: onKeyUp,
      destroy: destroy
    };
  }

  var LB = getLB();
  if (typeof LB.registerGame === 'function') {
    LB.registerGame({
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
